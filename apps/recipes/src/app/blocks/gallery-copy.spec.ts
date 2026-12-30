import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

/**
 * The gallery shows the blocks side by side, so what one says must not be what another says: a
 * headline or a pair of buttons used twice reads as a template. And a copied block must not depend
 * on somebody else's server for its pictures.
 */
const modules = import.meta.glob<Record<string, unknown>>(
  ['./*/*.ts', '!./*/*.spec.ts', '!./*/*.data.ts'],
  { eager: true }
);
const sources = import.meta.glob<string>(
  ['./*/*.ts', '../layouts/*/*.ts', '../patterns/*/*.ts', '../starters/*/*.ts', '!../**/*.spec.ts'],
  { eager: true, query: '?raw', import: 'default' }
);

const isComponent = (value: unknown): value is Type<unknown> =>
  typeof value === 'function' && 'ɵcmp' in value;

/** The component named after the file: `hero-rail/hero-rail.ts` → `HeroRail`. */
const blocks = Object.entries(modules).flatMap(([path, module]) => {
  const [, folder, file] = path.split('/');
  if (file !== `${folder}.ts`) return [];
  const name = folder.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
  const component = module[name] ?? Object.values(module).find(isComponent);
  return isComponent(component) ? [{ folder, component }] : [];
});

const words = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();

/** Two calls to action next to each other, and nothing else in their row. */
const pairs = (host: HTMLElement) =>
  Array.from(host.querySelectorAll('volt-button, a[voltButton]'))
    .map(button => button.parentElement!)
    .filter((row, index, rows) => rows.indexOf(row) === index)
    .map(row => Array.from(row.querySelectorAll(':scope > volt-button, :scope > a[voltButton]')))
    .filter(buttons => buttons.length === 2 && buttons.every(button => words(button)))
    .map(buttons => buttons.map(words).join(' + '));

const repeated = (seen: Map<string, Set<string>>) =>
  [...seen]
    .filter(([, folders]) => folders.size > 1)
    .map(([text, folders]) => `${text}: ${[...folders].join(', ')}`);

describe('what the blocks say', () => {
  it('repeats no headline and no pair of buttons between blocks', async () => {
    const headlines = new Map<string, Set<string>>();
    const buttons = new Map<string, Set<string>>();
    const note = (seen: Map<string, Set<string>>, text: string, folder: string) =>
      seen.set(text, (seen.get(text) ?? new Set()).add(folder));

    TestBed.configureTestingModule({ providers: [provideRouter([])] });

    expect(blocks.length).toBeGreaterThan(40);
    for (const { folder, component } of blocks) {
      const fixture = TestBed.createComponent(component);
      await fixture.whenStable();
      const host = fixture.nativeElement as HTMLElement;
      host.querySelectorAll('h1, h2').forEach(title => note(headlines, words(title), folder));
      pairs(host).forEach(pair => note(buttons, pair, folder));
      fixture.destroy();
    }

    expect(headlines.size).toBeGreaterThan(30);
    expect(buttons.size).toBeGreaterThan(8);
    expect(repeated(headlines)).toEqual([]);
    expect(repeated(buttons)).toEqual([]);
  }, 60_000);

  it('loads no picture from another server', () => {
    const remote = Object.entries(sources).flatMap(([path, source]) =>
      (
        source.match(
          /https?:\/\/[^\s'"`)]+\.(?:jpe?g|png|webp|avif|gif|svg)\b|https?:\/\/images?\.[^\s'"`)]+/gi
        ) ?? []
      ).map(url => `${path}: ${url}`)
    );
    expect(remote).toEqual([]);
    expect(Object.values(sources).join()).not.toMatch(/unsplash|pravatar|picsum/i);
  });
});
