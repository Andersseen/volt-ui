import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';

/**
 * The toast stack on both engines, against the built package (`/two-engine.html`, fixture
 * `e2e/consumer/src/two-engine/toast.ts`): where each notification is, how many show, how they
 * leave (button, swipe, exit animation) and where focus goes when one leaves. The geometry tests
 * load the same page with each engine and compare the boxes; before Plan 19 the default stack had
 * no gap and ignored `maxToasts`, and the Quartz one had a wider gap and the newest on top.
 */
type Engine = 'ng-primitives' | 'quartz';
const ENGINES: readonly Engine[] = ['ng-primitives', 'quartz'];
const PLACEMENTS = [
  'top-start',
  'top-center',
  'top-end',
  'bottom-start',
  'bottom-center',
  'bottom-end',
] as const;

const toasts = (page: Page): Locator => page.locator('volt-toast:visible');

async function open(
  page: Page,
  engine: Engine,
  placement = 'top-end',
  setup?: (page: Page) => Promise<void>
): Promise<void> {
  await page.goto(`/two-engine.html?placement=${placement}#${engine}/toast`);
  await expect(page.getByTestId('show-three')).toBeVisible();
  await setup?.(page);
}

interface Box {
  readonly title: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Visible notifications in DOM order, once their positions have stopped changing. */
async function stack(page: Page, count: number): Promise<Box[]> {
  await expect(toasts(page)).toHaveCount(count);
  const read = () =>
    toasts(page).evaluateAll(elements =>
      elements.map(element => {
        const box = element.getBoundingClientRect();
        return {
          title: element.querySelector('volt-toast-title')?.textContent?.trim() ?? '',
          x: Math.round(box.x),
          y: Math.round(box.y),
          width: Math.round(box.width),
          height: Math.round(box.height),
        };
      })
    );
  let previous = '';
  await expect
    .poll(async () => {
      const current = JSON.stringify(await read());
      const settled = current === previous;
      previous = current;
      return settled;
    })
    .toBe(true);
  return (await read()).sort((a, b) => a.y - b.y);
}

async function measure(
  browser: Browser,
  engine: Engine,
  placement: string,
  viewport = { width: 1280, height: 800 },
  setup?: (page: Page) => Promise<void>
): Promise<Box[]> {
  const page = await browser.newPage({ viewport });
  try {
    await open(page, engine, placement, setup);
    await page.getByTestId('show-three').click();
    return await stack(page, 3);
  } finally {
    await page.close();
  }
}

function expectInside(boxes: Box[], viewport: { width: number; height: number }): void {
  for (const box of boxes) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
  }
}

test.describe('toast stack: the same on both engines', () => {
  for (const placement of PLACEMENTS) {
    test(`${placement}: order, gap, width and offsets`, async ({ browser }) => {
      const viewport = { width: 1280, height: 800 };
      const [primitives, quartz] = await Promise.all(
        ENGINES.map(engine => measure(browser, engine, placement, viewport))
      );
      expect(quartz).toEqual(primitives);
      expectInside(primitives, viewport);
      // Oldest first, a 14 px gap (the default `gap`), one width: the stack reads top to bottom.
      expect(primitives.map(box => box.title)).toEqual(['Toast 1', 'Toast 2', 'Toast 3']);
      for (let i = 1; i < primitives.length; i++) {
        const gap = primitives[i].y - (primitives[i - 1].y + primitives[i - 1].height);
        expect(gap).toBe(14);
        expect(primitives[i].width).toBe(primitives[0].width);
      }
    });
  }

  test('a 360 px viewport: every notification inside it', async ({ browser }) => {
    const viewport = { width: 360, height: 740 };
    for (const placement of ['top-start', 'top-end', 'bottom-center'] as const) {
      const [primitives, quartz] = await Promise.all(
        ENGINES.map(engine => measure(browser, engine, placement, viewport))
      );
      expect(quartz).toEqual(primitives);
      expectInside(primitives, viewport);
    }
  });

  test('right-to-left: both engines place the stack the same way', async ({ browser }) => {
    const rtl = async (page: Page) => {
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
    };
    for (const placement of ['top-start', 'bottom-end'] as const) {
      const [primitives, quartz] = await Promise.all(
        ENGINES.map(engine =>
          measure(browser, engine, placement, { width: 1280, height: 800 }, rtl)
        )
      );
      expect(quartz).toEqual(primitives);
    }
  });
});

for (const engine of ENGINES) {
  test.describe(`toast lifecycle (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      (page as Page & { __errors?: string[] }).__errors = errors;
      await open(page, engine);
    });

    test.afterEach(async ({ page }) => {
      expect((page as Page & { __errors?: string[] }).__errors ?? []).toEqual([]);
    });

    test('above the page: the topmost element under a notification is the notification', async ({
      page,
    }) => {
      await page.getByTestId('show-one').click();
      const toast = toasts(page).first();
      await expect(toast).toBeVisible();
      const hit = await toast.evaluate(element => {
        const box = element.getBoundingClientRect();
        const top = element.ownerDocument.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2
        );
        return !!top && element.contains(top);
      });
      expect(hit).toBe(true);
    });

    test('at most maxToasts (3) show at once', async ({ page }) => {
      await page.getByTestId('show-three').click();
      await page.getByTestId('show-three').click();
      await expect(toasts(page)).toHaveCount(3);
      // The newest three, in order.
      await expect(toasts(page).locator('volt-toast-title')).toHaveText([
        'Toast 4',
        'Toast 5',
        'Toast 6',
      ]);
    });

    test('dismissing one notification twice resolves both calls and removes one', async ({
      page,
    }) => {
      await page.getByTestId('show-three').click();
      await expect(toasts(page)).toHaveCount(3);
      await page.getByTestId('dismiss-twice').click();
      await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '1');
      await expect(toasts(page)).toHaveCount(2);
      await expect(toasts(page).locator('volt-toast-title')).toHaveText(['Toast 2', 'Toast 3']);
    });

    test('a swipe past the threshold dismisses; a short one snaps back', async ({ page }) => {
      await page.getByTestId('show-one').click();
      const toast = toasts(page).first();
      await expect(toast).toBeVisible();
      const box = (await toast.boundingBox())!;
      const fromX = box.x + 24;
      const fromY = box.y + box.height / 2;

      // 20 px, slowly: under the threshold and the velocity, so it returns.
      await page.mouse.move(fromX, fromY);
      await page.mouse.down();
      for (let dx = 2; dx <= 20; dx += 2) {
        await page.mouse.move(fromX + dx, fromY);
        await page.waitForTimeout(40);
      }
      await page.mouse.up();
      await expect(toasts(page)).toHaveCount(1);
      await expect.poll(async () => (await toast.boundingBox())?.x).toBe(box.x);

      // 120 px: dismissed.
      await page.mouse.move(fromX, fromY);
      await page.mouse.down();
      await page.mouse.move(fromX + 60, fromY, { steps: 6 });
      await page.mouse.move(fromX + 120, fromY, { steps: 6 });
      await page.mouse.up();
      await expect(toasts(page)).toHaveCount(0);
    });

    test('a notification that is not dismissible does not leave on a swipe', async ({ page }) => {
      await page.getByTestId('show-fixed').click();
      const toast = toasts(page).first();
      await expect(toast).toBeVisible();
      const box = (await toast.boundingBox())!;
      const fromX = box.x + 24;
      const fromY = box.y + box.height / 2;
      await page.mouse.move(fromX, fromY);
      await page.mouse.down();
      await page.mouse.move(fromX + 120, fromY, { steps: 12 });
      await page.mouse.up();
      await expect(toasts(page)).toHaveCount(1);
      await expect.poll(async () => (await toast.boundingBox())?.x).toBe(box.x);
    });

    test('an exit animation runs to its end before the notification is removed', async ({
      page,
    }) => {
      await page.addStyleTag({
        content: `
          @keyframes volt-test-exit { to { opacity: 0; } }
          [data-exit] { animation: volt-test-exit 600ms linear forwards; }
        `,
      });
      await page.getByTestId('show-one').click();
      await expect(toasts(page)).toHaveCount(1);
      await page.getByTestId('dismiss-first').click();
      // Still there, fading, well into the animation...
      await page.waitForTimeout(300);
      await expect(page.locator('volt-toast')).toHaveCount(1);
      // ...and gone once it ended.
      await expect(page.locator('volt-toast')).toHaveCount(0, { timeout: 2000 });
      await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '1');
    });

    test('with reduced motion, a dismissed notification leaves at once', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.getByTestId('show-one').click();
      await expect(toasts(page)).toHaveCount(1);
      await page.getByTestId('dismiss-first').click();
      await expect(page.locator('volt-toast')).toHaveCount(0, { timeout: 1000 });
    });

    test('closing one from the keyboard moves focus to another notification', async ({
      page,
      browserName,
    }) => {
      await page.getByTestId('show-three').click();
      await expect(toasts(page)).toHaveCount(3);
      // Keyboard focus (`:focus-visible`): Tab from the first close button to the second. WebKit
      // does not Tab to buttons by default, so there the key that precedes `focus()` marks it.
      if (browserName === 'webkit') {
        await page.keyboard.press('Shift');
        await toasts(page).nth(1).getByRole('button').focus();
      } else {
        await toasts(page).nth(0).getByRole('button').focus();
        await page.keyboard.press('Tab');
        await expect(toasts(page).nth(1).getByRole('button')).toBeFocused();
      }
      await page.keyboard.press('Enter');
      await expect(toasts(page)).toHaveCount(2);
      const focusedInToast = await page.evaluate(
        () => !!document.activeElement?.closest('volt-toast')
      );
      expect(focusedInToast).toBe(true);
    });

    test('F6 moves focus to the notifications, F6 again brings it back', async ({ page }) => {
      await page.getByTestId('show-three').click();
      await expect(toasts(page)).toHaveCount(3);
      const origin = page.getByTestId('show-one');
      await origin.focus();
      await page.keyboard.press('F6');
      const inRegion = () =>
        page.evaluate(() => !!document.activeElement?.closest('[role="status"][tabindex="-1"]'));
      await expect.poll(inRegion).toBe(true);
      await page.keyboard.press('F6');
      await expect(origin).toBeFocused();
    });

    test('after F6, Escape brings focus back and dismisses nothing', async ({ page }) => {
      await page.getByTestId('show-three').click();
      await expect(toasts(page)).toHaveCount(3);
      const origin = page.getByTestId('show-one');
      await origin.focus();
      await page.keyboard.press('F6');
      await expect(origin).not.toBeFocused();
      await page.keyboard.press('Escape');
      await expect(origin).toBeFocused();
      await expect(toasts(page)).toHaveCount(3);
    });

    test('six live regions exist before any notification is shown', async ({ page }) => {
      await expect(page.locator('[role="status"][aria-live="polite"]:not(output)')).toHaveCount(6);
    });

    test('showing and dismissing fifty notifications leaves nothing behind', async ({ page }) => {
      for (let i = 0; i < 50; i++) {
        await page.getByTestId('show-one').click();
        await page.getByTestId('dismiss-first').click();
      }
      await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '50');
      await expect(page.locator('volt-toast')).toHaveCount(0);
      await expect(page.locator('[data-volt-toast]')).toHaveCount(0);
      await expect(page.locator('[role="status"][aria-live="polite"]:not(output)')).toHaveCount(6);
    });
  });
}
