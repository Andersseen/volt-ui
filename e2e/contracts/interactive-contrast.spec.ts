import { expect, test, type Locator, type Page } from '@playwright/test';
import { boundaryContrast, installContrast, textContrast, type Measured } from '../utils/contrast';

/**
 * Contrast in the states a person actually puts a control in — hovered, pressed, selected, checked —
 * read from the rendered gallery (`e2e/consumer/themes.html`, the built package) in every palette and
 * mode. `pnpm check:contrast` proves the token pairs; this proves what is painted, translucent layers
 * composited.
 *
 * Thresholds: text 4.5:1 (3:1 when large), a control's boundary 3:1 against what surrounds it.
 * Disabled controls are exempt (SC 1.4.3) and are only recorded. A colour that cannot be resolved
 * (gradient, blend mode) never passes silently: it fails the test unless it is listed in
 * `NEEDS_REVIEW` with the reason a person has to look at it.
 *
 * Two styles are walked: Sharp (the default) and Brutal (its own borders and press offsets); the other
 * styles only change knobs `pnpm check:contrast` already covers per style.
 */
const COLORS = ['volt', 'ember', 'sage', 'dusk', 'glacier'] as const;
const STYLES = ['sharp', 'brutal'] as const;
const MODES = ['light', 'dark'] as const;

/** Parts a person needs to look at, because the browser cannot give one opaque colour for them. */
const NEEDS_REVIEW: Readonly<Record<string, string>> = {};

const part = (page: Page, name: string): Locator => page.locator(`[data-part="${name}"]`).first();

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/themes.html');
  await expect(page.locator('volt-card').first()).toBeVisible();
  // Settled states only: a sample taken mid-transition is not what a person reads.
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  await installContrast(page);
  return errors;
}

async function theme(page: Page, color: string, style: string, mode: string) {
  await page.mouse.move(0, 0);
  await page.evaluate(
    ([c, s, m]) => {
      const root = document.documentElement;
      root.dataset.color = c;
      root.dataset.style = s;
      root.classList.toggle('dark', m === 'dark');
      root.style.colorScheme = m;
    },
    [color, style, mode]
  );
}

interface Probe {
  readonly name: string;
  /** The element that paints the text or the boundary. */
  readonly target: (page: Page) => Locator;
  readonly kind: 'text' | 'boundary';
  /** Puts the control in the state, and returns a function that takes it out again. */
  readonly state?: 'hover' | 'press';
}

const button = (name: string) => (page: Page) => part(page, name).locator('button');

/** What every combination is measured on. */
const PROBES: readonly Probe[] = [
  ...(['button-solid', 'button-destructive', 'button-outline', 'button-ghost'] as const).flatMap(
    name =>
      (['rest', 'hover', 'press'] as const).map((state): Probe => ({
        name: `${name} ${state}`,
        target: button(name),
        kind: 'text',
        state: state === 'rest' ? undefined : state,
      }))
  ),
  { name: 'button-disabled rest', target: button('button-disabled'), kind: 'text' },
  { name: 'toggle-on text', target: p => part(p, 'toggle-on').locator('button'), kind: 'text' },
  { name: 'toggle-off text', target: p => part(p, 'toggle-off').locator('button'), kind: 'text' },
  {
    name: 'toggle-off hover',
    target: p => part(p, 'toggle-off').locator('button'),
    kind: 'text',
    state: 'hover',
  },
  {
    name: 'toggle-group selected',
    target: p => part(p, 'toggle-group-on'),
    kind: 'text',
  },
  {
    name: 'tabs selected',
    target: p => part(p, 'tabs-list').getByRole('tab', { name: 'Selected' }),
    kind: 'text',
  },
  {
    name: 'tabs unselected',
    target: p => part(p, 'tabs-list').getByRole('tab', { name: 'Other' }),
    kind: 'text',
  },
  {
    name: 'tabs unselected hover',
    target: p => part(p, 'tabs-list').getByRole('tab', { name: 'Other' }),
    kind: 'text',
    state: 'hover',
  },
  ...(['badge'] as const).map((name): Probe => ({
    name,
    target: p => part(p, name),
    kind: 'text',
  })),
  { name: 'alert text', target: p => part(p, 'alert').locator('p, div').last(), kind: 'text' },
  { name: 'input boundary', target: p => part(p, 'input').locator('input'), kind: 'boundary' },
  {
    name: 'input-invalid boundary',
    target: p => part(p, 'input-invalid').locator('input'),
    kind: 'boundary',
  },
  {
    name: 'textarea boundary',
    target: p => part(p, 'textarea').locator('textarea'),
    kind: 'boundary',
  },
  {
    name: 'select boundary',
    target: p => part(p, 'select').locator('[role="combobox"], button').first(),
    kind: 'boundary',
  },
  {
    name: 'checkbox-off boundary',
    target: p => part(p, 'checkbox-off').locator('[role="checkbox"]'),
    kind: 'boundary',
  },
  {
    name: 'radio boundary',
    target: p => part(p, 'radio').locator('[role="radio"]').last(),
    kind: 'boundary',
  },
];

async function measureProbe(page: Page, probe: Probe): Promise<Measured> {
  const target = probe.target(page).first();
  if (probe.state) {
    await target.hover();
    if (probe.state === 'press') await page.mouse.down();
  }
  try {
    return probe.kind === 'text' ? await textContrast(target) : await boundaryContrast(target);
  } finally {
    if (probe.state === 'press') await page.mouse.up();
    await page.mouse.move(0, 0);
  }
}

test.describe('interactive-state contrast', () => {
  for (const style of STYLES) {
    test(`${style}: hovered, pressed and selected states stay legible`, async ({ page }) => {
      test.setTimeout(180_000);
      const errors = await open(page);
      const failures: string[] = [];
      const unresolved: string[] = [];
      const exempt: string[] = [];

      for (const color of COLORS) {
        for (const mode of MODES) {
          await theme(page, color, style, mode);
          for (const probe of PROBES) {
            const combo = `${color}/${style}/${mode} ${probe.name}`;
            const result = await measureProbe(page, probe);
            if (result.unresolved) {
              if (result.unresolved === 'no border') continue;
              if (!NEEDS_REVIEW[probe.name]) unresolved.push(`${combo}: ${result.unresolved}`);
              continue;
            }
            if (result.inactive) {
              exempt.push(`${combo} ${result.ratio}:1`);
              continue;
            }
            if (result.ratio! < result.min) {
              failures.push(
                `${combo}: ${result.ratio}:1 < ${result.min}:1 (${result.fg} on ${result.bg})`
              );
            }
          }
        }
      }

      test.info().annotations.push({ type: 'exempt (disabled)', description: exempt.join('; ') });
      expect(unresolved, 'colours that could not be resolved').toEqual([]);
      expect(failures).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('hover still repaints the solid fill, away from its text colour', async ({ page }) => {
    await open(page);
    for (const mode of MODES) {
      await theme(page, 'volt', 'sharp', mode);
      for (const name of ['button-solid', 'button-destructive']) {
        const rest = await measureProbe(page, { name, target: button(name), kind: 'text' });
        const hover = await measureProbe(page, {
          name,
          target: button(name),
          kind: 'text',
          state: 'hover',
        });
        // A visible hover (the fill changes) that only ever widens the gap to the text.
        expect(hover.bg, `${name} ${mode}`).not.toBe(rest.bg);
        expect(hover.ratio!, `${name} ${mode}`).toBeGreaterThan(rest.ratio!);
      }
    }
  });

  /**
   * Negative controls: the measurement must see the defects it exists for. Each one rebuilds a
   * known failure on the real page and expects the probe to report it.
   */
  test('negative control: an opacity hover on the solid button fails', async ({ page }) => {
    await open(page);
    await theme(page, 'volt', 'sharp', 'light');
    // The audited defect, as it shipped in 1.5.0: `data-[hover]:bg-primary/90`.
    await page.addStyleTag({
      content: `[data-part="button-solid"] button[data-hover] {
        background-color: color-mix(in oklab, var(--primary) 90%, transparent) !important; }`,
    });
    const result = await measureProbe(page, {
      name: 'regressed hover',
      target: button('button-solid'),
      kind: 'text',
      state: 'hover',
    });
    expect(result.unresolved).toBeUndefined();
    expect(result.ratio!).toBeLessThan(4.5);
    expect(result.ratio!).toBeGreaterThan(4.2);
  });

  test('negative control: a faint field border fails', async ({ page }) => {
    await open(page);
    await theme(page, 'volt', 'sharp', 'light');
    // The paste box of the audit: a `--border` outline on a near-white card, 1.27:1.
    await page.addStyleTag({
      content: `[data-part="textarea"] textarea { border-color: var(--border) !important; }`,
    });
    const result = await measureProbe(page, {
      name: 'faint border',
      target: p => part(p, 'textarea').locator('textarea'),
      kind: 'boundary',
    });
    expect(result.ratio!).toBeLessThan(3);
  });

  test('negative control: a gradient behind text is unresolved, not a pass', async ({ page }) => {
    await open(page);
    await page.addStyleTag({
      content: `[data-part="badge"] { background-image: linear-gradient(red, blue) !important; }`,
    });
    const result = await textContrast(part(page, 'badge'));
    expect(result.ratio).toBeNull();
    expect(result.unresolved).toContain('background-image');
  });
});
