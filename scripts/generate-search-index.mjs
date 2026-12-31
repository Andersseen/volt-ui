#!/usr/bin/env node
/**
 * The sections of every documentation page, for the site search: serves the application just built in the
 * real Cloudflare worker (`wrangler pages dev`), reads each page as a visitor would get it, and writes
 *
 *   dist/apps/web/analog/public/search/{en,es,uk}.json   { "/docs/quickstart": [["requirements", "Requirements"], …] }
 *
 * Part of the build (`postbuild` in apps/web/package.json). Page names, groups and synonyms are not here:
 * they come from the catalogs the application already carries. Without these files the search still finds pages.
 *
 *   node scripts/generate-search-index.mjs [--port 8797]
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { nameHeadings, TOC_IGNORE } from '../apps/web/src/app/lib/docs-nav.ts';
import { I18N_PROJECT } from '../packages/shared/i18n/project.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = join(ROOT, 'dist/apps/web/analog/public');
const flag = process.argv.indexOf('--port');
const port = flag === -1 ? 8797 : Number(process.argv[flag + 1]);
const base = `http://127.0.0.1:${port}`;

const state = mkdtempSync(join(tmpdir(), 'volt-search-index-'));
const server = spawn(
  join(ROOT, 'node_modules/.bin/wrangler'),
  ['pages', 'dev', '--ip', '127.0.0.1', '--port', String(port), '--persist-to', state],
  {
    cwd: join(ROOT, 'apps/web'),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  }
);
let log = '';
for (const stream of [server.stdout, server.stderr]) stream.on('data', chunk => (log += chunk));

async function read(path) {
  const response = await fetch(base + path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  const { document } = new JSDOM(await response.text()).window;
  const headings = [...document.querySelectorAll('article.docs-content :is(h2, h3)')].filter(
    heading => !heading.closest(TOC_IGNORE) && heading.textContent.trim()
  );
  nameHeadings(headings);
  return headings.map(({ id, textContent }) => [id, textContent.trim().replace(/\s+/g, ' ')]);
}

try {
  for (let i = 0; !log.includes('Ready on'); i++) {
    if (i === 240 || server.exitCode !== null) throw new Error(`wrangler did not start\n${log}`);
    await sleep(250);
  }
  // The generated sitemap lists every published page; `/docs/…` are the source language's.
  const paths = [
    ...readFileSync(join(OUTPUT, 'sitemap.xml'), 'utf8').matchAll(
      /<loc>https:\/\/[^/]+(\/docs\/[^<]+)<\/loc>/g
    ),
  ].map(match => match[1]);
  mkdirSync(join(OUTPUT, 'search'), { recursive: true });
  for (const locale of I18N_PROJECT.locales) {
    const prefix = locale === I18N_PROJECT.sourceLocale ? '' : `/${locale}`;
    const index = {};
    for (const path of paths) index[path] = await read(prefix + path);
    const sections = Object.values(index).flat().length;
    // A page that stops rendering its headings on the server would empty the index without a trace.
    const empty = paths.filter(path => index[path].length === 0 && path !== '/docs/ai-prompt');
    if (empty.length) throw new Error(`${locale}: no headings in ${empty.join(', ')}`);
    writeFileSync(join(OUTPUT, `search/${locale}.json`), JSON.stringify(index));
    console.log(`search index: ${locale}, ${paths.length} pages, ${sections} sections`);
  }
} finally {
  const closed = new Promise(done => server.once('close', done));
  if (server.exitCode === null && server.kill()) await Promise.race([closed, sleep(5_000)]);
  rmSync(state, { recursive: true, force: true });
}
