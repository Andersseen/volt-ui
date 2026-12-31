#!/usr/bin/env node
/**
 * Makes the 1200×630 social card of every Recipes block, layout and pattern, from the entry's own
 * preview page (`/preview/blocks/hero`), and adds them to the finished build:
 *
 *   dist/apps/recipes/analog/public/og/blocks-hero.jpg
 *
 * Run after `pnpm build:recipes` and before the deployment. They are not committed: a picture of
 * code goes stale without anyone noticing. It fails if a preview is empty or a picture is missing.
 * Without this step the site still works: `/og/*` answers with the site's own card.
 *
 *   node scripts/generate-entry-images.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { routesConfig } from './lib/pages-output.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = join(ROOT, 'dist/apps/recipes/analog/public');
const PORT = 8796;
const BASE = `http://127.0.0.1:${PORT}`;
const CARD = { width: 1200, height: 630 };
/** The box below the title. The preview is drawn at its size, so its text is as sharp as the title. */
const SHOT = { width: 1088, height: 496 };
const PAGES = 4;

async function catalog() {
  const vite = await createServer({
    configFile: false,
    root: ROOT,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
    resolve: { alias: { '@shared': join(ROOT, 'packages/shared') } },
  });
  try {
    const { CATALOG, isolatedPath } = await vite.ssrLoadModule(
      '/apps/recipes/src/app/lib/catalog.ts'
    );
    const { entryImage } = await vite.ssrLoadModule('/apps/recipes/src/app/lib/site.ts');
    return CATALOG.map(entry => ({
      page: entry.path,
      preview: isolatedPath(entry),
      out: join(OUTPUT, entryImage(entry.id).path),
    }));
  } finally {
    await vite.close();
  }
}

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    const response = await fetch(BASE).catch(() => null);
    if (response?.ok) return;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error(`the Recipes worker did not answer on ${BASE}`);
}

const mark = (await readFile(join(ROOT, 'apps/recipes/public/favicon.svg'))).toString('base64');
const escape = text => text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

const card = (title, shot, background) => `<!doctype html><html><body style="margin:0">
<div style="position:relative;width:${CARD.width}px;height:${CARD.height}px;overflow:hidden;background:radial-gradient(900px 500px at 85% 0%, #2b2a6b 0%, #07070b 62%);color:#fff;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif">
  <div style="display:flex;align-items:center;gap:20px;padding:32px 56px 0;height:72px">
    <img src="data:image/svg+xml;base64,${mark}" width="60" height="60" />
    <div style="font-size:42px;font-weight:700;letter-spacing:-0.02em;white-space:nowrap">${escape(title)}</div>
    <div style="margin-left:auto;font-size:26px;color:#a5a8c4;white-space:nowrap">recipes.voltui.dev</div>
  </div>
  <div style="position:absolute;left:56px;top:134px;width:${SHOT.width}px;height:${SHOT.height}px;display:flex;align-items:center;background:${background};border-radius:14px 14px 0 0;overflow:hidden;box-shadow:0 20px 60px rgb(0 0 0 / .5)">
    <img src="data:image/png;base64,${shot}" />
  </div>
</div></body></html>`;

const entries = await catalog();
const server = spawn(
  join(ROOT, 'node_modules/.bin/wrangler'),
  ['pages', 'dev', '--ip', '127.0.0.1', '--port', String(PORT)],
  { cwd: join(ROOT, 'apps/recipes'), env: { ...process.env, NO_COLOR: '1' }, stdio: 'ignore' }
);
let browser;
try {
  await waitForServer();
  await mkdir(join(OUTPUT, 'og'), { recursive: true });
  browser = await chromium.launch();
  const queue = [...entries];
  await Promise.all(
    Array.from({ length: PAGES }, async () => {
      const context = await browser.newContext({ viewport: SHOT, reducedMotion: 'reduce' });
      const page = await context.newPage();
      const canvas = await context.newPage();
      await canvas.setViewportSize(CARD);
      for (let entry = queue.shift(); entry; entry = queue.shift()) {
        const html = await (await fetch(BASE + entry.page)).text();
        const title = html.match(/<title>([^<]+)<\/title>/)?.[1].replace(/ — Volt UI$/, '');
        await page.goto(BASE + entry.preview, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const box = await page.locator('app-entry-view > *').first().boundingBox();
        if (!title || !box?.height) throw new Error(`${entry.preview} shows nothing`);
        // Reduced motion leaves only what is drawn once: canvases and entrance states.
        await page.waitForTimeout(800);
        // A bar or a footer is shorter than the card: only its own height, centred.
        const height = Math.min(SHOT.height, Math.ceil(box.y + box.height));
        const shot = await page.screenshot({ clip: { x: 0, y: 0, width: SHOT.width, height } });
        const background = await page.evaluate(
          () => getComputedStyle(document.body).backgroundColor
        );
        await canvas.setContent(card(title, shot.toString('base64'), background));
        await canvas.screenshot({ path: entry.out, type: 'jpeg', quality: 82 });
      }
      await context.close();
    })
  );
} finally {
  await browser?.close();
  server.kill();
}

let bytes = 0;
for (const { out } of entries) bytes += (await stat(out)).size;

// Static files: Cloudflare serves them without starting the worker.
const routes = join(OUTPUT, '_routes.json');
const { exclude } = JSON.parse(await readFile(routes, 'utf8'));
await writeFile(
  routes,
  `${JSON.stringify(routesConfig([...new Set([...exclude, '/og/*'])]), null, 2)}\n`
);
console.log(
  `${entries.length} social cards, ${Math.round(bytes / entries.length / 1024)} KB on average`
);
