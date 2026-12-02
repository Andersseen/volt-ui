import {
  booleanAttribute,
  Directive,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import type { OverlayPlacement } from '@quartz-headless/core';
import { PopoverTriggerDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';

/** Where the popover opens relative to its trigger. */
export type VoltPopoverPlacement = OverlayPlacement;

/** Side of the arrow square that sticks out of the surface (half of `h-2 w-2`, rotated 45°). */
const ARROW_PROTRUSION = '-5px';
const ARROW_VARIABLES = [
  '--volt-popover-arrow-top',
  '--volt-popover-arrow-right',
  '--volt-popover-arrow-bottom',
  '--volt-popover-arrow-left',
  '--volt-popover-arrow-display',
] as const;

/*
 * Quartz Headless backend for `[voltPopover]`: Quartz's `PopoverTriggerDirective` opens the
 * template in the overlay layer and owns placement with flip, Escape and outside-press dismissal,
 * focus return to the trigger, `aria-expanded` / `aria-controls` and the panel's position.
 *
 * Carried over: the content template (a `TemplateRef`: Quartz renders templates), `placement`,
 * `offset` (a number), `flip` (a boolean), `disabled`, `closeOnOutsideClick`, `closeOnEscape` and
 * `openChange`. Not carried over (no Quartz 0.16 counterpart; a template that sets one fails to
 * compile): `showDelay`, `hideDelay`, `shift`, `container`, `scrollBehavior`, `context`, `anchor`,
 * `trackPosition` and `cooldown`. A popover always closes when its trigger's scroll parent scrolls.
 *
 * The arrow is real: Quartz measures its geometry (`arrowSize`), and it is handed to
 * `volt-popover-arrow` as CSS custom properties on the popover panel.
 */
@Directive({
  selector: '[voltPopover]',
  hostDirectives: [
    {
      directive: PopoverTriggerDirective,
      inputs: ['popover: voltPopover'],
      outputs: ['openChange'],
    },
  ],
  host: {
    'aria-haspopup': 'dialog',
    '[attr.data-open]': "quartz.isOpen() ? '' : null",
    '[attr.data-disabled]': "disabled() ? '' : null",
  },
})
export class VoltPopoverTrigger {
  protected readonly quartz = inject(PopoverTriggerDirective, { self: true });
  private readonly document = inject(DOCUMENT);

  readonly placement = input<VoltPopoverPlacement>('bottom');
  readonly offset = input<number>(8);
  readonly flip = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly closeOnOutsideClick = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly closeOnEscape = input<boolean, unknown>(true, { transform: booleanAttribute });

  constructor() {
    overrideQuartzInput(this.quartz, 'placement', this.placement);
    overrideQuartzInput(this.quartz, 'offset', this.offset);
    overrideQuartzInput(this.quartz, 'flip', this.flip);
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
    overrideQuartzInput(this.quartz, 'closeOnClickOutside', this.closeOnOutsideClick);
    overrideQuartzInput(this.quartz, 'closeOnEscape', this.closeOnEscape);
    // 8px square, kept 4px from either end of the edge: what `volt-popover-arrow` draws.
    overrideQuartzInput(this.quartz, 'arrowSize', signal(8));
    overrideQuartzInput(this.quartz, 'arrowPadding', signal(4));

    effect(() => {
      const geometry = this.quartz.arrow();
      const id = this.quartz.panelId();
      untracked(() => this.writeArrow(id, geometry));
    });
  }

  private writeArrow(
    id: string | null,
    geometry: ReturnType<PopoverTriggerDirective['arrow']>
  ): void {
    const panel = id ? this.document.getElementById(id) : null;
    if (!panel) return;
    for (const name of ARROW_VARIABLES) panel.style.removeProperty(name);
    if (!geometry?.available || geometry.offset === null) {
      panel.style.setProperty('--volt-popover-arrow-display', 'none');
      return;
    }
    const along = `${geometry.offset}px`;
    const edge = geometry.edge;
    panel.setAttribute('data-side', geometry.side);
    panel.style.setProperty(`--volt-popover-arrow-${edge}`, ARROW_PROTRUSION);
    panel.style.setProperty(
      geometry.axis === 'x' ? '--volt-popover-arrow-left' : '--volt-popover-arrow-top',
      along
    );
  }
}
