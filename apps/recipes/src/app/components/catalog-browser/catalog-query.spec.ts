import { convertToParamMap } from '@angular/router';
import { describe, expect, it } from 'vitest';
import en from '@shared/i18n/__fixtures__/en.json';
import { CATALOG, type CatalogEntry } from '../../lib/catalog';
import {
  EMPTY_QUERY,
  isFiltered,
  oneSlipApart,
  readQuery,
  selectEntries,
  toParams,
} from './catalog-query';

const entry = (slug: string, groupId: string, atoms: string[] = []): CatalogEntry => ({
  id: `blocks/${slug}`,
  kind: 'blocks',
  slug,
  path: `/blocks/${slug}`,
  nameKey: 'blocks.items.hero.label',
  groupId,
  atoms: atoms.map(name => ({ name, path: '/docs/components/x' })),
});

const NAMES: Record<string, { name: string; summary: string; group: string }> = {
  hero: { name: 'Hero Spotlight', summary: 'A light that follows the pointer.', group: 'Hero' },
  pricing: { name: 'Precios', summary: 'Tres planes con interruptor.', group: 'Pricing' },
  footer: { name: 'Footer', summary: 'Sitemap and newsletter.', group: 'Footer' },
};
const ENTRIES = [
  entry('hero', 'hero', ['VoltBadge']),
  entry('pricing', 'pricing', ['VoltSwitch']),
  entry('footer', 'footer', ['VoltInput']),
];
const translate = (item: CatalogEntry) => NAMES[item.slug];
const GROUPS = [
  { id: 'hero', labelKey: 'blocks.categories.hero.label' },
  { id: 'pricing', labelKey: 'blocks.categories.pricing.label' },
] as const;

const slugs = (entries: CatalogEntry[]) => entries.map(item => item.slug);

describe('catalog query', () => {
  it('keeps everything, in catalog order, when nothing is asked for', () => {
    expect(slugs(selectEntries(ENTRIES, EMPTY_QUERY, translate))).toEqual([
      'hero',
      'pricing',
      'footer',
    ]);
  });

  it('matches names, summaries and the atoms an entry is built from', () => {
    const find = (text: string) =>
      slugs(selectEntries(ENTRIES, { ...EMPTY_QUERY, text }, translate));

    expect(find('spotlight')).toEqual(['hero']);
    expect(find('newsletter')).toEqual(['footer']);
    expect(find('switch')).toEqual(['pricing']);
  });

  it('ignores case and accents, and needs every word to match', () => {
    const find = (text: string) =>
      slugs(selectEntries(ENTRIES, { ...EMPTY_QUERY, text }, translate));

    expect(find('PRECIOS')).toEqual(['pricing']);
    expect(find('tres planes')).toEqual(['pricing']);
    expect(find('tres sitemap')).toEqual([]);
  });

  it('narrows to one group', () => {
    const query = { ...EMPTY_QUERY, group: 'footer' };

    expect(slugs(selectEntries(ENTRIES, query, translate))).toEqual(['footer']);
  });

  it('sorts by the translated name when asked', () => {
    const query = { ...EMPTY_QUERY, sort: 'name' as const };

    expect(slugs(selectEntries(ENTRIES, query, translate))).toEqual(['footer', 'hero', 'pricing']);
  });

  it('reads the URL, dropping groups and sorts it does not know', () => {
    expect(
      readQuery(convertToParamMap({ q: 'hero', category: 'pricing', sort: 'name' }), GROUPS)
    ).toEqual({ text: 'hero', group: 'pricing', sort: 'name' });
    expect(readQuery(convertToParamMap({ category: 'nope', sort: 'random' }), GROUPS)).toEqual(
      EMPTY_QUERY
    );
  });

  it('writes defaults out of the URL, so a clean listing has a clean address', () => {
    expect(toParams(EMPTY_QUERY)).toEqual({ q: null, category: null, sort: null });
    expect(toParams({ text: ' hero ', group: 'hero', sort: 'name' })).toEqual({
      q: 'hero',
      category: 'hero',
      sort: 'name',
    });
  });

  it('counts only text and group as filters, not the sort', () => {
    expect(isFiltered({ ...EMPTY_QUERY, sort: 'name' })).toBe(false);
    expect(isFiltered({ ...EMPTY_QUERY, text: 'x' })).toBe(true);
    expect(isFiltered({ ...EMPTY_QUERY, group: 'hero' })).toBe(true);
  });
});

/** The real catalog on the English page: a visitor may search in any of the site's languages. */
describe('catalog synonyms', () => {
  const text = (key: string | undefined) =>
    (key ?? '')
      .split('.')
      .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], en) as string;
  const find = (query: string) =>
    selectEntries(CATALOG, { ...EMPTY_QUERY, text: query }, item => ({
      name: text(item.nameKey),
      summary: text(item.summaryKey),
      group: item.groupKey ? text(item.groupKey) : '',
    })).map(item => item.id);

  it.each([
    [['price', 'precio', 'precios', 'ціна', 'ціни'], 'blocks/pricing'],
    [['table', 'tabla', 'tablas', 'таблиця'], 'recipes/data-table'],
    [['menu', 'menú', 'меню'], 'blocks/navbar-marketing'],
    [['testimonial', 'testimonio', 'testimonios', 'відгук', 'відгуки'], 'blocks/testimonials'],
    [
      ['modal', 'dialog', 'popup', 'diálogo', 'ventana', 'модальне', 'діалог', 'вікно'],
      'blocks/gallery-tabs',
    ],
    [['pircing', 'princing', 'pricng', 'presios', 'precoi'], 'blocks/pricing'],
    [['testimonail', 'testimonoi'], 'blocks/testimonials'],
  ])('%j finds %s, and is not everything', (words, id) => {
    for (const word of words) {
      const found = find(word);
      expect(found, word).toContain(id);
      expect(found.length, word).toBeLessThan(CATALOG.length / 3);
    }
  });

  it('does not guess: a short word, or one far from everything, finds nothing', () => {
    expect(find('zzz')).toEqual([]);
    expect(find('kubernetes')).toEqual([]);
    expect(find('pircing kanban')).toEqual([]);
  });

  it.each([
    ['pircing', 'pricing', true],
    ['pricin', 'pricing', true],
    ['priccing', 'pricing', true],
    ['prising', 'pricing', true],
    ['prcngi', 'pricing', false],
    ['pricing', 'pricing', false],
  ])('%s is one slip from %s: %s', (typed, word, expected) => {
    expect(oneSlipApart(typed, word)).toBe(expected);
  });

  it('still narrows with every extra word', () => {
    expect(find('precio switch')).toContain('blocks/pricing');
    expect(find('precio kanban')).toEqual([]);
  });
});
