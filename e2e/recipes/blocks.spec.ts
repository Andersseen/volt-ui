import { BLOCKS } from '../../apps/recipes/src/app/lib/blocks-metadata';
import { expect, test } from '../fixtures';

test.describe('Blocks gallery', () => {
  test('walks from the header into a block and out to the component it uses', async ({ page }) => {
    await page.goto('/');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');

    await page
      .locator('header')
      .getByRole('navigation')
      .first()
      .getByRole('link', { name: 'Blocks' })
      .click();
    await expect(page).toHaveURL(/\/blocks$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Blocks' })).toBeVisible();

    await page
      .getByRole('link', { name: /^Pricing Tiers/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/blocks\/pricing$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Pricing Tiers' })).toBeVisible();

    // The atom chips are the way back to the component a block is made of — on the docs origin.
    await expect(page.getByRole('link', { name: 'VoltSwitch' })).toHaveAttribute(
      'href',
      'https://voltui.dev/docs/components/switch'
    );
  });

  test('drives the pricing switch and swaps every price', async ({ page }) => {
    await page.goto('/blocks/pricing');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');

    const billing = page.getByRole('switch', { name: 'Bill annually' });
    await expect(billing).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByText('$19', { exact: true })).toBeVisible();

    // Via the label, which only works because the id is bound onto the inner button.
    await page.getByText('Monthly', { exact: true }).click();

    await expect(billing).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByText('$24', { exact: true })).toBeVisible();
    await expect(page.getByText('$19', { exact: true })).toBeHidden();
  });

  test('keeps every thumbnail out of the tab order', async ({ page }) => {
    await page.goto('/blocks');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');

    const focusableInsideThumbnails = await page.evaluate(
      () =>
        [...document.querySelectorAll('app-entry-preview')]
          .flatMap(thumb => [...thumb.querySelectorAll('button, a[href], input')])
          .filter(el => {
            (el as HTMLElement).focus();
            return document.activeElement === el;
          }).length
    );

    expect(focusableInsideThumbnails).toBe(0);
  });
});

test.describe('Blocks with reduced motion', () => {
  // page.emulateMedia rather than test.use({ reducedMotion }): the fixture option does not
  // reach the page in this setup, and a preference test that silently tests the default is
  // worse than no test at all.
  test('holds the marquee still and drops the magnetic pull', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/blocks/testimonials');

    // Server-rendered HTML shows before hydration; interact only once the page is live.

    await page.waitForLoadState('networkidle');
    // goto resolves on load; the rows only exist once Angular has rendered them.
    await page.locator('.marquee-row').first().waitFor();

    const marquee = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.marquee-row')];
      return {
        rows: rows.length,
        running: rows.filter(row => row.getAnimations().length > 0).length,
        // Nothing scrolls itself now, so the row becomes an ordinary scroller instead.
        overflowX: getComputedStyle(document.querySelector('.marquee-viewport')!).overflowX,
      };
    });

    expect(marquee.rows).toBe(2);
    expect(marquee.running).toBe(0);
    expect(marquee.overflowX).toBe('auto');

    await page.goto('/blocks/cta');

    // Server-rendered HTML shows before hydration; interact only once the page is live.

    await page.waitForLoadState('networkidle');
    await page.locator('.magnet').hover();

    const pulled = await page.evaluate(
      () => document.querySelector<HTMLElement>('.magnet')!.style.translate
    );
    expect(pulled).toBe('');
  });
});

test.describe('Header sections', () => {
  test('crosses between blocks and layouts from the header', async ({ page }) => {
    await page.goto('/blocks/hero');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');

    const nav = page.locator('header').getByRole('navigation').first();
    await expect(nav.getByRole('link', { name: 'Blocks' })).toHaveAttribute('aria-current', 'page');

    await nav.getByRole('link', { name: 'Layouts' }).click();

    await expect(page).toHaveURL(/\/layouts$/);
    await expect(nav.getByRole('link', { name: 'Layouts' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('keeps the section lit on a deep link', async ({ page }) => {
    // A deep link has to arrive with the entry already active, which rules out anything that
    // only updates on click.
    for (const [url, name] of [
      ['/blocks/cta', 'Blocks'],
      ['/layouts/kanban', 'Layouts'],
    ]) {
      await page.goto(url);
      // Server-rendered HTML shows before hydration; interact only once the page is live.
      await page.waitForLoadState('networkidle');
      const entry = page
        .locator('header')
        .getByRole('navigation')
        .first()
        .getByRole('link', { name });
      await expect(entry).toHaveAttribute('aria-current', 'page');
      await expect(entry).toHaveClass(/bg-accent/);
    }
  });
});

test.describe('Blocks gallery cards', () => {
  test('never nests one anchor inside another, which would break hydration', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', message => {
      if (message.type() === 'error') {
        errors.push(message.text());
      }
    });

    await page.goto('/blocks');

    // Server-rendered HTML shows before hydration; interact only once the page is live.

    await page.waitForLoadState('networkidle');
    await page.locator('app-entry-preview').first().waitFor();

    // The thumbnails render whole blocks, and some blocks contain their own links. An
    // <a> inside an <a> is invalid, and the parser rewrites it — which desynchronises the
    // DOM from the server's markup and leaves duplicated sections behind.
    expect(await page.locator('a a').count()).toBe(0);
    expect(errors.filter(text => text.includes('NG0500'))).toEqual([]);

    const headings = await page
      .locator('app-catalog-browser > div > section > div > h2')
      .allInnerTexts();
    expect(new Set(headings).size).toBe(headings.length);
  });

  for (const width of [390, 1440]) {
    test(`scales every thumbnail to the full width of its card at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const thumbnails = page.locator('app-catalog-card app-entry-preview');
      await expect(thumbnails.first()).toBeVisible();
      for (const thumbnail of await thumbnails.all()) {
        // A preview is only mounted near the screen.
        await thumbnail.scrollIntoViewIfNeeded();
        const [frame, stage] = await Promise.all([
          thumbnail.boundingBox(),
          thumbnail.locator('> .stage').boundingBox(),
        ]);
        // The block is laid out at a desktop width and scaled to the frame: no strip of empty card
        // beside it, and no card stretched to the stage's width (which left the scale at 1 on
        // phones). A short block is centred, with a 4% margin on each side.
        const inset = (await thumbnail.getAttribute('data-fit')) === 'center' ? 0.08 : 0;
        expect(frame!.width).toBeLessThanOrEqual(width);
        expect(Math.abs(stage!.width - frame!.width * (1 - inset))).toBeLessThan(2);
      }
    });
  }

  for (const route of ['/blocks', '/layouts', '/patterns']) {
    test(`shows every entry of ${route} filling its frame`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      await page.waitForLoadState('networkidle');

      const cards = page.locator('app-catalog-card');
      expect(await cards.count()).toBeGreaterThan(0);
      for (const card of await cards.all()) {
        await card.scrollIntoViewIfNeeded();
        const preview = card.locator('app-entry-preview');
        // Its own stage: some blocks have an element of that class too.
        const stage = preview.locator('> .stage');
        await expect(stage).not.toBeEmpty();
        const name = await card.locator('a.stretched').innerText();
        // A preview framed as tall must reach the other edge: otherwise its card has an empty strip.
        // One framed as short must fit whole. Its metadata says which, so a block that changes
        // height fails here.
        await expect
          .poll(
            async () => {
              const [frame, box] = await Promise.all([preview.boundingBox(), stage.boundingBox()]);
              const fits = box!.height <= frame!.height + 1;
              return (await preview.getAttribute('data-fit')) === 'center'
                ? fits
                : box!.height >= frame!.height - 1;
            },
            { message: name }
          )
          .toBe(true);
      }
    });
  }

  test('mounts only the previews near the screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/blocks');
    await page.waitForLoadState('networkidle');

    // All 47 blocks at once were 4,250 elements, with every animation running.
    expect(await page.locator('body *').count()).toBeLessThan(2125);
    const previews = page.locator('app-catalog-card app-entry-preview');
    await expect(previews.last().locator('> .stage')).toHaveCount(0);

    // The frame keeps its size while empty, so nothing moves when the block arrives.
    const before = await previews.last().boundingBox();
    await previews.last().scrollIntoViewIfNeeded();
    await expect(previews.last().locator('> .stage')).not.toBeEmpty();
    const after = await previews.last().boundingBox();
    expect(after!.height).toBeCloseTo(before!.height, 0);
  });

  test('keeps the whole card clickable from the thumbnail', async ({ page }) => {
    await page.goto('/blocks');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');

    const thumbnail = page.locator('app-entry-preview').first();
    await thumbnail.waitFor();
    await thumbnail.click({ position: { x: 40, y: 40 }, force: true });

    await expect(page).toHaveURL(new RegExp(`${BLOCKS[0].path}$`));
  });
});

test.describe('Blocks respond to their container', () => {
  // The gallery renders blocks inside a documentation column that is far narrower than
  // the window. Viewport breakpoints cannot see that, so a block laid out with them
  // stays in its desktop shape and overflows; these are container queries instead, and
  // this is the test that says so — the viewport never moves.
  test('lays a block out by the space it gets, not by the window width', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/blocks/hero-split');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');

    const section = page.locator('app-hero-split section');
    await section.waitFor();

    expect(await section.evaluate(el => getComputedStyle(el).containerType)).toBe('inline-size');

    const columnsAt = (width: number) =>
      section.evaluate((el, target) => {
        const frame = el.closest('.overflow-hidden') as HTMLElement;
        const previous = frame.style.width;
        frame.style.width = `${target}px`;
        const grid = el.querySelector('.grid')!;
        const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        frame.style.width = previous;
        return columns;
      }, width);

    expect(await columnsAt(600)).toBe(1);
    expect(await columnsAt(1100)).toBe(2);
  });

  test('drops the login block brand panel when the section is too narrow for it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/blocks/login');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');

    const section = page.locator('app-auth-login section');
    await section.waitFor();

    const brandVisibleAt = (width: number) =>
      section.evaluate((el, target) => {
        const frame = el.closest('.overflow-clip') as HTMLElement;
        const previous = frame.style.width;
        frame.style.width = `${target}px`;
        const visible = (el.querySelector('.brand') as HTMLElement).offsetParent !== null;
        frame.style.width = previous;
        return visible;
      }, width);

    expect(await brandVisibleAt(700)).toBe(false);
    expect(await brandVisibleAt(1200)).toBe(true);
  });
});

test.describe('Catalog browser', () => {
  test('narrows the listing from a category chip and keeps it in the URL', async ({ page }) => {
    await page.goto('/blocks');
    await page.waitForLoadState('networkidle');

    await page.getByRole('radio', { name: /^Backgrounds/ }).click();

    await expect(page).toHaveURL(/\/blocks\?category=backgrounds$/);
    await expect(page.locator('app-catalog-browser p[aria-live]').first()).toHaveText(
      /Showing 4 of \d+/
    );
    await expect(
      page.locator('app-catalog-sidebar').getByRole('link', { name: /^Backgrounds/ })
    ).toHaveAttribute('aria-current', 'page');
  });

  test('paints the selected chip fill inside the same rounded outline', async ({ page }) => {
    await page.goto('/blocks');
    await page.waitForLoadState('networkidle');

    // The fill (data-selected) lands on the inner button, so the outline must be on it too —
    // an outline on the host drew a pill around a smaller, square-ish fill.
    const selected = page.getByRole('radio', { name: /^All/ });
    await expect(selected).toHaveAttribute('data-selected', '');
    const box = await selected.evaluate(button => {
      const style = getComputedStyle(button);
      const own = button.getBoundingClientRect();
      const host = button.parentElement!.getBoundingClientRect();
      return {
        border: parseFloat(style.borderTopWidth),
        radius: parseFloat(style.borderTopLeftRadius),
        widthGap: Math.abs(own.width - host.width),
        heightGap: Math.abs(own.height - host.height),
        height: own.height,
      };
    });

    expect(box.border).toBeGreaterThan(0);
    expect(box.radius).toBeGreaterThanOrEqual(box.height / 2 - 0.5);
    expect(box.widthGap).toBeLessThan(0.5);
    expect(box.heightGap).toBeLessThan(0.5);
  });

  test('rings the whole card when its stretched link has keyboard focus', async ({ page }) => {
    await page.goto('/blocks?category=hero');
    await page.waitForLoadState('networkidle');

    const card = page.locator('app-catalog-card').first();
    await card.getByRole('link').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');

    // The ring is a box-shadow on the card; it transitions in, so poll rather than read once.
    await expect
      .poll(() => card.locator('volt-card').evaluate(el => getComputedStyle(el).boxShadow))
      .toMatch(/0px 0px 0px 4px/);
  });

  test('searches by the Volt atom a block is built from', async ({ page }) => {
    await page.goto('/blocks');
    await page.waitForLoadState('networkidle');

    await page.getByRole('searchbox', { name: 'Search the catalog' }).fill('switch');

    await expect(page).toHaveURL(/\?q=switch$/);
    await expect(page.locator('app-catalog-card').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pricing Tiers' })).toBeVisible();
  });

  test('renders a shared filtered link as filtered before any script runs', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    await page.goto('/layouts?category=auth&sort=name');

    await expect(page.locator('app-catalog-browser p[aria-live]').first()).toHaveText(
      /Showing 2 of \d+/
    );
    await context.close();
  });

  test('moves between catalogs from the sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/blocks/hero');
    await page.waitForLoadState('networkidle');

    await page
      .locator('app-catalog-sidebar')
      .getByRole('link', { name: /^Layouts/ })
      .click();

    await expect(page).toHaveURL(/\/layouts$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Layouts' })).toBeVisible();
  });
});
