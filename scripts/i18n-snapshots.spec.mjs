import { describe, expect, it } from 'vitest';
import { catalogProblems, freshness, serialize } from './lib/i18n-catalogs.mjs';
import { originProblems } from './lib/i18n-origin.mjs';

const catalog = { nav: { docs: 'Docs', hello: 'Hello {$name}' } };
const all = (value = catalog) => ({ en: value, es: value, uk: value });
const keys = ['nav.docs', 'nav.hello'];

describe('catalog snapshots', () => {
  it('accepts a complete set', () => {
    expect(catalogProblems(all(), keys)).toEqual([]);
  });

  it.each([
    ['a missing locale', { en: catalog, es: catalog }, 'uk: catalog is missing'],
    ['a non-string value', all({ nav: { docs: 1 } }), 'is not a string'],
    ['an empty value', all({ nav: { docs: ' ' } }), 'is empty'],
    ['an array', all({ nav: ['Docs'] }), 'is not a string'],
    ['a missing key', { ...all(), es: { nav: { docs: 'Docs' } } }, 'nav.hello'],
    ['a lost variable', { ...all(), uk: { nav: { docs: 'D', hello: 'Hi' } } }, 'nav.hello'],
  ])('rejects %s', (_, catalogs, message) => {
    expect(catalogProblems(catalogs, keys).join('\n')).toContain(message);
  });

  it('serializes the same content the same way whatever its order', () => {
    expect(serialize({ b: '2', a: { d: '4', c: '3' } })).toBe(
      serialize({ a: { c: '3', d: '4' }, b: '2' })
    );
  });

  const state = async (load, required = keys) =>
    (await freshness({ committed: all(), requiredKeys: required, load })).state;

  it('tells unavailable, invalid, missing keys, stale and current apart', async () => {
    expect(await state(() => Promise.reject(new Error('503')))).toBe('unavailable');
    expect(await state(async () => ({ en: catalog }))).toBe('invalid');
    expect(await state(async () => all(), [...keys, 'nav.new'])).toBe('missing-keys');
    expect(await state(async () => all({ nav: { ...catalog.nav, docs: 'Guides' } }))).toBe('stale');
    expect(await state(async () => all())).toBe('current');
  });
});

describe('built catalog endpoint', () => {
  const live = 'https://glossa.andersseen.dev/i18n/volt-ui/{locale}.json';
  const fixture = 'http://127.0.0.1:8790/i18n/volt-ui/{locale}.json';
  const build = (server, client) => ({
    server: [{ path: 'worker.js', source: server }],
    client: [{ path: 'app.js', source: client }],
  });

  it('fails a snapshot build that went back to live Glossa on either side', () => {
    expect(originProblems(build(fixture, `${fixture} || ${live}`), fixture)).toEqual([]);
    expect(originProblems(build(live, fixture), fixture)).toHaveLength(1);
    expect(originProblems(build(fixture, live), fixture)).toHaveLength(1);
  });

  it('fails a deployment that carries the snapshot server', () => {
    expect(originProblems(build(live, live), live)).toEqual([]);
    expect(originProblems(build(live, `${fixture} || ${live}`), live)).toHaveLength(1);
  });
});
