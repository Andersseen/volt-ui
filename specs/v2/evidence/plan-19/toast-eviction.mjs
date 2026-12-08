import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const e of ['ng-primitives','quartz']) {
  const p = await b.newPage();
  await p.goto(`http://127.0.0.1:5185/two-engine.html#${e}/toast`);
  await p.getByTestId('show-three').click(); await p.getByTestId('show-one').click();
  await p.waitForTimeout(500);
  const t = () => p.locator('volt-toast:visible volt-toast-title').allTextContents();
  const before = await t();
  for (let i = 0; i < 3; i++) { await p.locator('volt-toast:visible').last().getByRole('button').click(); await p.waitForTimeout(300); }
  console.log(e, 'visible with 4 shown:', before, '| after closing the visible three:', await t(), '| total volt-toast:', await p.locator('volt-toast').count());
  await p.close();
}
await b.close();
