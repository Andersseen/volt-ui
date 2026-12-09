import { expect, test, type Page } from '@playwright/test';

/**
 * `volt-tooltip-arrow` on both engines: the square sits centred on the edge of the surface that
 * faces the trigger, inside the trigger's span along that edge, after every placement, a flip and
 * a shift; it is visible (the surface does not clip it) and painted in the surface colour. Run
 * against the built package (`/two-engine.html`, fixture `e2e/consumer/src/two-engine/arrow.ts`).
 */
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`tooltip arrow (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      (page as Page & { __errors?: string[] }).__errors = errors;
      await page.setViewportSize({ width: 900, height: 700 });
      await page.goto(`/two-engine.html#${engine}/arrow`);
      await expect(page.getByTestId('arrow-top')).toBeVisible();
    });

    test.afterEach(async ({ page }) => {
      expect((page as Page & { __errors?: string[] }).__errors ?? []).toEqual([]);
    });

    interface Geometry {
      tip: DOMRect;
      arrow: DOMRect;
      trigger: DOMRect;
      arrowColor: string;
      tipColor: string;
      clipped: boolean;
    }

    async function show(page: Page, id: string): Promise<Geometry> {
      const trigger = page.getByTestId(`arrow-${id}`);
      await trigger.hover();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      // Positioned (not at the origin it is created at) and stable over two frames.
      await expect
        .poll(() => tooltip.evaluate(el => Math.round(el.getBoundingClientRect().x)))
        .toBeGreaterThan(0);
      return trigger.evaluate(el => {
        const tip = document.querySelector('[role=tooltip]') as HTMLElement;
        const arrow = tip.querySelector('volt-tooltip-arrow span') as HTMLElement;
        const style = getComputedStyle(tip);
        return {
          tip: tip.getBoundingClientRect().toJSON(),
          arrow: arrow.getBoundingClientRect().toJSON(),
          trigger: el.getBoundingClientRect().toJSON(),
          arrowColor: getComputedStyle(arrow).backgroundColor,
          tipColor: style.backgroundColor,
          clipped: style.overflow !== 'visible',
        };
      });
    }

    async function hide(page: Page): Promise<void> {
      await page.mouse.move(1, 699);
      await expect(page.getByRole('tooltip')).toHaveCount(0);
    }

    const centre = (r: DOMRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

    /** Which edge of the surface the arrow's centre is on, to a pixel. */
    function edgeOf(g: Geometry): 'top' | 'bottom' | 'left' | 'right' | 'none' {
      const c = centre(g.arrow);
      if (Math.abs(c.y - g.tip.y) <= 1) return 'top';
      if (Math.abs(c.y - (g.tip.y + g.tip.height)) <= 1) return 'bottom';
      if (Math.abs(c.x - g.tip.x) <= 1) return 'left';
      if (Math.abs(c.x - (g.tip.x + g.tip.width)) <= 1) return 'right';
      return 'none';
    }

    function expectPointsAtTrigger(g: Geometry): void {
      const c = centre(g.arrow);
      const edge = edgeOf(g);
      if (edge === 'top' || edge === 'bottom') {
        expect(c.x).toBeGreaterThanOrEqual(g.trigger.x);
        expect(c.x).toBeLessThanOrEqual(g.trigger.x + g.trigger.width);
      } else {
        expect(c.y).toBeGreaterThanOrEqual(g.trigger.y);
        expect(c.y).toBeLessThanOrEqual(g.trigger.y + g.trigger.height);
      }
    }

    const facing = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;

    for (const placement of [
      'top',
      'bottom',
      'left',
      'right',
      'top-start',
      'bottom-end',
    ] as const) {
      test(`${placement}: on the edge facing the trigger, pointing at it, not clipped`, async ({
        page,
      }) => {
        const g = await show(page, placement);
        const side = placement.split('-')[0] as keyof typeof facing;
        expect(edgeOf(g)).toBe(facing[side]);
        expectPointsAtTrigger(g);
        expect(g.arrow.width).toBeGreaterThan(8);
        expect(g.clipped).toBe(false);
        expect(g.arrowColor).toBe(g.tipColor);
        await hide(page);
      });
    }

    test('a tooltip with no room above flips below, and the arrow moves to its top edge', async ({
      page,
    }) => {
      const g = await show(page, 'flip');
      expect(g.tip.y).toBeGreaterThan(g.trigger.y);
      expect(edgeOf(g)).toBe('top');
      expectPointsAtTrigger(g);
    });

    test('a tooltip shifted by the viewport edge keeps its arrow over the trigger', async ({
      page,
    }) => {
      const g = await show(page, 'shift');
      // Sub-pixel layout: Firefox reports 900.0000152587891 for a box ending exactly at the edge.
      expect(g.tip.x + g.tip.width).toBeLessThanOrEqual(900.5);
      expect(edgeOf(g)).toBe('bottom');
      expectPointsAtTrigger(g);
    });

    test('after a resize moves the trigger, the arrow follows on the next showing', async ({
      page,
    }) => {
      const before = await show(page, 'flip');
      await hide(page);
      await page.setViewportSize({ width: 640, height: 700 });
      const after = await show(page, 'flip');
      expect(after.trigger.x).not.toBe(before.trigger.x);
      expect(edgeOf(after)).toBe('top');
      expectPointsAtTrigger(after);
    });

    test('a hidden arrow is not drawn, and a tooltip without one still clips its content', async ({
      page,
    }) => {
      await page.getByTestId('arrow-hidden').hover();
      await expect(page.getByRole('tooltip')).toBeVisible();
      await expect(
        page.getByRole('tooltip').locator('volt-tooltip-arrow span:visible')
      ).toHaveCount(0);
      await hide(page);
      await page.getByTestId('arrow-plain').hover();
      await expect(page.getByRole('tooltip')).toBeVisible();
      await expect(page.getByRole('tooltip')).toHaveCSS('overflow', 'hidden');
    });

    test('the tooltip still describes its trigger, and goes away with it', async ({ page }) => {
      const trigger = page.getByTestId('arrow-transient');
      await trigger.focus();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      const id = await tooltip.getAttribute('id');
      await expect(trigger).toHaveAttribute('aria-describedby', new RegExp(`\\b${id}\\b`));
      await page.getByTestId('arrow-toggle').click();
      await expect(trigger).toHaveCount(0);
      await expect(tooltip).toHaveCount(0);
    });
  });
}
