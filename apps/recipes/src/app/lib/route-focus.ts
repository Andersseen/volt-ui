import { DestroyRef, DOCUMENT, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

/** The path a URL names, without its query or fragment: what makes it a different page. */
export function pagePath(url: string): string {
  return url.split(/[?#]/)[0] || '/';
}

/**
 * Moves keyboard focus to the main landmark when the visitor opens a different page.
 *
 * A client-side navigation leaves focus on the link that was clicked, which has just been removed
 * from the document: a keyboard or screen-reader user is left nowhere, and the router's scroll to
 * the top does nothing for them. Focus moves only for a new page reached by a link — never on the
 * first render, never for a query-only change (a catalog filter), never for Back/Forward (the
 * browser restores that position) and never when the URL names a fragment (the anchor wins).
 */
@Injectable({ providedIn: 'root' })
export class RouteFocus {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private started = false;

  start(targetId = 'main-content'): void {
    if (!this.browser || this.started) return;
    this.started = true;

    // Before the first navigation ends, `router.url` is still '/': that first page is the baseline,
    // not a page the visitor moved to.
    let previous: string | null = this.router.navigated ? pagePath(this.router.url) : null;
    let trigger: NavigationStart['navigationTrigger'] = 'imperative';
    const subscription = this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        trigger = event.navigationTrigger;
        return;
      }
      if (!(event instanceof NavigationEnd)) return;

      const next = pagePath(event.urlAfterRedirects);
      const changed = previous !== null && next !== previous;
      previous = next;
      if (!changed || trigger === 'popstate' || event.urlAfterRedirects.includes('#')) return;

      this.document.getElementById(targetId)?.focus({ preventScroll: true });
    });
    this.destroyRef.onDestroy(() => subscription.unsubscribe());
  }
}
