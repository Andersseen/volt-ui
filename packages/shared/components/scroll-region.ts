import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  signal,
} from '@angular/core';

/**
 * Makes a scroll container reachable from the keyboard, but only while it actually scrolls.
 *
 * Chromium lets Tab reach a scrollable box with nothing focusable inside; Firefox and Safari do not,
 * so the hidden end of a long command or the bottom of an exported stylesheet could not be reached
 * without a mouse there (WCAG 2.1.1, audit 20261211 H-03 and CT-02). While the element overflows it
 * becomes a named region (`role="region"`, the given label) with `tabindex="0"`, so arrow keys,
 * Page Up/Down, Home and End scroll it, and Tab and Shift+Tab move on. A box that fits its content
 * stays out of the tab order: an empty stop is worse than none.
 *
 * Put it on the element that owns the overflow, not on an ancestor:
 *
 * ```html
 * <pre appScrollRegion="Install command" class="overflow-x-auto">…</pre>
 * ```
 *
 * The server cannot measure, so its HTML marks every box as reachable and the browser corrects that when it
 * hydrates it. That can be long after the first paint: a section wired only as it comes near
 * (`@defer (hydrate on viewport)`) has to work from the keyboard until then.
 */
@Directive({
  selector: '[appScrollRegion]',
  host: {
    '[attr.tabindex]': 'scrolls() ? 0 : null',
    '[attr.role]': 'scrolls() ? "region" : null',
    '[attr.aria-label]': 'scrolls() ? label() : null',
    class:
      'focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-inset',
  },
})
export class ScrollRegion {
  /** The region's accessible name, e.g. "Code sample, install". Pass a translated string. */
  readonly label = input.required<string>({ alias: 'appScrollRegion' });

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly scrolls = signal(!this.isBrowser);

  constructor() {
    if (!this.isBrowser) return;
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const measure = () =>
        this.scrolls.set(
          element.scrollWidth > element.clientWidth + 1 ||
            element.scrollHeight > element.clientHeight + 1
        );
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      for (const child of Array.from(element.children)) observer.observe(child);
      const mutations = new MutationObserver(measure);
      mutations.observe(element, { childList: true, subtree: true, characterData: true });
      destroyRef.onDestroy(() => {
        observer.disconnect();
        mutations.disconnect();
      });
    });
  }
}
