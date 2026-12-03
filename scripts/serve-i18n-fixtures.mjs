#!/usr/bin/env node
/**
 * Serves the committed catalog snapshots (packages/shared/i18n/__fixtures__) the way Glossa does,
 * so CI can build and test an app while Glossa is down. Never used by a deployed build.
 *
 *   node scripts/serve-i18n-fixtures.mjs [--port 8790]
 *   VITE_I18N_REMOTE='http://127.0.0.1:8790/i18n/volt-ui/{locale}.json' pnpm build:recipes
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const arg = process.argv.indexOf('--port');
const port = arg > -1 ? Number(process.argv[arg + 1]) : 8790;
const fixtures = new URL('../packages/shared/i18n/__fixtures__/', import.meta.url);

createServer(async (request, response) => {
  const locale = /^\/i18n\/volt-ui\/(en|es|uk)\.json$/.exec(request.url ?? '')?.[1];
  if (!locale) return void response.writeHead(404).end();
  response.writeHead(200, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
  });
  response.end(await readFile(new URL(`${locale}.json`, fixtures)));
}).listen(port, '127.0.0.1', () => console.log(`i18n fixtures on http://127.0.0.1:${port}`));
