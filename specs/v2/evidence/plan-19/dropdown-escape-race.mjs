import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage(); const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate',{rate:6});
const out = {};
for (let i = 0; i < 40; i++) {
  await p.goto('about:blank'); await p.goto('http://127.0.0.1:5185/two-engine.html#ng-primitives/dropdown');
  await p.getByTestId('trigger-a').waitFor();
  await p.getByTestId('trigger-a').focus();
  await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  await p.getByTestId('trigger-b').focus();
  const after = await p.evaluate(() => document.activeElement?.textContent?.trim().slice(0,20) ?? 'none');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  const active = await p.evaluate(() => document.activeElement?.textContent?.trim().slice(0,20));
  const key = `afterFocus=${after} final=${active} menus=${await p.getByRole('menu').count()}`;
  out[key] = (out[key] ?? 0) + 1;
}
console.log(out); await b.close();
