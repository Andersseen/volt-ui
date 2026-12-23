import type { Locator, Page } from '@playwright/test';
import { test, expect } from './fixtures';

/**
 * Headlines painted with a gradient through `background-clip: text` only show the ink that falls
 * inside their own box. With the tight leading of `landing-display`, descenders and accents fall
 * outside it and were cut ("Design your system." lost the tail of its g and y).
 *
 * Each headline is drawn twice, clipped to its box and as plain text, and the ink has to span the
 * same rows.
 */
const HEADLINES = [
  { path: '/', name: 'hero', selector: 'app-hero-copy h1' },
  { path: '/', name: 'recipes', selector: 'app-landing-recipes h2' },
  { path: '/create-theme', name: 'theme studio', selector: 'main h1' },
];

/** First and last row with ink, in CSS pixels from the top of the captured area. */
async function inkRows(page: Page, headline: Locator, paint: 'clipped' | 'plain') {
  await headline.evaluate((element, mode) => {
    element.style.cssText =
      mode === 'clipped'
        ? 'visibility: visible; background-image: linear-gradient(#000, #000)'
        : 'visibility: visible; background: none; color: #000';
  }, paint);
  const box = (await headline.boundingBox())!;
  const area = { x: box.x, y: box.y - 40, width: box.width, height: box.height + 80 };
  const png = (await page.screenshot({ clip: area, scale: 'css' })).toString('base64');
  return page.evaluate(async source => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const rows = Array.from({ length: image.height }, (_, y) => y).filter(y => {
      for (let x = 0; x < image.width; x++) if (data[(y * image.width + x) * 4] < 128) return true;
      return false;
    });
    return { first: rows[0], last: rows[rows.length - 1] };
  }, png);
}

for (const locale of ['', '/es', '/uk']) {
  for (const width of [1280, 360]) {
    for (const { path, name, selector } of HEADLINES) {
      test(`${name} headline ${locale || '/en'} at ${width}px shows all of its ink`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(locale && path === '/' ? locale : `${locale}${path}`);
        const headline = page.locator(selector).first();
        await headline.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.fonts.ready);
        await page.addStyleTag({
          content:
            'html, body { background: #fff !important } body * { visibility: hidden; animation: none !important; transition: none !important }',
        });

        const plain = await inkRows(page, headline, 'plain');
        expect(plain.last).toBeGreaterThan(plain.first);
        expect(await inkRows(page, headline, 'clipped')).toEqual(plain);
      });
    }
  }
}
