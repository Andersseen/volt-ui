import { createRequire } from 'node:module';
import type { Page } from '@playwright/test';

/**
 * Accessibility checks shared by the site specs: axe at WCAG 2.2 AA, plus the structural things it
 * does not report. Automated checks only; they do not replace a screen reader or a person.
 */
const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function open(page: Page, path: string) {
  // Nothing may still be fading in while colours are measured.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path);
  await page.locator('main h1').waitFor();
  await page.waitForLoadState('networkidle');
}

export async function axeViolations(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: typeof import('axe-core') }).axe;
    const result = await axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    });
    return result.violations.map(
      violation =>
        `${violation.id}: ${violation.nodes
          .slice(0, 3)
          .map(node => node.target.join(' '))
          .join(', ')}`
    );
  });
}

/** What axe does not report, or reports only for one browser. */
export async function structureProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const describe = (element: Element) =>
      `${element.tagName.toLowerCase()}.${[...element.classList].slice(0, 2).join('.')}`;
    const roots: (Document | ShadowRoot)[] = [document];
    for (const element of document.querySelectorAll('*')) {
      if (element.shadowRoot) roots.push(element.shadowRoot);
    }
    const all = (selector: string) =>
      roots.flatMap(root => [...root.querySelectorAll<HTMLElement>(selector)]);
    const shown = (element: HTMLElement) =>
      element.checkVisibility({ visibilityProperty: true }) && !element.closest('[inert]');

    for (const element of all('a a, a button, button a, button button, a input')) {
      if (shown(element)) problems.push(`nested interactive: ${describe(element)}`);
    }

    // A tab stop that is neither a control nor a named widget: focus lands on nothing.
    const controls = 'a[href], button, input, select, textarea, summary, iframe';
    for (const element of all('[tabindex]')) {
      if (element.tabIndex < 0 || element.matches(controls) || !shown(element)) continue;
      const named = element.getAttribute('aria-label') || element.getAttribute('aria-labelledby');
      const role = element.getAttribute('role');
      // A named list or table says what has focus; a bare <div> or custom element does not.
      const meaning = role || element.matches('ul, ol, table');
      if (!meaning || (!named && !element.textContent?.trim())) {
        problems.push(`empty tab stop: ${describe(element)}`);
      }
    }

    // A box that scrolls must hold something focusable or be focusable itself (2.1.1).
    for (const element of all('*')) {
      if (element === document.documentElement || element === document.body || !shown(element)) {
        continue;
      }
      const style = getComputedStyle(element);
      const x =
        /auto|scroll/.test(style.overflowX) && element.scrollWidth > element.clientWidth + 1;
      const y =
        /auto|scroll/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
      if (!x && !y) continue;
      const reachable =
        element.tabIndex >= 0 ||
        !!element.querySelector(`${controls}, [tabindex]:not([tabindex="-1"])`) ||
        !!element.shadowRoot?.querySelector('[tabindex]:not([tabindex="-1"])');
      if (!reachable) problems.push(`unreachable scroll area: ${describe(element)}`);
    }

    const mains = all('main, [role="main"]').length;
    if (mains !== 1) problems.push(`${mains} main landmarks`);
    const titles = all('h1').filter(element => !element.closest('[inert]')).length;
    if (titles !== 1) problems.push(`${titles} level-one headings`);
    return problems;
  });
}
