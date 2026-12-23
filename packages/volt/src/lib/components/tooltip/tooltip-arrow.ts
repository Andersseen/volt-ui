import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  numberAttribute,
} from '@angular/core';
import { NgpTooltipArrow } from 'ng-primitives/tooltip';

/*
 * The arrow of a `volt-tooltip-content`. ng-primitives measures where along the edge it goes and
 * writes it as `inset-inline-start` / `inset-block-start` with the final placement in
 * `data-placement`; the square is positioned against the surface and pushed half out of the edge
 * that faces the trigger, so it follows a flipped tooltip. The surface stops clipping its content
 * while it holds an arrow (`has-[volt-tooltip-arrow]:overflow-visible`).
 */
@Component({
  selector: 'volt-tooltip-arrow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgpTooltipArrow],
  template: `
    <span
      ngpTooltipArrow
      [ngpTooltipArrowPadding]="padding()"
      aria-hidden="true"
      class="absolute block h-2 w-2 rotate-45 bg-foreground data-[placement^=top]:-bottom-1 data-[placement^=bottom]:-top-1 data-[placement^=left]:-right-1 data-[placement^=right]:-left-1"
      [class.hidden]="hidden()"
    ></span>
  `,
})
export class VoltTooltipArrow {
  readonly padding = input<number | undefined, unknown>(4, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  readonly hidden = input(false, { transform: booleanAttribute });
}
