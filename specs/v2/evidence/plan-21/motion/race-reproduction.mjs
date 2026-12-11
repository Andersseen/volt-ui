// VOLT-AUD-014 reproduction: node specs/v2/evidence/plan-21/motion/race-reproduction.mjs <origin>
// with ENGINES=chromium,firefox,webkit against `vite preview` of the docs build. The committed
// regression is e2e/motion-lifecycle.spec.ts.
import { chromium, firefox, webkit } from '@playwright/test';
const base = process.argv[2] ?? 'http://127.0.0.1:5191';
const types = { chromium, firefox, webkit };
for (const name of (process.env.ENGINES ?? 'chromium').split(','))
  for (const reduced of [false, true]) {
    const b = await types[name].launch();
    const ctx = await b.newContext({
      reducedMotion: reduced ? 'reduce' : 'no-preference',
      viewport: { width: 1280, height: 800 },
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 160)));
    page.on('console', m => {
      if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160));
    });
    let navigations = 0;
    for (let i = 0; i < 4; i++) {
      await page.goto(`${base}/docs/components`);
      await page.waitForLoadState('networkidle');
      // Scroll cards into view (reveals start), then leave the route before they finish.
      await page.evaluate(() => window.scrollBy(0, 1400));
      await page.waitForTimeout(60);
      await page.getByTestId('language-trigger').click();
      await page.getByTestId('language-option-en').waitFor();
      await page
        .getByTestId(i % 2 ? 'language-option-uk' : 'language-option-es')
        .evaluate(el => el.click());
      await page.waitForURL(/\/(es|uk)\/docs\/components/);
      navigations++;
      await page.evaluate(() => window.scrollBy(0, 1400));
      await page.waitForTimeout(40);
      await page
        .getByRole('link', { name: 'Input OTP' })
        .first()
        .evaluate(el => el.click());
      await page.waitForURL(/input-otp/);
      await page.waitForTimeout(1500);
    }
    const hiddenCards = await page.evaluate(
      () => [...document.querySelectorAll('[appreveal], [ng-reflect-app-reveal]')].length
    );
    console.log(
      name,
      reduced ? 'reduced' : 'motion',
      'navigations',
      navigations,
      'errors',
      errors.length,
      JSON.stringify([...new Set(errors)].slice(0, 2))
    );
    await b.close();
  }
