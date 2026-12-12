import { expect, test, type Page } from '@playwright/test';
import { TAB_SKIPS_BUTTONS } from './helpers';

/**
 * VOLT-AUD-001: a long bilingual form in a narrow Drawer, on both engines (fixture
 * `e2e/consumer/src/two-engine/drawer-form.ts`, built package).
 *
 * The audit measured controls 1–41 px past the viewport at 320 CSS px on Linux, where the fallback
 * sans-serif is wider than macOS's. Glyph metrics are the trigger, so the matrix widens them on
 * purpose (`letter-spacing: 0.08em` on the panel, about the gap between Helvetica and DejaVu Sans):
 * the assertions do not depend on which fonts the runner has.
 *
 * Three geometric facts, each measured after the enter animation has finished:
 *  - nothing interactive or labelling extends past the panel's padding box or the viewport;
 *  - the form's grid track is not wider than the form (`scrollWidth`), so nothing overflows into
 *    the padding where it would be clipped by the panel's scroll container;
 *  - the document does not scroll sideways.
 * A deliberately oversized child (`&oversized`) must make the same assertions fail.
 */
const ENGINES = ['ng-primitives', 'quartz'] as const;
const STYLES = ['sharp', 'soft', 'brutal', 'ghost', 'retro'] as const;
type Side = 'left' | 'right' | 'top' | 'bottom';

interface Options {
  side?: Side;
  width?: number;
  height?: number;
  style?: string;
  dark?: boolean;
  density?: string;
  wide?: boolean;
  oversized?: boolean;
  track?: 'auto';
  /** Open from the keyboard: WebKit does not focus a button on click, so focus could not return. */
  keyboard?: boolean;
}

async function openDrawer(page: Page, engine: string, options: Options = {}) {
  const { side = 'right', width = 320, height = 800, wide = true } = options;
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width, height });
  const query = new URLSearchParams({ side });
  if (options.oversized) query.set('oversized', '');
  if (options.track) query.set('track', options.track);
  await page.goto(`/two-engine.html#${engine}/drawer-form?${query}`);
  await expect(page.locator('#open-drawer')).toBeVisible();
  await page.evaluate(
    ({ style, density, dark, wide }) => {
      const root = document.documentElement;
      if (style) root.dataset['style'] = style;
      if (density) root.dataset['density'] = density;
      root.classList.toggle('dark', dark === true);
      if (wide) {
        const sheet = document.createElement('style');
        sheet.textContent = '[data-region=drawer] { letter-spacing: 0.08em; }';
        document.head.append(sheet);
      }
    },
    { ...options, wide }
  );
  if (options.keyboard) {
    await page.locator('#open-drawer').focus();
    await page.keyboard.press('Enter');
  } else {
    await page.locator('#open-drawer').click();
  }
  const drawer = page.locator('[data-region=drawer]');
  await expect(drawer).toBeVisible();
  // Measure the settled layout, not a frame of the slide-in.
  await drawer.evaluate(el =>
    Promise.allSettled(el.getAnimations({ subtree: true }).map(animation => animation.finished))
  );
  return { drawer, errors };
}

interface Geometry {
  outside: string[];
  formOverflow: number;
  panelOverflowX: number;
  documentOverflow: number;
  panelOverflowY: number;
  overflowY: string;
}

/** What lies outside the panel's padding box or the viewport, and the overflow of each box. */
const geometry = (page: Page): Promise<Geometry> =>
  page.evaluate(() => {
    const panel = document.querySelector('[data-region=drawer]') as HTMLElement;
    const form = panel.querySelector('[data-region=form]') as HTMLElement;
    const box = panel.getBoundingClientRect();
    const left = Math.max(0, box.left + panel.clientLeft);
    const right = Math.min(
      document.documentElement.clientWidth,
      box.left + panel.clientLeft + panel.clientWidth
    );
    const targets = panel.querySelectorAll(
      'button, input, textarea, label, [role=combobox], h2, volt-hint, volt-error'
    );
    const outside = [...targets]
      .map(el => ({ el, rect: el.getBoundingClientRect() }))
      .filter(({ rect }) => rect.width > 0 && (rect.right > right + 0.5 || rect.left < left - 0.5))
      .map(
        ({ el, rect }) =>
          `${(el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40)} → ${Math.round(rect.left)}–${Math.round(rect.right)}px (panel ${Math.round(left)}–${Math.round(right)})`
      );
    return {
      outside,
      formOverflow: form.scrollWidth - form.clientWidth,
      panelOverflowX: panel.scrollWidth - panel.clientWidth,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      panelOverflowY: panel.scrollHeight - panel.clientHeight,
      overflowY: getComputedStyle(panel).overflowY,
    };
  });

/** The focused element, whether it is inside the panel, and whether its ring is fully visible. */
const focusState = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const panel = document.querySelector('[data-region=drawer]') as HTMLElement;
    const rect = el.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const inner = {
      left: box.left + panel.clientLeft,
      right: box.left + panel.clientLeft + panel.clientWidth,
      top: box.top + panel.clientTop,
      bottom: box.top + panel.clientTop + panel.clientHeight,
    };
    // The ring is up to 3 px outside the control; the scroll container must not cut it.
    const ring = 3;
    const name =
      el.getAttribute('aria-label') ||
      ((el as HTMLInputElement).labels?.[0]?.textContent ?? '').trim() ||
      (el.textContent ?? '').trim();
    return {
      name,
      detail: `control ${[rect.left, rect.top, rect.right, rect.bottom].map(Math.round)}, panel ${[inner.left, inner.top, inner.right, inner.bottom].map(Math.round)}`,
      inside: panel.contains(el),
      visible:
        rect.left - ring >= inner.left - 0.5 &&
        rect.right + ring <= inner.right + 0.5 &&
        rect.top - ring >= inner.top - 0.5 &&
        rect.bottom + ring <= inner.bottom + 0.5,
    };
  });

function expectReflow(result: Geometry) {
  expect(result.outside).toEqual([]);
  expect(result.formOverflow).toBeLessThanOrEqual(0);
  expect(result.panelOverflowX).toBeLessThanOrEqual(0);
  expect(result.documentOverflow).toBe(0);
}

for (const engine of ENGINES) {
  test.describe(`drawer reflow (${engine})`, () => {
    for (const style of STYLES) {
      for (const dark of [false, true]) {
        test(`${style}${dark ? ' dark' : ''}: 320 px right drawer keeps every control inside`, async ({
          page,
        }) => {
          const { errors } = await openDrawer(page, engine, { style, dark });
          expectReflow(await geometry(page));
          expect(errors).toEqual([]);
        });
      }
    }

    for (const [side, width] of [
      ['left', 320],
      ['left', 360],
      ['right', 360],
      ['top', 320],
      ['bottom', 320],
    ] as const) {
      test(`${side} drawer at ${width} px keeps every control inside`, async ({ page }) => {
        await openDrawer(page, engine, { side, width });
        expectReflow(await geometry(page));
      });
    }

    for (const density of ['compact', 'comfortable', 'spacious']) {
      test(`density ${density} at 320 px`, async ({ page }) => {
        await openDrawer(page, engine, { density });
        expectReflow(await geometry(page));
      });
    }

    for (const side of ['right', 'bottom'] as const) {
      test(`${side}: a form taller than the panel scrolls inside it and its last action is reachable`, async ({
        page,
      }) => {
        const { drawer } = await openDrawer(page, engine, { side, height: 568 });
        const result = await geometry(page);
        expect(result.panelOverflowY).toBeGreaterThan(0);
        expect(['auto', 'scroll']).toContain(result.overflowY);
        const save = drawer.getByRole('button', {
          name: 'Guardar y continuar con la configuración',
        });
        await save.scrollIntoViewIfNeeded();
        await expect(save).toBeInViewport({ ratio: 1 });
        const [saveBox, panelBox] = await Promise.all([save.boundingBox(), drawer.boundingBox()]);
        expect(saveBox!.y + saveBox!.height).toBeLessThanOrEqual(
          panelBox!.y + panelBox!.height + 0.5
        );
      });
    }

    test('the keyboard reaches every control, focus stays visible, Escape restores focus', async ({
      page,
      browserName,
    }) => {
      const tab = browserName === TAB_SKIPS_BUTTONS ? 'Alt+Tab' : 'Tab';
      const { drawer } = await openDrawer(page, engine, { height: 568, keyboard: true });
      const expected = [
        'Закрити панель',
        'Dirección de correo electrónico',
        'Опис робочого простору',
        'Zona horaria predeterminada del espacio de trabajo',
        'País de facturación',
        'Cancelar',
        'Guardar y continuar con la configuración',
      ];
      // Walk forward from the close button. The combobox's toggle button is not a tab stop on
      // either engine (the input owns the popup).
      await drawer.getByRole('button', { name: 'Закрити панель' }).focus();
      const reached: string[] = [];
      for (let i = 0; i < expected.length; i++) {
        if (i > 0) await page.keyboard.press(tab);
        const state = await focusState(page);
        expect(state.inside, `focus left the drawer at step ${i}`).toBe(true);
        expect(state.visible, `${state.name}: focus ring clipped (${state.detail})`).toBe(true);
        reached.push(state.name);
      }
      expect(
        reached.map(name => expected.find(e => name.includes(e)) ?? name),
        JSON.stringify(reached)
      ).toEqual(expected);

      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(page.locator('#open-drawer')).toBeFocused();
    });

    test('Tab from the last control wraps to the first and scrolls it into view', async ({
      page,
      browserName,
    }) => {
      const tab = browserName === TAB_SKIPS_BUTTONS ? 'Alt+Tab' : 'Tab';
      const { drawer } = await openDrawer(page, engine, { height: 568, keyboard: true });
      await drawer
        .getByRole('button', { name: 'Guardar y continuar con la configuración' })
        .focus();
      await page.keyboard.press(tab);
      const state = await focusState(page);
      expect(state.inside).toBe(true);
      expect(state.name).toContain('Закрити панель');
      expect(state.visible, `focus ring clipped (${state.detail})`).toBe(true);
    });

    test('Shift+Tab from the first control wraps to the last', async ({ page, browserName }) => {
      // Plan 24: with Option held, as WebKit needs to reach buttons, ng-primitives 0.132 did not
      // wrap; focus stayed on the first control.
      const tab = browserName === TAB_SKIPS_BUTTONS ? 'Alt+Shift+Tab' : 'Shift+Tab';
      const { drawer } = await openDrawer(page, engine, { height: 568, keyboard: true });
      await drawer.getByRole('button', { name: 'Закрити панель' }).focus();
      await page.keyboard.press(tab);
      const state = await focusState(page);
      expect(state.inside).toBe(true);
      expect(state.name).toContain('Guardar y continuar');
      expect(state.visible, `focus ring clipped (${state.detail})`).toBe(true);
    });

    test('Tab onto a control that is only partly visible scrolls it fully into view', async ({
      page,
      browserName,
    }) => {
      // Plan 21: browsers do not scroll a partly visible control when focus reaches it, and the
      // Quartz drawer left the textarea clipped (CI's Linux fonts put it across the panel's edge).
      // The panel here ends 40 px into the textarea on every platform.
      const tab = browserName === TAB_SKIPS_BUTTONS ? 'Alt+Tab' : 'Tab';
      const { drawer } = await openDrawer(page, engine, { keyboard: true });
      const textarea = drawer.getByRole('textbox', { name: /Опис робочого простору/ });
      const top = await textarea.evaluate(el => el.getBoundingClientRect().top);
      await page.setViewportSize({ width: 320, height: Math.round(top + 40) });
      await drawer.getByRole('textbox', { name: /Dirección de correo/ }).focus();
      await page.keyboard.press(tab);
      const state = await focusState(page);
      expect(state.name).toContain('Опис робочого простору');
      expect(state.visible, `focus ring clipped (${state.detail})`).toBe(true);
    });

    test('select and combobox open inside the drawer, and the form submits', async ({ page }) => {
      const { drawer } = await openDrawer(page, engine, { height: 568 });
      await drawer.getByRole('textbox', { name: /Dirección de correo/ }).fill('ana@empresa.es');

      // Keyboard: open the select from its trigger and pick the second option.
      const zoneTrigger = drawer.getByRole('combobox', { name: /Zona horaria/ });
      // Park the pointer outside the panel: a list that opens under it would take hover as the
      // active option, racing the arrow keys.
      await page.mouse.move(1, 1);
      await zoneTrigger.focus();
      await page.keyboard.press('Enter');
      const zone = page.getByRole('option', { name: /Європа\/Київ/ });
      await expect(zone).toBeVisible();
      // Move the active option down until it reaches the Kyiv entry, then choose it.
      await expect(async () => {
        await page.keyboard.press('ArrowDown');
        await expect(zone).toHaveAttribute('data-active', { timeout: 200 });
      }).toPass({ timeout: 3000 });
      await page.keyboard.press('Enter');
      await expect(zone).toBeHidden();
      // The trigger shows the value (`displayWith` defaults to `String(value)`).
      await expect(zoneTrigger).toContainText('kyiv');
      await expect(drawer).toBeVisible();

      const country = drawer.getByRole('combobox', { name: 'País de facturación' });
      await country.fill('Reino');
      const option = page.getByRole('option', { name: /Reino Unido/ });
      await expect(option).toBeVisible();
      await expect(option).toBeInViewport();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(country).toHaveValue(/Reino Unido/);
      await expect(drawer).toBeVisible();

      await drawer
        .getByRole('button', { name: 'Guardar y continuar con la configuración' })
        .click();
      await expect(page.getByTestId('submitted')).toHaveText('ana@empresa.es');
    });

    test('the select list opens inside the viewport near the bottom of the panel', async ({
      page,
    }) => {
      // Plan 24: ng-primitives 0.132 measured the wrapper around the list, which has no height, so
      // `flip` saw room below a trigger 16 px from the bottom and the list opened off screen.
      const { drawer } = await openDrawer(page, engine, { height: 568 });
      const trigger = drawer.getByRole('combobox', { name: /Zona horaria/ });
      await trigger.evaluate(el => {
        const panel = el.closest('[data-region=drawer]') as HTMLElement;
        panel.scrollTop += el.getBoundingClientRect().bottom - panel.clientHeight + 16;
      });
      await trigger.click();
      const zone = page.getByRole('option', { name: /Європа\/Київ/ });
      await expect(zone).toBeVisible();
      await expect(zone).toBeInViewport({ ratio: 1 });
    });

    test('causal control: the audited plain grid track still overflows with wide glyphs', async ({
      page,
    }) => {
      // The audit's composition used `grid` with no column template; its implicit `auto` track
      // grows to the widest min-content contribution. Kept as evidence that the measurement still
      // detects the original cause, independently of the Drawer and Combobox fixes.
      await openDrawer(page, engine, { track: 'auto' });
      expect((await geometry(page)).formOverflow).toBeGreaterThan(0);
    });

    test('negative control: an oversized child is reported', async ({ page }) => {
      await openDrawer(page, engine, { oversized: true });
      const result = await geometry(page);
      expect(result.outside).toContainEqual(
        expect.stringContaining('Control deliberadamente desbordado')
      );
      expect(result.formOverflow).toBeGreaterThan(0);
    });
  });
}

// Safari does not focus a button that is clicked, so "return focus to what had it" is not enough:
// the trigger is where focus belongs after its drawer closes.
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test(`${engine}: a drawer opened with the pointer returns focus to its trigger`, async ({
    page,
  }) => {
    await page.goto(`/two-engine.html#${engine}/drawer-form`);
    const trigger = page.locator('#open-drawer');
    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}
