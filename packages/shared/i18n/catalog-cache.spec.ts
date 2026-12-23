import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  catalogsForPath,
  createCatalogCache,
  storedCatalog,
  type EdgeCache,
} from './catalog-cache';

const MINUTE = 60_000;
const text = (value: string) => ({ nav: { docs: value } });

/** A data center's cache: the bodies written to it, by key. */
function edgeCache(): EdgeCache & { entries: Map<string, string> } {
  const entries = new Map<string, string>();
  return {
    entries,
    match: async key => (entries.has(key) ? new Response(entries.get(key)) : undefined),
    put: async (key, response) => void entries.set(key, await response.text()),
  };
}

describe('catalog cache', () => {
  let now: number;
  let glossa: ReturnType<typeof vi.fn>;
  let edge: ReturnType<typeof edgeCache>;
  let background: Promise<unknown>[];

  /** A new worker isolate: empty memory, the same data center. */
  const isolate = (options: { builtAt?: number; built?: string } = {}) => {
    delete (globalThis as Record<symbol, unknown>)[Symbol.for('volt-ui.i18n.catalogs')];
    return createCatalogCache({
      snapshot: {
        remote: 'https://glossa.test/{locale}.json',
        locales: ['en'],
        sourceLocale: 'en',
        fetchedAt: options.builtAt ?? now,
        catalogs: { en: text(options.built ?? 'built') },
      },
      fetch: glossa as never,
      edge: () => edge,
      now: () => now,
    });
  };
  const visit = async (cache: ReturnType<typeof isolate>) => {
    await cache.prepare(['en'], promise => background.push(promise));
    return storedCatalog('en');
  };
  const settle = async () => {
    await Promise.all(background);
    background = [];
  };

  beforeEach(() => {
    now = 1_000 * MINUTE;
    background = [];
    edge = edgeCache();
    glossa = vi.fn(async () => Response.json(text('live')));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as Record<symbol, unknown>)[Symbol.for('volt-ui.i18n.catalogs')];
  });

  it('renders the first visit with the build copy while Glossa never answers', async () => {
    glossa.mockImplementation(() => new Promise(() => undefined));
    expect(await visit(isolate())).toEqual(text('built'));
    expect(glossa).toHaveBeenCalledExactlyOnceWith(
      'https://glossa.test/en.json',
      expect.anything()
    );
  });

  it('shows what Glossa serves from the next visit on, and asks again only after five minutes', async () => {
    const cache = isolate();
    await visit(cache);
    now += 1;
    await settle();
    expect(await visit(cache)).toEqual(text('live'));

    now += 4 * MINUTE;
    await visit(cache);
    expect(glossa).toHaveBeenCalledTimes(1);

    glossa.mockResolvedValue(Response.json(text('edited')));
    now += 2 * MINUTE;
    expect(await visit(cache)).toEqual(text('live'));
    await settle();
    expect(await visit(cache)).toEqual(text('edited'));
    expect(glossa).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['an HTTP error', async () => new Response(null, { status: 503 })],
    ['a dropped connection', async () => Promise.reject(new Error('network'))],
    ['a body that is not JSON', async () => new Response('<html>')],
    ['an empty catalog', async () => Response.json({})],
  ])('keeps the copy it has after %s, and pauses before trying again', async (_name, answer) => {
    glossa.mockImplementation(answer);
    const cache = isolate();
    await visit(cache);
    await settle();
    expect(await visit(cache)).toEqual(text('built'));
    now += 10 * MINUTE;
    await visit(cache);
    await visit(cache);
    expect(glossa).toHaveBeenCalledTimes(2);
    expect(edge.entries.size).toBe(0);
  });

  it('gives a new isolate the copy its data center already has', async () => {
    await visit(isolate());
    now += 1;
    await settle();
    expect(await visit(isolate({ builtAt: now - MINUTE }))).toEqual(text('live'));
    await settle();
    expect(glossa).toHaveBeenCalledTimes(1);
  });

  it('prefers a new deployment to an older copy left in the data center', async () => {
    await visit(isolate());
    now += 1;
    await settle();
    now += 60 * MINUTE;
    expect(await visit(isolate({ built: 'with new keys' }))).toEqual(text('with new keys'));
  });

  it('does not wait for a data center cache that hangs', async () => {
    edge.match = () => new Promise(() => undefined);
    expect(await visit(isolate())).toEqual(text('built'));
  });
});

describe('catalogsForPath', () => {
  const project = { locales: ['en', 'es', 'uk'], sourceLocale: 'en' };
  it.each([
    ['/', ['en']],
    ['/docs/components/select?x=1', ['en']],
    ['/es', ['en', 'es']],
    ['/uk/docs', ['en', 'uk']],
    ['/essay', ['en']],
    ['/api/mcp', []],
    ['/robots.txt', []],
  ])('%s needs %j', (path, expected) => {
    expect(catalogsForPath(path, project)).toEqual(expected);
  });
});
