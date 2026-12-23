import {
  numberAttribute,
  booleanAttribute,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import type { OverlayPlacement } from '@quartz-headless/core';
import { PopoverTriggerDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import type {
  VoltOverlayContainer,
  VoltOverlayFlip,
  VoltOverlayOffset,
  VoltOverlayShift,
} from '../../overlay-types';
import {
  arrowWithOwnPadding,
  flipEnabled,
  mainAxisOffset,
  toOverlayOptions,
} from '../../quartz-overlay-options';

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
 * `offset`, `flip`, `shift`, `container`, `anchor`, `scrollBehavior`, `disabled`, `showDelay`,
 * `hideDelay`, `closeOnOutsideClick`, `closeOnEscape` and `openChange`. Positioning options apply
 * on the next open. The delays are Quartz's own scheduling: they apply to trigger activations
 * (click, Enter, Space); Escape, an outside press, disabling and destruction are immediate, and a
 * second activation while one is pending cancels it. An unbound `scrollBehavior` closes the popover when its trigger's scroll parent scrolls
 * (Quartz's default; the ng-primitives entry repositions), and `'block'` and `alignmentAxis` have no
 * counterpart. Not carried over (no Quartz 0.20 counterpart; a template that sets one fails to
 * compile): `context`, `trackPosition` and `cooldown`.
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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly placement = input<VoltPopoverPlacement>('bottom');
  readonly offset = input<VoltOverlayOffset>(4);
  readonly flip = input<VoltOverlayFlip>(true);
  readonly shift = input<VoltOverlayShift>(true);
  readonly container = input<VoltOverlayContainer>(null);
  readonly scrollBehavior = input<'reposition' | 'close' | undefined>(undefined);
  /** The element the popover is positioned against, instead of the trigger. */
  readonly anchor = input<HTMLElement | null>(null);
  readonly showDelay = input<number, unknown>(0, { transform: numberAttribute });
  readonly hideDelay = input<number, unknown>(0, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly closeOnOutsideClick = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly closeOnEscape = input<boolean, unknown>(true, { transform: booleanAttribute });

  constructor() {
    overrideQuartzInput(this.quartz, 'placement', this.placement);
    overrideQuartzInput(
      this.quartz,
      'offset',
      computed(() => mainAxisOffset(this.offset(), 4))
    );
    overrideQuartzInput(
      this.quartz,
      'flip',
      computed(() => flipEnabled(this.flip()))
    );
    overrideQuartzInput(
      this.quartz,
      'overlayOptions',
      computed(() =>
        toOverlayOptions(
          {
            container: this.container(),
            offset: this.offset(),
            flip: this.flip(),
            shift: this.shift(),
            scrollBehavior: this.scrollBehavior(),
          },
          this.document
        )
      )
    );
    // Quartz takes `null` for "the trigger itself".
    overrideQuartzInput(this.quartz, 'overlayAnchor', this.anchor);
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
    overrideQuartzInput(this.quartz, 'showDelay', this.showDelay);
    overrideQuartzInput(this.quartz, 'hideDelay', this.hideDelay);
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
    measured: ReturnType<PopoverTriggerDirective['arrow']>
  ): void {
    const panel = id ? this.document.getElementById(id) : null;
    if (!panel) return;
    const geometry = arrowWithOwnPadding(
      measured,
      this.anchor() ?? this.host,
      panel,
      panel.querySelector('volt-popover-arrow'),
      8
    );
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
