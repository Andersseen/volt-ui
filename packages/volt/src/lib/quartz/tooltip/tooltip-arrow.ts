import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  numberAttribute,
} from '@angular/core';

/*
 * Quartz-entry tooltip arrow. The trigger asks Quartz for the arrow geometry of the open tooltip and
 * writes it on the surface as `--volt-tooltip-arrow-{top,right,bottom,left,display}`; the square sits
 * on the edge that faces the trigger, follows flip and shift, and hides itself when Quartz reports
 * that no safe position exists. It only has meaning inside a `volt-tooltip-content`.
 */
@Component({
  selector: 'volt-tooltip-arrow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-padding]': 'padding()' },
  template: `
    @if (!hidden()) {
      <span
        aria-hidden="true"
        class="absolute block h-2 w-2 rotate-45 bg-foreground"
        style="top: var(--volt-tooltip-arrow-top, auto); right: var(--volt-tooltip-arrow-right, auto); bottom: var(--volt-tooltip-arrow-bottom, auto); left: var(--volt-tooltip-arrow-left, auto); display: var(--volt-tooltip-arrow-display, block)"
      ></span>
    }
  `,
})
export class VoltTooltipArrow {
  /** Minimum gap between the arrow and either end of the surface edge. */
  readonly padding = input<number | undefined, unknown>(4, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  readonly hidden = input(false, { transform: booleanAttribute });
}
