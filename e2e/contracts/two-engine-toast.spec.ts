import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';

/**
 * The toast stack on both engines, against the built package (`/two-engine.html`, fixture
 * `e2e/consumer/src/two-engine/toast.ts`): where each notification is, how many show, how they
 * leave (button, swipe, exit animation) and where focus goes when one leaves. The geometry tests
 * load the same page with each engine and compare the boxes; before Plan 19 the default stack had
 * no gap and ignored `maxToasts`, and the Quartz one had a wider gap and the newest on top. Plan 20:
 * the Quartz entry keeps the notifications past `maxToasts` hidden instead of evicting them, start /
 * end follow the page direction and a centred stack is no longer capped at half the viewport.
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

  test('right-to-left: start and end follow the page direction on both engines', async ({
    browser,
  }) => {
    const viewport = { width: 1280, height: 800 };
    const rtl = async (page: Page) => {
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
    };
    for (const placement of ['top-start', 'bottom-end', 'top-center'] as const) {
      const [primitives, quartz] = await Promise.all(
        ENGINES.map(engine => measure(browser, engine, placement, viewport, rtl))
      );
      expect(quartz).toEqual(primitives);
      expectInside(primitives, viewport);
      const box = primitives[0];
      // The configured 24 px offsets, measured from the logical edge (Plan 19 found them physical).
      if (placement.endsWith('start')) expect(viewport.width - (box.x + box.width)).toBe(24);
      if (placement.endsWith('end')) expect(box.x).toBe(24);
      if (placement.endsWith('center')) {
        expect(Math.abs(box.x - (viewport.width - (box.x + box.width)))).toBeLessThanOrEqual(1);
      }
    }
  });

  test('a centred stack at 360 px uses the width between the offsets, not half the viewport', async ({
    browser,
  }) => {
    const viewport = { width: 360, height: 740 };
    for (const placement of ['top-center', 'bottom-center'] as const) {
      const [primitives, quartz] = await Promise.all(
        ENGINES.map(engine => measure(browser, engine, placement, viewport))
      );
      expect(quartz).toEqual(primitives);
      expectInside(primitives, viewport);
      for (const box of primitives) {
        // 360 − 24 − 24: Plan 19 measured 180 (a `left: 50%` box is at most 50vw wide).
        expect(box.width).toBe(312);
        expect(box.x).toBe(24);
      }
    }
  });
});

test.describe('toast queue past maxToasts: the same on both engines', () => {
  async function titles(page: Page): Promise<string[]> {
    const boxes = await stack(page, await toasts(page).count());
    return boxes.map(box => box.title);
  }

  for (const engine of ENGINES) {
    test(`${engine}: hidden notifications wait and show again as newer ones leave`, async ({
      page,
    }) => {
      await open(page, engine);
      await page.getByTestId('show-three').click();
      await page.getByTestId('show-three').click();
      await expect(toasts(page)).toHaveCount(3);
      expect(await titles(page)).toEqual(['Toast 4', 'Toast 5', 'Toast 6']);
      // Six in the page: three shown, three waiting, none evicted.
      await expect(page.locator('volt-toast')).toHaveCount(6);
      await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '0');

      // A visible one leaves: the newest waiting one takes its place.
      await page.getByTestId('dismiss-newest').click();
      await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '1');
      await expect(toasts(page).locator('volt-toast-title')).toHaveText([
        'Toast 3',
        'Toast 4',
        'Toast 5',
      ]);

      // A waiting one is dismissed: it never shows.
      await page.getByTestId('dismiss-first').click();
      await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '2');
      await expect(page.locator('volt-toast')).toHaveCount(4);
      for (let i = 0; i < 3; i++) await page.getByTestId('dismiss-newest').click();
      await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '5');
      await expect(toasts(page).locator('volt-toast-title')).toHaveText(['Toast 2']);

      await page.getByTestId('dismiss-all').click();
      await expect(page.locator('volt-toast')).toHaveCount(0);
      await expect(page.locator('[role="status"][aria-live="polite"]:not(output)')).toHaveCount(6);
    });
  }

  test('both engines promote into the same boxes', async ({ browser }) => {
    const promoted = await Promise.all(
      ENGINES.map(async engine => {
        const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
        try {
          await open(page, engine);
          await page.getByTestId('show-three').click();
          await page.getByTestId('show-three').click();
          await page.getByTestId('dismiss-newest').click();
          await expect(page.getByTestId('toast-state')).toHaveAttribute('data-resolved', '1');
          return await stack(page, 3);
        } finally {
          await page.close();
        }
      })
    );
    expect(promoted[1]).toEqual(promoted[0]);
    expect(promoted[0].map(box => box.title)).toEqual(['Toast 3', 'Toast 4', 'Toast 5']);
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
