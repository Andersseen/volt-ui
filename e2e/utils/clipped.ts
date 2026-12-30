import type { Page } from '@playwright/test';

/**
 * What a visitor cannot read at the current width: elements that leave the window, and text that
 * leaves its own box and runs over its neighbour. The document's own scroll width says nothing about
 * either, because a clipped section does not widen the page.
 *
 * Left out: whatever scrolls sideways inside itself (code, tables, carousels), what is hidden from
 * assistive technology, and pure decoration (no text, no pointer events).
 */
export const clippedContent = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const found: string[] = [];
    const width = document.documentElement.clientWidth;
    const ignored = '[aria-hidden="true"], [inert], svg, .sr-only';
    const scrolls = (from: Element | null) => {
      for (let e = from; e && e !== document.body; e = e.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
      }
      return false;
    };
    const name = (e: Element) => `<${e.localName}> "${e.textContent?.trim().slice(0, 30)}"`;

    for (const element of document.querySelectorAll('main *')) {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height || style.visibility === 'hidden') continue;
      if (element.closest(ignored)) continue;
      if (!element.textContent?.trim() && style.pointerEvents === 'none') continue;

      if ((box.right > width + 1 || box.left < -1) && !scrolls(element.parentElement)) {
        found.push(`${name(element)} spans ${Math.round(box.left)} to ${Math.round(box.right)}`);
        continue;
      }
      for (const text of element.childNodes) {
        if (text.nodeType !== Node.TEXT_NODE || !text.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        let block: Element = element;
        while (getComputedStyle(block).display === 'inline' && block.parentElement) {
          block = block.parentElement;
        }
        const excess = range.getBoundingClientRect().right - block.getBoundingClientRect().right;
        // `overflow: hidden` on the box itself is a deliberate ellipsis.
        const cut = getComputedStyle(block).overflowX !== 'visible';
        if (excess > 1 && !cut && !scrolls(block)) {
          found.push(
            `text "${text.textContent.trim().slice(0, 30)}" is ${Math.round(excess)}px too wide`
          );
        }
      }
    }
    return found.slice(0, 8);
  });
