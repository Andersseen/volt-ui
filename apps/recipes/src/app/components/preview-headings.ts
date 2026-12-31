import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  PLATFORM_ID,
} from '@angular/core';

/** Marks the box whose headings belong to a sample; `demoteHeadings` finds it on the server. */
export const PREVIEW_ATTRIBUTE = 'data-sample-headings';

/**
 * Makes the `<h1>` of every sample under `root` a second-level heading for assistive technology.
 *
 * A hero is copied with its `<h1>`, which is right in the page it goes to. Shown on its own entry
 * page it sits under that page's title, and a page has one main title. `aria-level` says so without
 * touching the element: the source the visitor copies, and its styles, stay as they are.
 */
export function demoteHeadings(root: ParentNode): void {
  for (const heading of root.querySelectorAll(`[${PREVIEW_ATTRIBUTE}] h1:not([aria-level])`)) {
    heading.setAttribute('aria-level', '2');
  }
}

/** Keeps the headings of a live preview demoted, whenever the browser creates them. */
@Directive({
  selector: '[appPreviewHeadings]',
  host: { [PREVIEW_ATTRIBUTE]: '' },
})
export class PreviewHeadings {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    // Analog's dev server runs after-render hooks during SSR too, where there is no observer.
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    afterNextRender(() => {
      if (!isBrowser) return;
      const demote = () => demoteHeadings(host.parentNode ?? host);
      const observer = new MutationObserver(demote);
      observer.observe(host, { childList: true, subtree: true });
      destroyRef.onDestroy(() => observer.disconnect());
      demote();
    });
  }
}
