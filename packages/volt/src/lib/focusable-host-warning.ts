import { afterNextRender, ElementRef, inject, isDevMode } from '@angular/core';

/**
 * Development-mode hint for a wrapper whose inner native element owns focus (`volt-button`): a
 * `tabindex` on the host — most often added by `routerLink` on a non-anchor element — makes the
 * host a second, unnamed tab stop in front of the real control. That was six empty stops on
 * voltui.dev (audit 20261211 H-02). Nothing is changed; the consumer's markup is theirs.
 *
 * Its own file, not part of `host-forwarding.ts`: projects copied by an earlier CLI already hold
 * that helper, and changing it would make `volt add` refuse until they re-copy it.
 */
export function warnOnFocusableHost(selector: string, advice: string): void {
  if (!isDevMode()) return;
  const host = inject<ElementRef<Element>>(ElementRef).nativeElement;
  afterNextRender(() => {
    if (host.hasAttribute('tabindex') && host.getAttribute('tabindex') !== '-1') {
      console.warn(
        `[${selector}] The host has tabindex="${host.getAttribute('tabindex')}", so keyboard users meet an ` +
          `empty tab stop before the real control. ${advice}`,
        host
      );
    }
  });
}
