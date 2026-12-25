#!/usr/bin/env node
/**
 * Serves the committed catalog snapshots (packages/shared/i18n/__fixtures__) the way Glossa does,
 * so CI can build and test either app while Glossa is down. Never used by a deployed build.
 *
 *   node scripts/serve-i18n-fixtures.mjs [--port 8790]      (or I18N_FIXTURES_PORT)
 *   VITE_I18N_REMOTE='http://127.0.0.1:8790/i18n/volt-ui/{locale}.json' pnpm build
 *
 * The URL is baked into the build, so the build and its tests must use the same port.
 */
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const arg = process.argv.indexOf('--port');
const port = Number(arg > -1 ? process.argv[arg + 1] : (process.env.I18N_FIXTURES_PORT ?? 8790));
const fixtures = new URL('../packages/shared/i18n/__fixtures__/', import.meta.url);

function die(message) {
  console.error(`i18n fixtures: ${message}`);
  process.exit(1);
}

if (!Number.isInteger(port) || port < 0 || port > 65535) die(`invalid port "${port}"`);

// Read and parsed once, so a missing or malformed catalog stops the server instead of a later request.
const catalogs = new Map(
  ['en', 'es', 'uk'].map(locale => {
    const path = fileURLToPath(new URL(`${locale}.json`, fixtures));
    try {
      const body = readFileSync(path, 'utf8');
      JSON.parse(body);
      return [locale, body];
    } catch (error) {
      return die(`cannot serve ${path}: ${error.message}`);
    }
  })
);

// `/__stats` says how many catalogs were served, so a job can prove the app under test asked here.
// `/__control?delay=4000&status=503` makes it slow or broken, and `edit=…` replaces the text of
// `nav.docs` as an edit in Glossa would, for `pnpm check:i18n-cache`.
let served = 0;
let delay = 0;
let status = 200;
let edit = null;
const server = createServer(async (request, response) => {
  if (request.url?.startsWith('/__control')) {
    const params = new URL(request.url, 'http://localhost').searchParams;
    delay = Number(params.get('delay') ?? 0);
    status = Number(params.get('status') ?? 200);
    edit = params.get('edit');
    return void response.writeHead(204).end();
  }
  if (request.url === '/__stats') {
    response.writeHead(200, { 'content-type': 'application/json' });
    return void response.end(JSON.stringify({ served }));
  }
  const locale = /^\/i18n\/volt-ui\/(en|es|uk)\.json$/.exec(request.url ?? '')?.[1];
  if (!locale) return void response.writeHead(404).end();
  served += 1;
  if (delay) await new Promise(done => setTimeout(done, delay));
  if (status !== 200) return void response.writeHead(status).end();
  response.writeHead(200, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
  });
  if (edit === null) return void response.end(catalogs.get(locale));
  const catalog = JSON.parse(catalogs.get(locale));
  catalog.nav.docs = edit;
  response.end(JSON.stringify(catalog));
});

server.on('error', error =>
  die(
    error.code === 'EADDRINUSE'
      ? `port ${port} is already in use; stop the other process or pass --port`
      : error.message
  )
);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.closeAllConnections();
    server.close(() => process.exit(0));
  });
}
server.listen(port, '127.0.0.1', () =>
  console.log(`i18n fixtures on http://127.0.0.1:${server.address().port}`)
);
