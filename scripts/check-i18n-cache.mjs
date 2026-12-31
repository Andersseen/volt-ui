#!/usr/bin/env node
/**
 * No visit waits for Glossa: serves a built application in the real Cloudflare worker
 * (`wrangler pages dev`) with a translation server that takes 4 s to answer, then with one that is
 * down, and fails if a page is slow, broken or shows message keys instead of text. Then it edits a text
 * and starts the worker again: the first visit must get the build's text at once, and a later one the
 * edit, which proves the renewal behind the response is not cut off when the response ends.
 *
 *   VITE_I18N_REMOTE='http://127.0.0.1:8790/i18n/volt-ui/{locale}.json' pnpm build
 *   VITE_I18N_REMOTE=… node scripts/check-i18n-cache.mjs [--app recipes] [--port 8796]
 *
 * The build needs the fixtures server on that port, and so does this script; it starts one when
 * nothing listens there.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const value = name => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const app = value('--app') ?? 'web';
const port = Number(value('--port') ?? 8796);
const remote = process.env.VITE_I18N_REMOTE;
if (!remote) {
  console.error('Set VITE_I18N_REMOTE to the fixtures server the application was built with.');
  process.exit(1);
}

const GLOSSA_DELAY_MS = 4_000;
/** The promise: the second request to a page. */
const LIMIT_MS = 300;
/** The first one also starts the worker's code, so it only has to prove it did not wait for Glossa. */
const FIRST_LIMIT_MS = GLOSSA_DELAY_MS / 2;
const RENEWAL_DELAY_MS = 1_500;
const EDITED = 'Edited-in-Glossa';
const PAGES =
  app === 'recipes'
    ? ['/', '/es', '/blocks', '/blocks/hero']
    : ['/', '/es', '/docs/components/select', '/es/docs/components/button'];

const glossa = new URL(remote.replace('{locale}', 'en'));
const control = query => fetch(new URL(`/__control?${query}`, glossa));
const served = async () => (await (await fetch(new URL('/__stats', glossa))).json()).served;
const states = [];
const children = [];
const start = (command, args, options) => {
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options });
  child.log = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', d => (child.log += d));
  children.push(child);
  return child;
};
async function until(what, probe) {
  for (let i = 0; i < 120; i++) {
    if (await probe().catch(() => false)) return;
    await sleep(250);
  }
  throw new Error(`${what} did not start\n${children.map(child => child.log).join('\n')}`);
}

const problems = [];
const catalog = Object.fromEntries(
  ['en', 'es'].map(locale => [
    locale,
    JSON.parse(
      readFileSync(join(ROOT, `packages/shared/i18n/__fixtures__/${locale}.json`), 'utf8')
    ),
  ])
);

/** A new worker with an empty Cloudflare cache: a copy left by another one would be fresh, and never renewed. */
async function startWorker() {
  const state = mkdtempSync(join(tmpdir(), 'volt-i18n-cache-'));
  states.push(state);
  const wrangler = start(
    join(ROOT, 'node_modules/.bin/wrangler'),
    ['pages', 'dev', '--ip', '127.0.0.1', '--port', String(port), '--persist-to', state],
    { cwd: join(ROOT, 'apps', app), env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } }
  );
  await until('wrangler', async () => wrangler.log.includes('Ready on'));
  return wrangler;
}
const stop = child => {
  if (child.exitCode !== null || child.signalCode !== null) return undefined;
  const closed = new Promise(done => child.once('close', done));
  child.kill('SIGTERM');
  return Promise.race([closed, sleep(5_000)]);
};

async function visit(
  path,
  limit,
  label,
  text = catalog[path.startsWith('/es') ? 'es' : 'en'].nav.docs
) {
  const begun = performance.now();
  // A query keeps the visit out of the page cache of Recipes: this check is about the render behind it.
  const response = await fetch(`http://127.0.0.1:${port}${path}?rendered`);
  const html = await response.text();
  const ms = Math.round(performance.now() - begun);
  console.log(`  ${label.padEnd(12)} ${path.padEnd(30)} ${response.status} ${ms} ms`);
  if (response.status !== 200) problems.push(`${label} ${path}: HTTP ${response.status}`);
  if (ms > limit) problems.push(`${label} ${path}: ${ms} ms (limit ${limit} ms)`);
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, '');
  if (!visible.includes(text)) problems.push(`${label} ${path}: does not show "${text}"`);
  if (visible.includes('>nav.docs<')) problems.push(`${label} ${path}: shows message keys`);
}

try {
  if ((await served().catch(() => null)) === null) {
    start(process.execPath, [join(ROOT, 'scripts/serve-i18n-fixtures.mjs'), '--port', glossa.port]);
    await until('the fixtures server', async () => (await served()) >= 0);
  }
  await control(`delay=${GLOSSA_DELAY_MS}`);
  const before = await served();
  const worker = await startWorker();

  console.log(`${app}: translation server answering in ${GLOSSA_DELAY_MS} ms`);
  for (const path of PAGES) await visit(path, FIRST_LIMIT_MS, 'first visit');
  for (const path of PAGES) await visit(path, LIMIT_MS, 'second visit');
  if ((await served()) === before) problems.push('the worker never asked for newer translations');

  await control('status=503');
  console.log(`${app}: translation server down`);
  for (const path of PAGES) await visit(path, LIMIT_MS, 'outage');

  await stop(worker);
  // Slow enough that the renewal is still running when the first response has ended.
  await control(`delay=${RENEWAL_DELAY_MS}&edit=${EDITED}`);
  await startWorker();
  console.log(`${app}: a text edited since the build`);
  await visit(PAGES.at(-1), FIRST_LIMIT_MS, 'first visit');
  // This worker has just started. Warm it as the runs above are, so the limit below measures the promise
  // and not how fast the machine compiles the application.
  for (const path of PAGES) await (await fetch(`http://127.0.0.1:${port}${path}`)).text();
  await sleep(RENEWAL_DELAY_MS + 1_000);
  await visit(PAGES.at(-1), LIMIT_MS, 'after it', EDITED);
} finally {
  await control('delay=0').catch(() => undefined);
  await Promise.all(children.map(stop));
  for (const state of states) rmSync(state, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(`${app}: no visit waited for the translation server`);
