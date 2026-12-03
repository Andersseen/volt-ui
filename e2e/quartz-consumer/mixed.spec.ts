import { expect, test, type Page } from '@playwright/test';

/**
 * Package and CLI copy of the same components in one application (`mixed/demo.ts`), built from the
 * packed tarballs for each engine, prerendered and hydrated. The two distributions count their ids
 * separately, so only their prefixes (`volt-*` / `ui-*`) keep an id from being rendered twice.
 */
const MIXED = [
  ['ng-primitives', process.env['E2E_PRIMITIVES_MIXED_URL']],
  ['quartz', process.env['E2E_QUARTZ_MIXED_URL']],
] as const;

const OWNERS = [
  ['Package', 'volt', 'ui'],
  ['Copy', 'ui', 'volt'],
] as const;

/** Every duplicated id, dangling reference and reference that leaves its own distribution. */
const audit = (page: Page) =>
  page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
    const problems = ids.filter((id, i) => ids.indexOf(id) !== i).map(id => `duplicate #${id}`);
    for (const section of document.querySelectorAll('section[aria-label]')) {
      const name = section.getAttribute('aria-label')!;
      const foreign = name === 'Package' ? /^ui-/ : /^volt-/;
      for (const element of section.querySelectorAll('[id]')) {
        if (foreign.test(element.id)) problems.push(`${name} renders #${element.id}`);
      }
      for (const attribute of ['for', 'aria-labelledby', 'aria-describedby']) {
        for (const element of section.querySelectorAll(`[${attribute}]`)) {
          for (const ref of element.getAttribute(attribute)!.split(/\s+/).filter(Boolean)) {
            const target = document.getElementById(ref);
            if (!target) problems.push(`${name} ${attribute} → missing #${ref}`);
            else if (!section.contains(target))
              problems.push(`${name} ${attribute} leaves: ${ref}`);
          }
        }
      }
    }
    return problems;
  });

for (const [name, url] of MIXED) {
  test.describe(`${name} package + copy consumer`, () => {
    test.skip(!url, `the URL for the ${name} mixed app is not set`);

    let problems: string[];
    test.beforeEach(async ({ page }) => {
      problems = [];
      page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
      page.on('console', m => {
        if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text());
      });
      await page.goto(url!);
      await expect(page.getByRole('checkbox', { name: 'Package terms' })).toBeVisible();
    });

    test('renders unique ids that stay inside their own distribution', async ({ page }) => {
      await expect.poll(() => audit(page)).toEqual([]);
      const ids = await page.locator('[id]').evaluateAll(all => all.map(e => e.id));
      expect(ids.some(id => id.startsWith('volt-input-'))).toBe(true);
      expect(ids.some(id => id.startsWith('ui-input-'))).toBe(true);
      expect(ids).toContain('package-own');
      expect(ids).toContain('copy-own');
      expect(problems).toEqual([]);
    });

    test('the server HTML already has the ids the hydrated page keeps', async ({
      page,
      request,
    }) => {
      const html = await (await request.get(url!)).text();
      const own = (id: string) => /^(volt|ui)-[a-z-]+-\d+$/.test(id);
      const server = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]).filter(own);
      const client = (await page.locator('[id]').evaluateAll(all => all.map(e => e.id))).filter(
        own
      );
      expect(server.length).toBeGreaterThan(10);
      expect(new Set(server).size).toBe(server.length);
      for (const id of server) expect(client).toContain(id);
    });

    for (const [owner, , other] of OWNERS) {
      test(`${owner.toLowerCase()} labels focus ${owner.toLowerCase()} controls only`, async ({
        page,
      }) => {
        const targets = [
          ['email', 'textbox', `${owner} email`],
          ['notes', 'textbox', `${owner} notes`],
          ['terms', 'checkbox', `${owner} terms`],
          ['news', 'switch', `${owner} news`],
          ['plan', 'combobox', `${owner} plan`],
          ['size', 'radio', `${owner} small`],
          ['fruit', 'combobox', `${owner} fruit`],
          ['volume', 'slider', `${owner} volume`],
          ['price', 'slider', `${owner} price Minimum`],
        ] as const;
        const section = page.getByRole('region', { name: owner });
        for (const [field, role, accessibleName] of targets) {
          await section.locator('label', { hasText: `${owner} ${field}` }).click();
          const control = page.getByRole(role, { name: accessibleName, exact: true });
          await expect(control, field).toBeFocused();
          const id = await control.getAttribute('id');
          if (id) expect(id.startsWith(`${other}-`), `${field}: ${id}`).toBe(false);
        }
        await expect(page.getByRole('option')).toHaveCount(0);
        await section.locator('label', { hasText: `${owner} own id` }).click();
        await expect(section.locator(`#${owner.toLowerCase()}-own`)).toBeFocused();
        await expect(
          page.getByRole('slider', { name: `${owner} volume`, exact: true })
        ).toHaveAttribute('aria-valuenow', '0');
      });

      test(`${owner.toLowerCase()} email and range thumbs are described by their own field`, async ({
        page,
      }) => {
        await expect(
          page.getByRole('textbox', { name: `${owner} email` })
        ).toHaveAccessibleDescription(`${owner} email hint ${owner} email error`);
        // From the keyboard: WebKit does not focus a button on a mouse click.
        await page.getByRole('button', { name: `${owner} open dialog` }).focus();
        await page.keyboard.press('Enter');
        const dialog = page.getByRole('dialog', { name: `${owner} dialog title` });
        await expect(dialog).toHaveAccessibleDescription(`${owner} dialog description`);
        const ids = await page.locator('[id]').evaluateAll(all => all.map(e => e.id));
        expect(new Set(ids).size).toBe(ids.length);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page.getByRole('button', { name: `${owner} open dialog` })).toBeFocused();
      });
    }
  });
}
