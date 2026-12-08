import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

/*
 * Quartz-entry tooltip arrow. `voltTooltip` asks Quartz for the arrow geometry of the open tooltip
 * (Quartz measures it after flip, shift and every reposition) and writes it on the tooltip surface
 * as `--volt-tooltip-arrow-{top,right,bottom,left,display}`; the square sits on the edge that faces
 * the trigger and hides itself when Quartz reports that no safe position exists. It only has
 * meaning inside a `volt-tooltip-content` shown by `voltTooltip`.
 *
 * The ng-primitives arrow's `padding` input has no counterpart: Quartz 0.16 reads the arrow padding
 * once per tooltip, when it renders the surface — before any arrow inside it exists — so it is fixed
 * at the ng-primitives default, 4 px, and a template that sets it fails to compile instead of being
 * silently ignored (recorded in `contract-exceptions.json`).
 */
@Component({
  selector: 'volt-tooltip-arrow',
  changeDetection: ChangeDetectionStrategy.OnPush,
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
  readonly hidden = input(false, { transform: booleanAttribute });
}
