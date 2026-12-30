import type { Page } from '@playwright/test';

/**
 * Records every element that loses most of its classes while the page loads. Angular writes a
 * template's static `class` over the server's attribute when it hydrates, so a component that does not
 * put its bound classes back is unstyled until the next change detection. A mutation observer sees it
 * whatever the machine's speed; waiting for a painted frame would depend on it.
 *
 * Call before `page.goto()`; read the result with `lostClasses()`.
 */
export async function watchClasses(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const lost: string[] = [];
    (globalThis as { __lostClasses?: string[] }).__lostClasses = lost;
    new MutationObserver(records => {
      const first = new Map<Element, string>();
      for (const { target, oldValue } of records) {
        if (oldValue && !first.has(target as Element)) first.set(target as Element, oldValue);
      }
      for (const [element, before] of first) {
        const now = element.getAttribute('class') ?? '';
        const kept = before.split(/\s+/).filter(token => element.classList.contains(token));
        if (before.length > 60 && kept.join(' ').length < before.length / 2) {
          const text = element.textContent?.trim().slice(0, 30);
          lost.push(
            `<${element.localName}> "${text}": ${before.length} to ${now.length} characters`
          );
        }
      }
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
      attributeOldValue: true,
    });
  });
}

export const lostClasses = (page: Page): Promise<string[]> =>
  page.evaluate(
    () => (globalThis as { __lostClasses?: string[] }).__lostClasses ?? ['not watched']
  );
