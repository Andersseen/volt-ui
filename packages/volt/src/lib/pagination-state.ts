import { afterNextRender, afterRenderEffect, ElementRef, inject, type Signal } from '@angular/core';

/*
 * The page a `volt-pagination` works with, the same for both engines.
 *
 * `page` is the consumer's model and is never rewritten: a filter that leaves fewer pages, a page still
 * being loaded or a value a loosely typed template passes as text all reach the component as they are.
 * What the buttons act on is this: a whole number inside the collection, so Previous and Next always
 * have a page to go to.
 */
export function currentPage(page: unknown, pageCount: number): number {
  const wanted = Math.floor(Number(page));
  if (!Number.isFinite(wanted) || wanted < 1) return 1;
  return Math.min(wanted, Math.max(1, pageCount || 1));
}

/** A page count that is missing or not a number means there is no page. */
export function pageTotal(count: number): number {
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

/**
 * Next, Previous, First and Last disable themselves at the end they reach, and a browser drops focus
 * from a control that becomes disabled: a keyboard reader would start again from the top of the page.
 * Focus moves to the current page button, or to the navigation when that page has no button.
 *
 * `page` is the engine's page, not the consumer's: the engine disables the button after it has taken
 * the new page. The read phase comes after every attribute that render writes. By then Chromium has
 * already blurred the button (it does so as `disabled` is written) and Firefox still reports it as the
 * active element, so both are looked for.
 */
export function keepPaginationFocus(page: Signal<number>): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  let blurredByDisabling = false;
  afterNextRender(() => {
    host.addEventListener('focusin', () => (blurredByDisabling = false));
    host.addEventListener('focusout', event => {
      blurredByDisabling = (event.target as HTMLElement).matches('button:disabled');
    });
  });
  afterRenderEffect({
    read: () => {
      page();
      const { activeElement: active, body } = host.ownerDocument;
      const stuck = !!active?.matches('button:disabled') && host.contains(active);
      if (!stuck && !(blurredByDisabling && active === body)) return;
      const current = host.querySelector<HTMLElement>('button[aria-current="page"]:not(:disabled)');
      if (!current && !host.hasAttribute('tabindex')) host.setAttribute('tabindex', '-1');
      (current ?? host).focus();
    },
  });
}
