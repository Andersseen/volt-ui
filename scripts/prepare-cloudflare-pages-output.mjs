#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { SECURITY_HEADERS } from '../packages/shared/security-headers.ts';
import {
  cleanHeaders,
  flattenPrerenderedPages,
  headersFor,
  routesConfig,
} from './lib/pages-output.mjs';

/**
 * Prepares one application's Nitro output for Cloudflare Pages: `_routes.json` (which paths bypass the
 * worker) and the `_headers` / `_redirects` files Nitro writes next to the public directory.
 *
 * `prerendered` lists the folders whose pages were rendered at build time. Cloudflare serves those files
 * itself, without starting the worker, so the security headers its middleware sets go in `_headers`.
 *
 *   node scripts/prepare-cloudflare-pages-output.mjs            # Volt UI  -> dist/apps/web/analog
 *   node scripts/prepare-cloudflare-pages-output.mjs --app recipes  # Recipes -> dist/apps/recipes/analog
 */
const APPS = {
  docs: {
    nitroDir: 'dist/apps/web/analog',
    staticRoutes: [
      '/assets/*',
      '/search/*',
      '/favicon.svg',
      '/manifest.json',
      '/robots.txt',
      '/sitemap.xml',
      '/llms.txt',
      '/og.png',
      '/apple-touch-icon.png',
      '/favicon.ico',
      '/vertex-sw.js',
      '/web-editor-lite.min.js',
      '/.well-known/*',
    ],
  },
  recipes: {
    nitroDir: 'dist/apps/recipes/analog',
    prerendered: ['docs', 'es/docs', 'uk/docs'],
    staticRoutes: [
      '/assets/*',
      '/favicon.svg',
      '/robots.txt',
      '/sitemap.xml',
      '/llms.txt',
      '/og.png',
      '/apple-touch-icon.png',
      '/favicon.ico',
      '/vertex-sw.js',
      '/web-editor-lite.min.js',
      '/.well-known/*',
    ],
  },
};

const flag = process.argv.indexOf('--app');
const appName = flag === -1 ? 'docs' : process.argv[flag + 1];
const app = APPS[appName];
if (!app) {
  console.error(`Unknown --app "${appName}". Expected one of: ${Object.keys(APPS).join(', ')}.`);
  process.exit(1);
}

const outputDir = `${app.nitroDir}/public`;

const readIfExists = path =>
  readFile(path, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  });

const pages = await flattenPrerenderedPages(outputDir, app.prerendered ?? []);
if (app.prerendered && pages.length === 0) {
  console.error(`No prerendered page under ${outputDir}/{${app.prerendered.join(',')}}.`);
  process.exit(1);
}
await writeFile(
  `${outputDir}/_routes.json`,
  `${JSON.stringify(routesConfig([...app.staticRoutes, ...pages]), null, 2)}\n`
);
await writeFile(
  `${outputDir}/_headers`,
  cleanHeaders(await readIfExists(`${app.nitroDir}/_headers`)) + headersFor(pages, SECURITY_HEADERS)
);
await writeFile(`${outputDir}/_redirects`, await readIfExists(`${app.nitroDir}/_redirects`));

console.log(
  `Cloudflare Pages output prepared for ${appName} (${outputDir}, ${pages.length} static pages).`
);
