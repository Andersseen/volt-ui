import {
  numberAttribute,
  booleanAttribute,
  Directive,
  effect,
  input,
  output,
  untracked,
} from '@angular/core';
import { injectMenuTriggerState, NgpMenuTrigger, provideMenuConfig } from 'ng-primitives/menu';
import type { NgpMenuPlacement } from 'ng-primitives/menu';
import type { NgpFlip, NgpOffset, NgpOverlayContent, NgpShift } from 'ng-primitives/portal';

type VoltMenuTriggerType = 'click' | 'hover' | 'focus' | 'enter' | 'arrowkey';

/*
 * `opened` and `closed` are state transitions of the menu this trigger owns, read from
 * ng-primitives' own trigger state (`injectMenuTriggerState().open`), not from the DOM: `opened`
 * when its menu is open, `closed` once it has closed — after an exit animation, if the menu has one,
 * when it has left the page. The Quartz trigger emits the same two events at the same moments
 * (Quartz has no exit transition). Each open is followed by exactly one close; a disabled trigger
 * emits nothing, a submenu's opening and closing are not the trigger's, and a trigger destroyed
 * while its menu is open emits nothing more.
 *
 * Focus on opening is handled inside the menu this trigger opened (`volt-dropdown-menu`). Escape
 * pressed while focus is still on the trigger — before the open menu has taken it — closes the menu
 * too, and goes no further (a dialog around it stays open), as it does on the Quartz trigger.
 */
@Directive({
  selector: '[voltDropdownMenu]',
  providers: [provideMenuConfig({ triggers: ['click', 'enter', 'arrowkey'] })],
  host: {
    '(keydown.escape)': 'closeFromTrigger($event)',
  },
  hostDirectives: [
    {
      directive: NgpMenuTrigger,
      inputs: [
        'ngpMenuTrigger: voltDropdownMenu',
        'ngpMenuTriggerPlacement: placement',
        'ngpMenuTriggerOffset: offset',
        'ngpMenuTriggerFlip: flip',
        'ngpMenuTriggerShift: shift',
        'ngpMenuTriggerContainer: container',
        'ngpMenuTriggerScrollBehavior: scrollBehavior',
        'ngpMenuTriggerCooldown: cooldown',
        'ngpMenuTriggerContext: context',
        'ngpMenuTriggerOpenTriggers: triggers',
        'ngpMenuTriggerShowDelay: showDelay',
        'ngpMenuTriggerHideDelay: hideDelay',
        'ngpMenuTriggerDisabled: disabled',
      ],
    },
  ],
})
export class VoltDropdownMenuTrigger {
  readonly voltDropdownMenu = input<NgpOverlayContent<unknown> | undefined>(undefined);
  readonly placement = input<NgpMenuPlacement>('bottom-start');
  readonly offset = input<NgpOffset>(4);
  readonly flip = input<NgpFlip>(true);
  readonly shift = input<NgpShift>(true);
  readonly container = input<HTMLElement | string | null>(null);
  readonly scrollBehavior = input<'reposition' | 'block' | 'close'>('reposition');
  readonly cooldown = input<number, unknown>(0, { transform: numberAttribute });
  readonly context = input<unknown>(undefined);
  readonly triggers = input<VoltMenuTriggerType[]>(['click', 'enter', 'arrowkey']);
  readonly showDelay = input<number, unknown>(0, { transform: numberAttribute });
  readonly hideDelay = input<number, unknown>(0, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  /** The menu opened. */
  readonly opened = output<void>();
  /** The menu closed (Escape, a press outside, a selection, the trigger, or `hide()`). */
  readonly closed = output<void>();

  private readonly state = injectMenuTriggerState();

  protected closeFromTrigger(event: Event): void {
    const state = this.state();
    // Called even while closed: it cancels an opening ng-primitives has scheduled but not yet run
    // (Enter then Escape in one task), which would otherwise mount the menu later and pull focus
    // back from wherever the user has gone. The event is only kept when there was a menu to close,
    // so a dialog around a closed trigger still gets its Escape.
    const wasOpen = state.open();
    state.hide('keyboard');
    if (!wasOpen) return;
    event.preventDefault();
    event.stopPropagation();
  }

  constructor() {
    let wasOpen = false;
    effect(() => {
      const open = this.state().open();
      if (open === wasOpen) return;
      wasOpen = open;
      untracked(() => (open ? this.opened.emit() : this.closed.emit()));
    });
  }
}
