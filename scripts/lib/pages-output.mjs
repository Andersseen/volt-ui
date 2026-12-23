/** The pieces of prepare-cloudflare-pages-output.mjs that can be tested without a build. */
import { readdir, rename, rmdir } from 'node:fs/promises';
import { join } from 'node:path';

/** Cloudflare Pages rejects a `_routes.json` past either limit. */
const MAX_RULES = 100;
const MAX_RULE_LENGTH = 100;

export function routesConfig(exclude) {
  const include = ['/*'];
  if (include.length + exclude.length > MAX_RULES)
    throw new Error(`_routes.json: ${exclude.length + 1} rules, Cloudflare allows ${MAX_RULES}`);
  const long = exclude.find(rule => rule.length > MAX_RULE_LENGTH);
  if (long) throw new Error(`_routes.json: "${long}" is longer than ${MAX_RULE_LENGTH} characters`);
  return { version: 1, include, exclude };
}

/**
 * Turns `docs/guide/index.html` into `docs/guide.html` and returns the page's path, `/docs/guide`.
 * Cloudflare answers `/docs/guide` with the second at once, but redirects it to `/docs/guide/` for the
 * first. A section's own index stays with the worker: only the pages below it are listed, so an unknown
 * URL next to them still gets the application's not-found page.
 */
export async function flattenPrerenderedPages(outputDir, sections) {
  const pages = [];
  for (const section of sections) {
    const entries = await readdir(join(outputDir, section), { withFileTypes: true }).catch(
      error => {
        if (error.code !== 'ENOENT') throw error;
        return [];
      }
    );
    for (const entry of entries) {
      if (!entry.isDirectory()) {
        // Already flat: the script ran before on this output.
        if (entry.name.endsWith('.html') && entry.name !== 'index.html')
          pages.push(`/${section}/${entry.name.slice(0, -'.html'.length)}`);
        continue;
      }
      const folder = join(outputDir, section, entry.name);
      await rename(join(folder, 'index.html'), `${folder}.html`);
      await rmdir(folder);
      pages.push(`/${section}/${entry.name}`);
    }
  }
  return pages.sort();
}

/**
 * Drops headers without a value, and the paths left without any. Analog gives every route rule an
 * `x-analog-no-ssr` and an `x-analog-no-streaming` header, `undefined` unless the rule turns the feature
 * off, and Nitro prints them as text: `x-analog-no-ssr: undefined`.
 */
export function cleanHeaders(text) {
  const blocks = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) blocks.push([line]);
    else if (!/:\s*undefined\s*$/.test(line)) blocks.at(-1)?.push(line);
  }
  return blocks
    .filter(block => block.length > 1)
    .map(block => `${block.join('\n')}\n`)
    .join('');
}

export const headersFor = (paths, headers) =>
  paths
    .map(path =>
      [path, ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`), ''].join(
        '\n'
      )
    )
    .join('');
