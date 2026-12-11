import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
} from '@angular/core';
import { NgpToast } from 'ng-primitives/toast';
import { toastVariants, type ToastVariants } from './variants';
import { cn } from '../../utils';

/*
 * ng-primitives keeps the queue and the gesture; Volt draws them. Its attributes and custom
 * properties drive four rules here, the same contract the Quartz layer renders:
 * - `data-visible="false"` (past `maxToasts`): hidden until newer notifications leave;
 * - `data-front="false"` (every notification but the newest): `gap` px below it, `--ngp-toast-gap`;
 * - `--ngp-toast-swipe-amount-{x,y}`: the notification follows the pointer while swiped, and snaps
 *   back (200 ms, none with reduced motion) when the swipe is cancelled.
 */
@Component({
  selector: 'volt-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpToast],
  host: {
    '[class]': 'classes()',
    // The toast container is already a polite live region (`role="status"`, ng-primitives >= 0.12x).
    // A second `status` on every toast announced twice, so only an error escalates, to "alert".
    '[attr.role]': 'variant() === "error" ? "alert" : null',
  },
  template: `<ng-content />`,
})
export class VoltToast {
  readonly variant = input<ToastVariants['variant']>('default');

  constructor() {
    // ng-primitives 0.132 starts the auto-dismiss timer and never stops it when the toast leaves:
    // the pending timeout kept the dismissed toast's view (and everything it references) alive until
    // its full duration had elapsed. Making the toast persistent stops the timer without restarting
    // it. Plan 21, workstream J; remove once ng-primitives stops the timer on destroy.
    const toast = inject(NgpToast);
    inject(DestroyRef).onDestroy(() => toast.restart({ persistent: true }));
  }

  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      toastVariants({ variant: this.variant() }),
      'data-[visible=false]:hidden data-[front=false]:mb-(--ngp-toast-gap)',
      '[translate:var(--ngp-toast-swipe-amount-x,0px)_var(--ngp-toast-swipe-amount-y,0px)] transition-[translate] duration-200 ease-out data-[swiping=true]:transition-none motion-reduce:transition-none',
      this.class()
    )
  );
}
