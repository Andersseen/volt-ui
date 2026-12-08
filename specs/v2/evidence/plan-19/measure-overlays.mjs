import { chromium, firefox, webkit } from '@playwright/test';
const engines = { chromium, firefox, webkit };
const browserName = process.argv[2] ?? 'chromium';
const out = process.argv[3] ?? '';
const base = 'http://127.0.0.1:5185';
const browser = await engines[browserName].launch();
const result = {};
for (const engine of ['ng-primitives', 'quartz']) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  page.on('pageerror', e => console.log(engine, 'pageerror', e.message));
  // Toast stack, top-end and bottom-start
  for (const placement of ['top-end', 'bottom-start', 'top-center']) {
    await page.goto(`${base}/two-engine.html?placement=${placement}#${engine}/toast`);
    await page.getByTestId('show-three').click();
    await page.waitForTimeout(800);
    const toasts = await page.evaluate(() => [...document.querySelectorAll('volt-toast')].map(t => {
      const r = t.getBoundingClientRect();
      return { text: t.querySelector('volt-toast-title')?.textContent?.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    }));
    result[`${engine}:toast:${placement}`] = toasts;
    await page.screenshot({ path: `${out}/${browserName}-${engine}-toast-${placement}.png` });
  }
  // inline anchors
  await page.goto(`${base}/two-engine.html#${engine}/anchor`);
  const anchors = {};
  for (const [id, role] of [['tooltip-button', 'tooltip'], ['menu-button', 'menu'], ['popover-button', 'dialog']]) {
    const host = page.getByTestId(id);
    const button = host.locator('button');
    if (role === 'tooltip') { await button.hover(); } else { await button.click(); }
    const overlay = page.getByRole(role).first();
    await overlay.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    const hb = await host.boundingBox(); const bb = await button.boundingBox(); const ob = await overlay.boundingBox().catch(() => null);
    anchors[id] = { hostTop: hb?.y, hostBottom: hb && hb.y + hb.height, buttonBottom: bb && bb.y + bb.height, overlayTop: ob?.y, gapFromButton: ob && bb && Math.round((ob.y - (bb.y + bb.height)) * 10) / 10 };
    await page.keyboard.press('Escape'); await page.mouse.move(0, 0); await page.waitForTimeout(300);
  }
  result[`${engine}:anchor`] = anchors;
  await page.close();
}
console.log(JSON.stringify(result, null, 1));
await browser.close();
