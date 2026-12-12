#!/usr/bin/env node
/**
 * Lifecycle and timing measurements of the integrated admin app (`e2e/quartz-consumer/admin.ts`),
 * from the production builds `check-quartz-consumer.mjs` made. Informational: it fails on nothing.
 *
 *   node scripts/check-quartz-consumer.mjs 22 --keep
 *   node scripts/measure-lifecycle.mjs <kept dir> [--cycles=50] [--only=<text>] [--out=<file.json>]
 *
 * Chromium only (the counters come from the DevTools protocol). For each scenario: a warm-up of 5
 * cycles, forced garbage collection, a reading, N cycles, forced garbage collection, a reading.
 * `nodes` and `listeners` are the DevTools counters (detached nodes included), `elements` the
 * elements in the document. Timing is click → first matching element, measured in the page.
 *
 * Never wait here with something that resolves to an element (`waitForSelector`, or a
 * `waitForFunction` whose value is a node): the handle Playwright keeps is a strong reference,
 * and the removed tree shows up as a leak of the library.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cpus, platform, release, totalmem } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dir = args.find(a => !a.startsWith('--'));
const option = name => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const CYCLES = Number(option('cycles') ?? 50);
const WARMUP = 5;
const ONLY = option('only') ?? '';
if (!dir) {
  console.error('usage: measure-lifecycle.mjs <kept consumer dir> [--cycles=50] [--out=file.json]');
  process.exit(2);
}

const drawerSelector = '[role="dialog"]';
const edit = 'button[aria-label="Edit Acme Analytics"]';
const actions = 'button[aria-label="Actions for Acme Analytics"]';

const gone = (page, selector) => page.waitForFunction(s => !document.querySelector(s), selector);

/** Clicks `trigger` and returns the milliseconds until `selector` exists. */
const timed = (page, trigger, selector) =>
  page.evaluate(
    ([trigger, selector]) =>
      new Promise(resolve => {
        const start = performance.now();
        const done = () => {
          if (!document.querySelector(selector)) return false;
          resolve(performance.now() - start);
          return true;
        };
        const observer = new MutationObserver(() => done() && observer.disconnect());
        observer.observe(document.body, { childList: true, attributes: true, subtree: true });
        // As a real click does: a programmatic one leaves focus where it was.
        document.querySelector(trigger).focus();
        document.querySelector(trigger).click();
        if (done()) observer.disconnect();
      }),
    [trigger, selector]
  );

const openDrawer = async page => {
  const ms = await timed(page, edit, drawerSelector);
  // Initial focus is placed after render; closing before it would measure a different thing.
  await page.waitForFunction(() => !!document.activeElement?.closest('[role="dialog"]'));
  return ms;
};
const closeDrawer = async page => {
  await page.keyboard.press('Escape');
  await gone(page, drawerSelector);
};

const SCENARIOS = {
  drawer: {
    cycle: async page => {
      const ms = await openDrawer(page);
      await closeDrawer(page);
      return ms;
    },
  },
  'virtual select, 10,000 rows': {
    setup: openDrawer,
    cycle: async page => {
      const owner = page.getByRole('combobox', { name: 'Account owner' });
      const id = await owner.evaluate(el => {
        el.id ||= 'measure-owner';
        return el.id;
      });
      const ms = await timed(page, `#${id}`, '[role="option"]');
      // ng-primitives keeps focus on the trigger; Quartz moves it into the list a frame after
      // the list appears (upstream finding 7), and a key pressed before that reaches the dialog.
      await page.waitForFunction(
        quartz =>
          quartz
            ? !!document.activeElement?.closest('[role="listbox"]')
            : document.activeElement?.getAttribute('aria-expanded') === 'true',
        page.url().includes(':5481')
      );
      await page.keyboard.press('End');
      await page.keyboard.press('Home');
      await page.keyboard.press('Escape');
      await gone(page, '[role="listbox"]');
      return ms;
    },
  },
  'virtual combobox, 10,000 rows, filtering': {
    setup: openDrawer,
    cycle: async page => {
      const input = page.getByRole('combobox', { name: 'Backup owner' });
      const start = Date.now();
      await input.fill('0987');
      await page.waitForFunction(() => document.querySelectorAll('[role="option"]').length === 11);
      const ms = Date.now() - start;
      await input.fill('');
      await page.keyboard.press('Escape');
      await gone(page, '[role="listbox"]');
      await page.getByRole('textbox', { name: 'Billing email' }).focus();
      return ms;
    },
  },
  'dropdown menu': {
    cycle: async page => {
      const ms = await timed(page, actions, '[role="menu"]');
      await page.keyboard.press('Escape');
      await gone(page, '[role="menu"]');
      return ms;
    },
  },
  'alert dialog': {
    cycle: async page => {
      await page.locator(actions).click();
      await page.getByRole('menuitem', { name: 'Delete' }).waitFor();
      const ms = await timed(page, '[role="menu"] > :last-child', '[role="alertdialog"]');
      await page.getByRole('button', { name: 'Keep' }).click();
      await gone(page, '[role="alertdialog"]');
      return ms;
    },
  },
  tooltip: {
    cycle: async page => {
      const start = Date.now();
      await page.locator(actions).hover();
      await page.waitForFunction(() => !!document.querySelector('[role="tooltip"]'));
      const ms = Date.now() - start;
      await page.mouse.move(1, 1);
      await gone(page, '[role="tooltip"]');
      return ms;
    },
  },
  'toast create and dismiss': {
    // A duplicate and its deletion: one component tree created and destroyed, one toast.
    cycle: async page => {
      await page.locator(actions).click();
      await page.getByRole('menuitem', { name: 'Duplicate' }).click();
      const copy = 'Actions for Acme Analytics (copy)';
      await page.getByRole('button', { name: copy }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      const start = Date.now();
      await page.getByRole('button', { name: 'Confirm deletion' }).click();
      await page.getByText('Customer deleted').first().waitFor();
      const ms = Date.now() - start;
      for (const close of await page.getByRole('button', { name: /dismiss|close/i }).all()) {
        await close.click().catch(() => {});
      }
      await page.waitForFunction(() => !document.body.textContent.includes('Customer deleted'));
      return ms;
    },
  },
  'tab panels destroyed and created': {
    cycle: async page => {
      const start = Date.now();
      await page.getByRole('tab', { name: 'Activity' }).click();
      await page.getByTestId('activity').waitFor();
      await page.getByRole('tab', { name: 'Directory' }).click();
      await page.getByRole('table').waitFor();
      return Date.now() - start;
    },
  },
  'search filtering': {
    cycle: async page => {
      const search = page.getByRole('searchbox', { name: 'Search customers' });
      const start = Date.now();
      await search.fill('cobalt');
      await page.getByTestId('row-1').waitFor({ state: 'detached' });
      await search.fill('');
      await page.getByTestId('row-1').waitFor();
      return Date.now() - start;
    },
  },
};

async function read(page, cdp) {
  await page.mouse.move(1, 1);
  await page.waitForTimeout(600);
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const get = name => metrics.find(m => m.name === name).value;
  return {
    nodes: get('Nodes'),
    listeners: get('JSEventListeners'),
    elements: await page.evaluate(() => document.getElementsByTagName('*').length),
    heapKB: Math.round(get('JSHeapUsedSize') / 1024),
  };
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return Math.round(sorted[Math.floor(sorted.length / 2)] * 10) / 10;
};
const p95 = values =>
  Math.round([...values].sort((a, b) => a - b)[Math.floor(values.length * 0.95)] * 10) / 10;

const APPS = ['admin-primitives', 'admin-quartz'];
const servers = APPS.map((name, i) =>
  spawn('node', [
    join(ROOT, 'scripts/serve-static.mjs'),
    join(dir, 'app/dist', name, 'browser'),
    String(5480 + i),
  ])
);
process.on('exit', () => servers.forEach(s => s.kill()));
const browser = await chromium.launch();
const report = {
  date: new Date().toISOString().slice(0, 10),
  environment: {
    os: `${platform()} ${release()}`,
    cpu: cpus()[0].model,
    cores: cpus().length,
    memoryGB: Math.round(totalmem() / 2 ** 30),
    node: process.version,
    browser: `Chromium ${browser.version()} (headless)`,
    build: 'Angular production AOT, packed @voltui/components',
  },
  method: { warmup: WARMUP, cycles: CYCLES },
  apps: {},
};
for (const [i, name] of APPS.entries()) {
  const url = `http://127.0.0.1:${5480 + i}/`;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await fetch(url).catch(() => null)) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  report.apps[name] = {};
  for (const [scenario, { setup, cycle }] of Object.entries(SCENARIOS).filter(([name]) =>
    name.includes(ONLY)
  )) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(10_000);
    const loadStart = Date.now();
    await page.goto(url, { waitUntil: 'load' });
    await page.getByRole('heading', { name: 'Customers' }).waitFor();
    const loadMs = Date.now() - loadStart;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await setup?.(page);
    for (let n = 0; n < WARMUP; n++) await cycle(page);
    const before = await read(page, cdp);
    const times = [];
    for (let n = 0; n < CYCLES; n++) times.push(await cycle(page));
    const after = await read(page, cdp);
    const delta = Object.fromEntries(Object.keys(before).map(k => [k, after[k] - before[k]]));
    report.apps[name][scenario] = {
      loadMs,
      medianMs: median(times),
      p95Ms: p95(times),
      before,
      after,
      delta,
    };
    console.log(
      `${name.padEnd(17)} ${scenario.padEnd(42)} median ${String(median(times)).padStart(6)} ms  p95 ${String(p95(times)).padStart(6)} ms  Δnodes ${delta.nodes}  Δlisteners ${delta.listeners}  Δelements ${delta.elements}  Δheap ${delta.heapKB} kB`
    );
    await page.close();
  }
}
await browser.close();
servers.forEach(s => s.kill());
const out = option('out');
if (out) writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
process.exit(0);
