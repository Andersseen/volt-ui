import { describe, expect, it } from 'vitest';
import en from '@shared/i18n/__fixtures__/en.json';
import es from '@shared/i18n/__fixtures__/es.json';
import uk from '@shared/i18n/__fixtures__/uk.json';
import { SEO_ENTRIES } from '../seo/seo-catalog';
import { searchPages, START_PATHS } from './search-pages';
import { matchesWord, oneTypoApart } from './search-text';
import { searchSite, type SearchHeadings } from './site-search';

const read = (catalog: unknown) => (key: string) =>
  key.split('.').reduce((node, part) => (node as Record<string, unknown>)[part], catalog) as string;

const HEADINGS: SearchHeadings = {
  '/docs/components/button': [
    ['variants', 'Variants'],
    ['api-reference', 'API reference'],
  ],
  '/docs/components/card': [['api-reference', 'API reference']],
  '/docs/quickstart': [['requirements', 'Requirements']],
};
const pages = { en: searchPages(read(en)), es: searchPages(read(es)), uk: searchPages(read(uk)) };
const paths = (query: string, locale: keyof typeof pages = 'en') =>
  searchSite(pages[locale], HEADINGS, query).map(
    ({ page, heading }) => page.path + (heading ? `#${heading.id}` : '')
  );

describe('site search', () => {
  it('knows every documentation page the site publishes', () => {
    const published = SEO_ENTRIES.map(entry => entry.path).filter(path => path !== '/');
    expect(new Set(pages.en.map(page => page.path))).toEqual(new Set(published));
    for (const path of START_PATHS) expect(published).toContain(path);
  });

  it('puts the page someone names first', () => {
    expect(paths('button')[0]).toBe('/docs/components/button');
    expect(paths('table')[0]).toBe('/docs/components/table');
    expect(paths('install')[0]).toBe('/docs/quickstart');
  });

  it('understands everyday words in the language of the page', () => {
    expect(paths('fecha', 'es')[0]).toBe('/docs/components/date-picker');
    expect(paths('ventana', 'es')[0]).toBe('/docs/components/dialog');
    expect(paths('modo oscuro', 'es')[0]).toBe('/docs/themes');
    expect(paths('вікно', 'uk')[0]).toBe('/docs/components/dialog');
  });

  it('finds a section of a page, and narrows to one page when it is named too', () => {
    expect(paths('requirements')).toEqual(['/docs/quickstart#requirements']);
    expect(paths('api').filter(path => path.includes('#'))).toHaveLength(2);
    expect(paths('card api')).toEqual(['/docs/components/card#api-reference']);
  });

  it('forgives one wrong letter only when nothing matches as typed', () => {
    expect(paths('buton')[0]).toBe('/docs/components/button');
    expect(paths('fehca', 'es')[0]).toBe('/docs/components/date-picker');
    expect(paths('zzzzzz')).toEqual([]);
    expect(paths('  ')).toEqual([]);
  });

  it('counts a swap, a missing, an extra and a wrong letter as one typo', () => {
    for (const word of ['dailog', 'dilog', 'dialogg', 'dialag']) {
      expect(oneTypoApart('dialog', word), word).toBe(true);
    }
    expect(oneTypoApart('dialog', 'dilag')).toBe(false);
    expect(matchesWord('tab', 'tob', true), 'too short to guess').toBe(false);
  });
});
