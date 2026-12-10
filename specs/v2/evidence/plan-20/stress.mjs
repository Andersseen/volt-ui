// Plan 20, workstream G: lifecycle stress on both engines, against the built package.
//
//   pnpm build:lib
//   pnpm exec vite --config e2e/consumer/vite.config.ts --host 127.0.0.1 --port 5185 --strictPort &
//   node specs/v2/evidence/plan-20/stress.mjs <chromium|firefox|webkit> [cycles] > out.json
//
// Per engine and scenario: `cycles` open/close (or show/dismiss) cycles in one page, each timed
// from the action to the observable end state; the DOM node count and, in Chromium, the JS heap
// after a forced GC, before the first and after the last cycle; and every page error. Numbers are
// the median, p90, min and max of the per-cycle times in milliseconds, with the sample count. They
// describe this machine, not a budget: compare engines and runs, not absolute values.
import { chromium, firefox, webkit } from '@playwright/test';

const [browserName = 'chromium', cyclesArg = '60'] = process.argv.slice(2);
const cycles = Number(cyclesArg);
const base = process.env.BASE ?? 'http://127.0.0.1:5185';
const browser = await { chromium, firefox, webkit }[browserName].launch();

const stats = samples => {
  const s = [...samples].sort((a, b) => a - b);
  const at = q => s[Math.min(s.length - 1, Math.floor(q * s.length))];
  const round = v => Math.round(v * 10) / 10;
  return {
    n: s.length,
    median: round(at(0.5)),
    p90: round(at(0.9)),
    min: round(s[0]),
    max: round(s[s.length - 1]),
  };
};

async function footprint(page, cdp) {
  const nodes = await page.evaluate(() => document.getElementsByTagName('*').length);
  if (!cdp) return { nodes, heapMB: null };
  await cdp.send('HeapProfiler.collectGarbage');
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  return { nodes, heapMB: Math.round((usedSize / 1048576) * 100) / 100 };
}

const SCENARIOS = {
  // A menu opened by click and closed with Escape, focus back on the trigger.
  dropdown: {
    url: engine => `${base}/two-engine.html#${engine}/dropdown`,
    ready: page => page.getByTestId('trigger-a').waitFor(),
    async cycle(page) {
      await page.getByTestId('trigger-a').click();
      await page.getByRole('menu').first().waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await page.getByRole('menu').first().waitFor({ state: 'detached' });
    },
  },
  // A popover anchored inline, opened and closed.
  popover: {
    url: engine => `${base}/two-engine.html#${engine}/anchor`,
    ready: page => page.getByTestId('popover-button').waitFor(),
    async cycle(page) {
      await page.getByTestId('popover-button').locator('button').click();
      await page.getByRole('dialog').first().waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').first().waitFor({ state: 'detached' });
    },
  },
  // Three toasts shown, then all dismissed and gone from the DOM (exit animation included).
  toast: {
    url: engine => `${base}/two-engine.html?placement=top-end#${engine}/toast`,
    ready: page => page.getByTestId('show-three').waitFor(),
    async cycle(page) {
      await page.getByTestId('show-three').click();
      await page.locator('volt-toast').nth(2).waitFor({ state: 'visible' });
      await page.getByTestId('dismiss-all').click();
      await page.locator('volt-toast').first().waitFor({ state: 'detached' });
    },
  },
};

const result = {
  browser: browserName,
  browserVersion: browser.version(),
  cycles,
  node: process.version,
  date: new Date().toISOString(),
  runs: {},
};
for (const engine of ['ng-primitives', 'quartz']) {
  for (const [name, scenario] of Object.entries(SCENARIOS)) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const cdp = browserName === 'chromium' ? await page.context().newCDPSession(page) : null;
    await page.goto(scenario.url(engine));
    await scenario.ready(page);
    await page.mouse.move(0, 0);
    // One warm-up cycle so lazy chunks and first-render costs are not in the samples.
    await scenario.cycle(page);
    const before = await footprint(page, cdp);
    const times = [];
    let failure = null;
    for (let i = 0; i < cycles; i++) {
      const start = performance.now();
      try {
        await scenario.cycle(page);
      } catch (error) {
        failure = `cycle ${i}: ${error.message.split('\n')[0]}`;
        break;
      }
      times.push(performance.now() - start);
    }
    const after = await footprint(page, cdp);
    result.runs[`${engine}:${name}`] = {
      cycleMs: stats(times),
      before,
      after,
      nodeDelta: after.nodes - before.nodes,
      heapDeltaMB:
        after.heapMB === null ? null : Math.round((after.heapMB - before.heapMB) * 100) / 100,
      errors,
      failure,
    };
    await page.close();
  }
}
await browser.close();
console.log(JSON.stringify(result, null, 1));
