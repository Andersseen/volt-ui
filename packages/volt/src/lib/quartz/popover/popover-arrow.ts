import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  numberAttribute,
} from '@angular/core';

/*
 * Quartz-entry popover arrow. The trigger asks Quartz for the arrow geometry of the open popover and
 * writes it on the surface as `--volt-popover-arrow-{top,right,bottom,left,display}`; the square sits
 * on the edge that faces the trigger, follows flip and shift, and hides itself when Quartz reports
 * that no safe position exists. It only has meaning inside a `volt-popover-content`.
 */
@Component({
  selector: 'volt-popover-arrow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-padding]': 'padding()' },
  template: `
    <span
      aria-hidden="true"
      class="absolute block h-2 w-2 rotate-45 border-(length:--border-width) border-border bg-popover"
      style="top: var(--volt-popover-arrow-top, auto); right: var(--volt-popover-arrow-right, auto); bottom: var(--volt-popover-arrow-bottom, auto); left: var(--volt-popover-arrow-left, auto); display: var(--volt-popover-arrow-display, block)"
      [class.hidden]="hidden()"
    ></span>
  `,
})
export class VoltPopoverArrow {
  /** Minimum gap between the arrow and either end of the surface edge. */
  readonly padding = input<number | undefined, unknown>(4, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  readonly hidden = input(false, { transform: booleanAttribute });
}
