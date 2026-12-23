import { numberAttribute, booleanAttribute, Directive, input, output } from '@angular/core';
import { NgpPopoverTrigger } from 'ng-primitives/popover';
import type { NgpPopoverPlacement } from 'ng-primitives/popover';
import type { NgpFlip, NgpOffset, NgpOverlayContent, NgpShift } from 'ng-primitives/portal';

@Directive({
  selector: '[voltPopover]',
  hostDirectives: [
    {
      directive: NgpPopoverTrigger,
      inputs: [
        'ngpPopoverTrigger: voltPopover',
        'ngpPopoverTriggerPlacement: placement',
        'ngpPopoverTriggerOffset: offset',
        'ngpPopoverTriggerShowDelay: showDelay',
        'ngpPopoverTriggerHideDelay: hideDelay',
        'ngpPopoverTriggerFlip: flip',
        'ngpPopoverTriggerShift: shift',
        'ngpPopoverTriggerContainer: container',
        'ngpPopoverTriggerScrollBehavior: scrollBehavior',
        'ngpPopoverTriggerContext: context',
        'ngpPopoverTriggerAnchor: anchor',
        'ngpPopoverTriggerTrackPosition: trackPosition',
        'ngpPopoverTriggerCooldown: cooldown',
        'ngpPopoverTriggerDisabled: disabled',
        'ngpPopoverTriggerCloseOnOutsideClick: closeOnOutsideClick',
        'ngpPopoverTriggerCloseOnEscape: closeOnEscape',
      ],
      outputs: ['ngpPopoverTriggerOpenChange: openChange'],
    },
  ],
})
export class VoltPopoverTrigger {
  readonly voltPopover = input<NgpOverlayContent<unknown> | undefined>(undefined);
  readonly placement = input<NgpPopoverPlacement>('bottom');
  /**
   * Gap between the trigger and the popover. Unbound, the primitive's own default applies, which
   * is 4 px: the value declared here states it, it does not set it.
   */
  readonly offset = input<NgpOffset>(4);
  readonly showDelay = input<number, unknown>(0, { transform: numberAttribute });
  readonly hideDelay = input<number, unknown>(0, { transform: numberAttribute });
  readonly flip = input<NgpFlip>(true);
  readonly shift = input<NgpShift>(true);
  readonly container = input<HTMLElement | string | null>(null);
  readonly scrollBehavior = input<'reposition' | 'block' | 'close'>('reposition');
  readonly context = input<unknown>(undefined);
  readonly anchor = input<HTMLElement | null>(null);
  readonly trackPosition = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly cooldown = input<number, unknown>(0, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly closeOnOutsideClick = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly closeOnEscape = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
}
