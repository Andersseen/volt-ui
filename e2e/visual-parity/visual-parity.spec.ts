import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import {
  capture,
  compare,
  isKnown,
  pixelDifference,
  type Captured,
  type Difference,
  type Known,
  type PixelDifference,
} from './capture';

/**
 * Visual parity between the two headless engines, for every Volt family.
 *
 * The docs site renders each live demo from one template, compiled once against
 * `@voltui/components` and once against `@voltui/components/quartz` (see
 * `apps/web/src/app/demos/`), so the two renderings differ only by the engine. Each family is
 * loaded with one engine and then the other, in the same browser, and compared:
 *
 *   - the box of every contract element, to half a CSS pixel;
 *   - the computed styles that paint it (`STYLE_PROPERTIES`);
 *   - a screenshot, pixel by pixel.
 *
 * The comparison is always engine against engine inside one browser. Nothing here compares one
 * browser's rendering with another's, and there is no stored baseline image to drift.
 *
 * A family "passes" only when no difference is found, or every difference is listed in
 * `inventory.json` as `known` with its reason. A `known` entry that no longer matches a real
 * difference fails too, so the list cannot outlive what it describes.
 */

interface Step {
  readonly click?: string;
  readonly hover?: string;
  readonly focus?: string;
  readonly fill?: string;
  readonly value?: string;
  readonly press?: string;
  /** Resolve the selector in the whole page (portalled content) instead of the first demo. */
  readonly page?: boolean;
  /** A selector that must be visible once the steps have run: the state was really reached. */
  readonly expect?: string;
  /**
   * Park the pointer in the corner once the step is done. For a trigger its own modal overlay
   * covers: whether it still counts as hovered is decided by pointer events the overlay swallows,
   * differently per engine and, in WebKit, per run. The state compared is the open overlay.
   */
  readonly leave?: boolean;
}
interface Family {
  readonly page: string;
  readonly states?: Readonly<Record<string, readonly Step[]>>;
  readonly known?: readonly Known[];
  /** ng-primitives element key → the Quartz element key that plays the same part. */
  readonly same?: Readonly<Record<string, string>>;
  /** Selector for engine plumbing that is not compared (its descendants still are). */
  readonly ignore?: string;
}
const INVENTORY: { families: Record<string, Family>; excluded: Record<string, string> } =
  JSON.parse(readFileSync(new URL('./inventory.json', import.meta.url), 'utf8'));

interface Theme {
  readonly color: string;
  readonly style: string;
  readonly dark: boolean;
  readonly density: string;
}
/** Every palette, every style, both modes and all three densities, in five combinations. */
const THEMES: readonly Theme[] = [
  { color: 'volt', style: 'sharp', dark: false, density: 'comfortable' },
  { color: 'ember', style: 'brutal', dark: true, density: 'compact' },
  { color: 'glacier', style: 'retro', dark: false, density: 'spacious' },
  { color: 'dusk', style: 'ghost', dark: true, density: 'comfortable' },
  { color: 'sage', style: 'soft', dark: false, density: 'compact' },
];
/** Interactive states are compared in the default theme and in the one furthest from it. */
const STATE_THEMES = [THEMES[0], THEMES[1]];
const label = (theme: Theme) =>
  `${theme.color}/${theme.style}/${theme.dark ? 'dark' : 'light'}/${theme.density}`;

const BACKENDS = ['ng-primitives', 'quartz'] as const;
/**
 * Blocks a screenshot pair may differ by. The two engines place a popup with different arithmetic
 * (one rounds, one does not), so the same box can sit a fraction of a pixel apart: equal to the
 * half pixel the geometry check works at, yet one high-contrast edge lands on the other side of a
 * pixel boundary. That changes the few blocks along one short edge and nothing else; a ring, a
 * surface or a colour changes many more. The count is always written to the report.
 */
const EDGE_BLOCKS = 4;
const EVIDENCE = fileURLToPath(new URL('../../test-results/visual-parity', import.meta.url));

/**
 * The site's web font, Inter, from a pinned local copy (`@fontsource-variable/inter`, OFL-1.1)
 * instead of Google Fonts, for both engines. Before Plan 20 the two captures depended on an external
 * service answering during the run; `b946a770` shared one response between the captures, which
 * removed the asymmetry but not the dependency. Now no font request leaves the machine: the Google
 * Fonts stylesheet is answered with this copy's `@font-face` rules under the family name the site
 * asks for, and every other font request is refused. `usedFonts` then proves what each capture got.
 * The production site still loads Google Fonts; `e2e/fonts.spec.ts` checks that separately.
 */
const FONT_DIR = fileURLToPath(
  new URL('../../node_modules/@fontsource-variable/inter/', import.meta.url)
);
const FIXTURE_ORIGIN = 'https://fonts.gstatic.com/volt-fixture/';
const FIXTURE_CSS = readFileSync(`${FONT_DIR}index.css`, 'utf8')
  .replace(/font-family: 'Inter Variable'/g, "font-family: 'Inter'")
  .replace(/url\(\.\/files\/([^)]+)\)/g, `url(${FIXTURE_ORIGIN}$1)`);

async function fixtureFonts(page: Page): Promise<void> {
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, async route => {
    const url = route.request().url();
    if (url.startsWith('https://fonts.googleapis.com/css')) {
      await route.fulfill({ contentType: 'text/css', body: FIXTURE_CSS });
    } else if (url.startsWith(FIXTURE_ORIGIN)) {
      const file = url.slice(FIXTURE_ORIGIN.length).replace(/[^\w.-]/g, '');
      await route.fulfill({
        contentType: 'font/woff2',
        headers: { 'access-control-allow-origin': '*' },
        body: readFileSync(`${FONT_DIR}files/${file}`),
      });
    } else {
      await route.abort();
    }
  });
}

/**
 * The faces a capture actually rendered with: the loaded Inter faces (weight range, style and the
 * start of their unicode range) and the family the body resolves to. Resource Timing does not list
 * responses served by `page.route`, so the files themselves are not recorded.
 */
interface UsedFonts {
  readonly inter: readonly string[];
  readonly bodyFamily: string;
}

const usedFonts = (page: Page): Promise<UsedFonts> =>
  page.evaluate(async () => {
    await document.fonts.ready;
    const inter = [...document.fonts]
      .filter(face => face.family.replace(/["']/g, '') === 'Inter' && face.status === 'loaded')
      .map(face => `${face.weight} ${face.style} ${face.unicodeRange.slice(0, 12)}`)
      .sort();
    return {
      inter: [...new Set(inter)],
      bodyFamily: getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, ''),
    };
  });

async function open(page: Page, family: Family, backend: string): Promise<string> {
  // A pointer left where the last state put it would hover the same spot of the next page without
  // ever entering it: no `pointerenter`, so one engine would be measured hovered and the other not.
  await page.mouse.move(0, 0);
  const url = `/docs/components/${family.page}?backend=${backend}`;
  const demo = page.locator('app-backend-demo').first();
  // Loading is not what is being compared. A page, or the lazy chunk of the selected engine, that a
  // busy server did not deliver (a stalled import leaves the default host mounted, by design) is
  // asked for once more, and only then is it a failure. No comparison is ever retried.
  const engine = new RegExp(`^(${backend}|shared)$`);
  const arrived = async (): Promise<boolean> => {
    await page.goto(url);
    try {
      await expect(demo).toHaveAttribute('data-demo-ready', '', { timeout: 15_000 });
      // The host that is mounted, not the one that was asked for.
      await expect(demo).toHaveAttribute('data-demo-engine', engine, { timeout: 15_000 });
      return true;
    } catch {
      return false;
    }
  };
  if (!(await arrived())) {
    await page.goto(url);
    await expect(demo).toHaveAttribute('data-demo-ready', '', { timeout: 20_000 });
    await expect(demo).toHaveAttribute('data-demo-engine', engine, { timeout: 20_000 });
  }
  // Catalogs, lazy chunks and the initial navigation have finished: nothing re-renders the demo
  // under the pointer after this.
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.addStyleTag({
    content:
      '*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }',
  });
  return (await demo.getAttribute('data-demo-engine'))!;
}

const applyTheme = async (page: Page, theme: Theme) => {
  await page.evaluate(({ color, style, dark, density }) => {
    const root = document.documentElement;
    root.setAttribute('data-color', color);
    root.setAttribute('data-style', style);
    root.setAttribute('data-density', density);
    root.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
  }, theme);
  await refreshHiddenStyles(page);
};

/**
 * WebKit keeps returning an earlier theme's computed styles for elements that are not rendered (an
 * inactive tab panel), however long one waits, although they are right as soon as the element is
 * shown. Nothing short of rendering them once drops that cache, so they are rendered and put back
 * before anything is read. Without this the verdict depends on what each engine's page happened to
 * have computed before, not on either engine.
 */
const refreshHiddenStyles = (page: Page) =>
  page.evaluate(() => {
    const hidden = [...document.querySelectorAll<HTMLElement>('app-backend-demo *')].filter(
      element => getComputedStyle(element).display === 'none'
    );
    const styles = hidden.map(element => element.getAttribute('style'));
    hidden.forEach(element => element.style.setProperty('display', 'block', 'important'));
    void document.body.offsetHeight;
    hidden.forEach((element, i) => {
      const style = styles[i];
      if (style === null) element.removeAttribute('style');
      else element.setAttribute('style', style);
    });
    void document.body.offsetHeight;
  });

async function perform(page: Page, steps: readonly Step[]): Promise<void> {
  const demo = page.locator('app-backend-demo').first();
  // Keyboard modality, so a focused element shows the ring a keyboard user sees.
  await page.keyboard.press('Shift');
  for (const step of steps) {
    const selector = step.click ?? step.hover ?? step.focus ?? step.fill;
    const target = selector ? (step.page ? page : demo).locator(selector).first() : null;
    if (step.click) await target!.click();
    else if (step.hover) await target!.hover();
    else if (step.focus) await target!.focus();
    else if (step.fill) await target!.fill(step.value ?? '');
    else if (step.press) await page.keyboard.press(step.press);
    if (step.expect) {
      await expect(
        page.locator(step.expect).first(),
        `state reached: ${step.expect}`
      ).toBeVisible();
    }
    if (step.leave) await page.mouse.move(0, 0);
    // One step is painted before the next is sent: a person's next key never lands in the same
    // frame as the previous one, and an engine may finish a step in a queued frame (Quartz
    // focuses a menu's first item that way).
    await page.evaluate(
      () =>
        new Promise<void>(resolve =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        )
    );
  }
}

/**
 * Nothing left to change the picture: the fonts the current theme asks for are loaded (a theme can
 * bring its own typeface, requested only once something is laid out in it), finite animations have
 * finished, and two frames have been painted since.
 */
const settle = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    await frame();
    // Loading one face can request another (a bold weight first used in the new layout).
    for (let pass = 0; pass < 3; pass++) {
      await document.fonts.ready;
      await frame();
      if (document.fonts.status === 'loaded') break;
    }
    await Promise.all(
      document
        .getAnimations()
        .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map(animation => animation.finished.catch(() => undefined))
    );
    await frame();
    await frame();
  });

/**
 * What differs by design is hidden, keeping its box: the engine label, the picker, the code beside
 * the demo and the API reference. A mask would not do: its size follows the text it covers.
 */
const BY_DESIGN =
  '[data-testid="demo-engine"], app-implementation-picker, app-code-panel pre, app-api-reference, app-availability-note, app-docs-toc, app-component-source, img';

async function shoot(page: Page): Promise<Buffer> {
  const style = await page.addStyleTag({
    content: `${BY_DESIGN} { visibility: hidden !important; }`,
  });
  const image = await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' });
  await style.evaluate(element => element.remove());
  return image;
}

interface Shot {
  readonly elements: Captured[];
  readonly image?: Buffer;
}

async function collect(page: Page, family: Family, backend: string) {
  const shots = new Map<string, Shot>();
  const engine = await open(page, family, backend);

  for (const theme of THEMES) {
    await applyTheme(page, theme);
    await settle(page);
    shots.set(`initial @ ${label(theme)}`, {
      elements: await capture(page, family.ignore),
      image: theme === THEMES[0] ? await shoot(page) : undefined,
    });
  }
  // Read after every theme has been laid out, so each weight a theme uses has been requested.
  const fonts = await usedFonts(page);

  await applyTheme(page, THEMES[0]);
  await page.setViewportSize({ width: 360, height: 800 });
  await settle(page);
  shots.set('initial @ 360px', { elements: await capture(page, family.ignore) });
  await page.setViewportSize({ width: 1280, height: 900 });

  for (const [state, steps] of Object.entries(family.states ?? {})) {
    for (const theme of STATE_THEMES) {
      await open(page, family, backend);
      await applyTheme(page, theme);
      await perform(page, steps);
      await settle(page);
      shots.set(`${state} @ ${label(theme)}`, {
        elements: await capture(page, family.ignore),
        image: theme === THEMES[0] ? await shoot(page) : undefined,
      });
    }
  }
  return { engine, shots, fonts };
}

test.describe('visual parity: ng-primitives against Quartz', () => {
  test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });

  for (const [name, family] of Object.entries(INVENTORY.families)) {
    test(`${name}`, async ({ page }, info) => {
      test.setTimeout(240_000);
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(String(error)));
      await fixtureFonts(page);

      // The first page a browser context paints rasterises its text before the web font is in
      // the glyph cache, and a screenshot of it differs from every later one by antialiasing
      // alone. One throwaway load and paint puts both engines on the same footing.
      await open(page, family, BACKENDS[0]);
      await page.screenshot();

      const [primary, quartz] = [
        await collect(page, family, BACKENDS[0]),
        await collect(page, family, BACKENDS[1]),
      ];

      const known = family.known ?? [];
      const unexpected: string[] = [];
      const matched = new Set<Known>();
      const report: Record<
        string,
        { differences: Difference[]; pixels?: PixelDifference; elements: number }
      > = {};
      let compared = 0;

      for (const [state, a] of primary.shots) {
        const b = quartz.shots.get(state)!;
        const differences = compare(a.elements, b.elements, family.same);
        // A state with a known difference is expected to look different too.
        let expected = false;
        compared += a.elements.length;
        for (const difference of differences) {
          const entry = known.find(k => isKnown(difference, [k], state));
          if (entry) {
            matched.add(entry);
            expected = true;
          } else unexpected.push(`${state}: ${difference.kind} ${difference.detail}`);
        }
        let pixels: PixelDifference | undefined;
        if (a.image && b.image) {
          pixels = await pixelDifference(page, a.image, b.image);
          if (pixels.blocks > EDGE_BLOCKS && !expected) {
            unexpected.push(
              `${state}: ${pixels.blocks} screenshot block(s) differ, inside ${pixels.box.join(',')}`
            );
            const file = `${EVIDENCE}/${name}.${info.project.name}.${state.replace(/[^a-z0-9]+/gi, '-')}`;
            mkdirSync(EVIDENCE, { recursive: true });
            writeFileSync(`${file}.ng-primitives.png`, a.image);
            writeFileSync(`${file}.quartz.png`, b.image);
            await info.attach(`${state} — ng-primitives.png`, {
              body: a.image,
              contentType: 'image/png',
            });
            await info.attach(`${state} — quartz.png`, { body: b.image, contentType: 'image/png' });
          }
        }
        report[state] = { differences, pixels, elements: a.elements.length };
      }

      const summary = {
        family: name,
        browser: info.project.name,
        browserVersion: page.context().browser()?.version() ?? 'unknown',
        engines: [primary.engine, quartz.engine],
        fonts: { [BACKENDS[0]]: primary.fonts, [BACKENDS[1]]: quartz.fonts },
        states: Object.keys(report).length,
        elementsCompared: compared,
        known: known.map(k => ({ ...k, observed: matched.has(k) })),
        unexpected,
        report,
      };
      mkdirSync(EVIDENCE, { recursive: true });
      writeFileSync(
        `${EVIDENCE}/${name}.${info.project.name}.json`,
        JSON.stringify(summary, null, 2)
      );
      await info.attach('parity.json', {
        body: JSON.stringify(summary, null, 2),
        contentType: 'application/json',
      });

      // Both captures rendered with the same, local, Inter: not a fallback face in one of them.
      for (const fonts of [primary.fonts, quartz.fonts]) {
        expect(fonts.bodyFamily, 'the page asks for Inter').toBe('Inter');
        expect(fonts.inter.length, 'Inter is loaded from the fixture').toBeGreaterThan(0);
      }
      expect(quartz.fonts, 'the two engines used the same font faces').toEqual(primary.fonts);
      expect(errors, 'runtime errors').toEqual([]);
      expect(unexpected, 'differences that are not recorded as known').toEqual([]);
      // A separate implementation must really have been compared with the other engine.
      if (quartz.engine !== 'shared') expect(primary.engine).not.toBe(quartz.engine);
      expect(
        known.filter(k => !matched.has(k)).map(k => `${k.kind} ${k.element ?? ''}: ${k.reason}`),
        'known differences that were not observed'
      ).toEqual([]);
    });
  }
});

/**
 * Negative control for the comparator (VOLT-AUD-007). A hosted Chromium run once reported the Card
 * demo's embedded buttons about 1 px apart between engines; whatever the cause, the comparator has
 * to keep reporting a change of that size. Here the same engine is captured twice, once with one
 * embedded button moved by 1 px: the untouched captures must match exactly, and the moved one must
 * come back as a `rect` difference that the family's known list does not excuse. No tolerance is
 * widened and nothing is masked to make the real comparison pass.
 */
test.describe('visual parity: the comparator still sees a 1 px alignment change', () => {
  test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });

  test('card: a button moved by one pixel is reported', async ({ page }) => {
    const family = INVENTORY.families['card'];
    await fixtureFonts(page);
    await open(page, family, BACKENDS[0]);
    await applyTheme(page, THEMES[0]);
    await settle(page);
    const before = await capture(page, family.ignore);
    const again = await capture(page, family.ignore);
    expect(compare(before, again), 'two captures of one rendering are identical').toEqual([]);

    const moved = await page.evaluate(() => {
      const button = document.querySelector('app-backend-demo button') as HTMLElement | null;
      if (!button) return false;
      button.style.position = 'relative';
      button.style.left = '1px';
      return true;
    });
    expect(moved, 'the card demo has a button to move').toBe(true);
    await settle(page);
    const after = await capture(page, family.ignore);
    const differences = compare(before, after);
    const rects = differences.filter(difference => difference.kind === 'rect');
    expect(rects.length, JSON.stringify(differences)).toBeGreaterThan(0);
    expect(rects.every(difference => !isKnown(difference, family.known ?? [], 'initial'))).toBe(
      true
    );
  });
});
