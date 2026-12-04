import { describe, expect, it } from 'vitest';
import turbo from '../../../turbo.json';
import en from './__fixtures__/en.json';
import es from './__fixtures__/es.json';
import uk from './__fixtures__/uk.json';
import { appI18n } from './i18n';

const keys = (node: object, prefix = ''): string[] =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? keys(value, `${prefix}${key}.`) : [`${prefix}${key}`]
  );

// CI builds Recipes from these snapshots, so a key missing here is a key missing from that build.
describe('catalog fixtures', () => {
  it.each(Object.entries({ en, es, uk }))('%s has every key of the contract', (_, catalog) => {
    const present = new Set(keys(catalog));
    expect(appI18n.keys.filter(key => !present.has(key))).toEqual([]);
  });
});

// `pnpm build:recipes` goes through Turbo, whose strict env mode drops undeclared variables: without
// this the override is silently ignored and CI builds against the live Glossa again.
describe('catalog override', () => {
  it('reaches the build through Turbo', () => {
    expect(turbo.tasks.build.env).toContain('VITE_I18N_REMOTE');
  });
});
