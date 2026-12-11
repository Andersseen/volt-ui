// Toast heap in a production build (Plan 21, workstream J; Plan 20's open question).
//
//   1. build e2e/consumer/toast-heap.html with `vite build` (an input added to e2e/consumer/vite.config.ts
//      through mergeConfig; see the Plan 21 record) and serve it with `vite preview`;
//   2. node specs/v2/evidence/plan-21/toast-heap/measure.mjs http://127.0.0.1:5211
//
// Chromium only (CDP): each engine in a fresh page, 5 warm-up cycles, then the JS heap after a forced
// garbage collection at 0, 30, 60 and 300 cycles. A cycle shows three notifications and dismisses all.
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:5211';
const checkpoints = [0, 30, 60, 300];
const browser = await chromium.launch();
const results = {};
for (const engine of ['ng-primitives', 'quartz']) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  await page.goto(`${base}/toast-heap.html#${engine}`);
  const button = page.getByTestId('cycle');
  await button.waitFor();
  const devMode = await page.evaluate(() => typeof window.ng !== 'undefined');
  const cdp = await page.context().newCDPSession(page);
  let done = 0;
  const run = async n => {
    for (let i = 0; i < n; i++) {
      await button.click();
      done++;
      await page.waitForFunction(c => document.body.dataset.cycles === String(c), done);
      // Wait for the exit animation: every notification gone from the DOM.
      await page.waitForFunction(() => document.querySelectorAll('volt-toast').length === 0);
    }
  };
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    const nodes = await page.evaluate(() => document.getElementsByTagName('*').length);
    return { usedMB: +(usedSize / 1048576).toFixed(2), nodes };
  };
  await run(5);
  const rows = [];
  let previous = 0;
  for (const target of checkpoints) {
    await run(target - previous);
    previous = target;
    rows.push({ cycles: target, ...(await heap()) });
  }
  const growth = +(rows.at(-1).usedMB - rows[0].usedMB).toFixed(2);
  results[engine] = { devMode, rows, growthMB: growth, perCycleKB: +((growth * 1024) / 300).toFixed(1), errors };
  console.log(engine, JSON.stringify(results[engine]));
  await page.close();
}
await browser.close();
console.log(JSON.stringify({ chromium: chromium.name(), results }, null, 2));
