import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  cleanHeaders,
  flattenPrerenderedPages,
  headersFor,
  routesConfig,
} from './lib/pages-output.mjs';

describe('Cloudflare Pages output', () => {
  let output;
  beforeEach(async () => {
    output = await mkdtemp(join(tmpdir(), 'pages-output-'));
    for (const page of ['docs', 'docs/intro', 'es/docs/intro']) {
      await mkdir(join(output, page), { recursive: true });
      await writeFile(join(output, page, 'index.html'), page);
    }
  });
  afterEach(() => rm(output, { recursive: true, force: true }));

  it('stores each guide where Cloudflare serves it without a redirect', async () => {
    const pages = ['/docs/intro', '/es/docs/intro'];
    expect(await flattenPrerenderedPages(output, ['docs', 'es/docs', 'uk/docs'])).toEqual(pages);
    expect((await readdir(join(output, 'docs'))).sort()).toEqual(['index.html', 'intro.html']);
    // Running the script again on the same output changes nothing.
    expect(await flattenPrerenderedPages(output, ['docs', 'es/docs'])).toEqual(pages);
  });

  it('refuses a routes file Cloudflare would reject', () => {
    expect(routesConfig(['/assets/*']).exclude).toEqual(['/assets/*']);
    expect(() => routesConfig(Array.from({ length: 100 }, (_, i) => `/${i}`))).toThrow(/101 rules/);
    expect(() => routesConfig([`/${'a'.repeat(100)}`])).toThrow(/longer than 100/);
  });

  it('drops headers without a value and keeps the real ones', () => {
    expect(
      cleanHeaders(
        '/recipes\n  x-analog-no-ssr: undefined\n  x-analog-no-streaming: undefined\n/kept\n  x-analog-no-ssr: undefined\n  cache-control: no-store\n'
      )
    ).toBe('/kept\n  cache-control: no-store\n');
    expect(cleanHeaders('')).toBe('');
  });

  it('gives the static pages the headers the worker sets', () => {
    expect(headersFor(['/a', '/b'], { 'X-Frame-Options': 'DENY' })).toBe(
      '/a\n  X-Frame-Options: DENY\n/b\n  X-Frame-Options: DENY\n'
    );
  });
});
