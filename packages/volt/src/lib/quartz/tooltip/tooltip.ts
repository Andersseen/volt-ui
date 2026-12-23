import {
  booleanAttribute,
  computed,
  createComponent,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  Renderer2,
  DOCUMENT,
  signal,
  TemplateRef,
  untracked,
  numberAttribute,
} from '@angular/core';
import type { OverlayPlacement } from '@quartz-headless/core';
import { TooltipDirective } from '@quartz-headless/primitives';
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
import { VoltTooltipText } from './tooltip-text';

/** Where the tooltip sits relative to its trigger. */
export type VoltTooltipPlacement = OverlayPlacement;

/** How far the arrow square sticks out of the surface: half of `h-2 w-2`, its centre on the edge. */
const ARROW_PROTRUSION = '-4px';
const ARROW_VARIABLES = [
  '--volt-tooltip-arrow-top',
  '--volt-tooltip-arrow-right',
  '--volt-tooltip-arrow-bottom',
  '--volt-tooltip-arrow-left',
  '--volt-tooltip-arrow-display',
] as const;

/*
 * Quartz Headless backend for `[voltTooltip]`.
 *
 * Carried over: the content (a string, or a `TemplateRef` — typically a `volt-tooltip-content` — given
 * `context` as its `$implicit`, as a signal), `placement`, `offset`, `delay`, `closeDelay`,
 * `disabled`, `flip`, `shift`, `container` and `scrollBehavior`. Hover and keyboard focus show it —
 * including focus on a descendant of the host, which is then the element described — and Escape, blur
 * or leaving the trigger hide it.
 *
 * Differences: an unbound `scrollBehavior` hides the tooltip on scroll (Quartz's default; the
 * ng-primitives entry repositions), and `offset` has no `alignmentAxis`. Not carried over, because
 * Quartz 0.17 has no counterpart; a template that sets one fails to compile rather than being
 * ignored: `showOnOverflow`, `useTextContent`, `trackPosition`, `position`, `cooldown`, and a
 * component type as content.
 *
 * The arrow is real: Quartz measures its geometry (`tooltipArrowSize`) after every placement, flip
 * and shift, and it is written on the tooltip surface as CSS custom properties that
 * `volt-tooltip-arrow` reads, as the Quartz popover does.
 */
@Directive({
  selector: '[voltTooltip]',
  hostDirectives: [TooltipDirective],
  host: {
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class VoltTooltip {
  readonly voltTooltip = input<TemplateRef<unknown> | string | null>(null);
  readonly placement = input<VoltTooltipPlacement>('top');
  readonly offset = input<VoltOverlayOffset>(8);
  readonly flip = input<VoltOverlayFlip>(true);
  readonly shift = input<VoltOverlayShift>(true);
  readonly container = input<VoltOverlayContainer>(null);
  readonly scrollBehavior = input<'reposition' | 'close' | undefined>(undefined);
  readonly delay = input<number, unknown>(300, { transform: numberAttribute });
  readonly closeDelay = input<number, unknown>(100, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** The `$implicit` of a template tooltip, delivered as a signal (`let-label`, then `label()`). */
  readonly context = input<unknown>(undefined);

  private readonly quartz = inject(TooltipDirective, { self: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);
  private readonly text = createComponent(VoltTooltipText, {
    environmentInjector: inject(EnvironmentInjector),
  });
  private readonly focusedDescendant = signal<HTMLElement | null>(null);

  constructor() {
    this.text.changeDetectorRef.detectChanges();
    const textTemplate = this.text.instance.template();
    const wrappedTemplate = this.text.instance.wrapped();
    inject(DestroyRef).onDestroy(() => this.text.destroy());

    overrideQuartzInput(
      this.quartz,
      'qzTooltip',
      computed(() => {
        const content = this.voltTooltip();
        if (typeof content === 'string') return content ? textTemplate : null;
        return content ? wrappedTemplate : null;
      })
    );
    overrideQuartzInput(this.quartz, 'tooltipPlacement', this.placement);
    overrideQuartzInput(
      this.quartz,
      'tooltipOffset',
      computed(() => mainAxisOffset(this.offset(), 8))
    );
    overrideQuartzInput(
      this.quartz,
      'overlayOptions',
      computed(() => ({
        ...toOverlayOptions(
          {
            container: this.container(),
            offset: this.offset(),
            flip: this.flip(),
            shift: this.shift(),
            scrollBehavior: this.scrollBehavior(),
          },
          this.document
        ),
        flip: flipEnabled(this.flip()),
      }))
    );
    overrideQuartzInput(this.quartz, 'tooltipDelay', this.delay);
    overrideQuartzInput(this.quartz, 'tooltipHideDelay', this.closeDelay);
    overrideQuartzInput(this.quartz, 'tooltipDisabled', this.disabled);
    // 8px square kept 4px from either end of the edge: what `volt-tooltip-arrow` draws. Geometry
    // only; a tooltip without an arrow renders exactly as before.
    overrideQuartzInput(this.quartz, 'tooltipArrowSize', signal(8));
    overrideQuartzInput(this.quartz, 'tooltipArrowPadding', signal(4));

    effect(() => {
      const geometry = this.quartz.arrow();
      const id = this.quartz.tooltipId();
      untracked(() => this.writeArrow(id, geometry));
    });

    effect(() => {
      const content = this.voltTooltip();
      const context = this.context();
      untracked(() => {
        this.text.instance.value.set(typeof content === 'string' ? content : '');
        this.text.instance.content.set(typeof content === 'string' ? null : content);
        this.text.instance.context.set(context);
      });
    });

    // Quartz describes the host; a screen reader reads the description of what is focused.
    effect(onCleanup => {
      const target = this.focusedDescendant();
      const id = this.quartz.tooltipId();
      if (!target || !id) return;
      const previous = target.getAttribute('aria-describedby');
      const tokens = previous?.split(/\s+/).filter(Boolean) ?? [];
      if (tokens.includes(id)) return;
      this.renderer.setAttribute(target, 'aria-describedby', [...tokens, id].join(' '));
      onCleanup(() => {
        if (previous === null) this.renderer.removeAttribute(target, 'aria-describedby');
        else this.renderer.setAttribute(target, 'aria-describedby', previous);
      });
    });
  }

  /** Focus on an element inside the host (a Volt control rendering its own button) shows it too. */
  protected onFocusIn(event: FocusEvent): void {
    const target = event.target;
    if (target === this.host || !(target instanceof HTMLElement)) return;
    this.focusedDescendant.set(target);
    if (!this.disabled()) this.quartz.show();
  }

  protected onFocusOut(event: FocusEvent): void {
    if (event.target === this.host) return;
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.contains(next)) return;
    this.focusedDescendant.set(null);
    this.quartz.hide();
  }

  private writeArrow(id: string | null, measured: ReturnType<TooltipDirective['arrow']>): void {
    const surface = id ? this.document.getElementById(id) : null;
    if (!surface) return;
    const arrow = surface.querySelector('volt-tooltip-arrow');
    const geometry = arrowWithOwnPadding(measured, this.host, surface, arrow, 8);
    for (const name of ARROW_VARIABLES) surface.style.removeProperty(name);
    if (!geometry?.available || geometry.offset === null) {
      surface.style.setProperty('--volt-tooltip-arrow-display', 'none');
      return;
    }
    surface.setAttribute('data-side', geometry.side);
    surface.style.setProperty(`--volt-tooltip-arrow-${geometry.edge}`, ARROW_PROTRUSION);
    surface.style.setProperty(
      geometry.axis === 'x' ? '--volt-tooltip-arrow-left' : '--volt-tooltip-arrow-top',
      `${geometry.offset}px`
    );
  }
}
