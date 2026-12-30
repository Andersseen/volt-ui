import {
  booleanAttribute,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
} from '@angular/core';
import { buttonVariants, type ButtonVariants } from '../../components/button/variants';
import { forwardAttributesFromHost } from '../../host-forwarding';
import { injectVoltInteractions } from '../../interactions';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/**
 * Quartz-entry `voltButton`: same contract as the ng-primitives one; the interaction hooks come
 * from `injectVoltInteractions` instead of an engine.
 *
 * Button styles on a native `<button>` or `<a>`, so the element you write is the element that is
 * focused, named and announced:
 *
 * ```html
 * <button voltButton type="submit">Save</button>
 * <a voltButton variant="outline" routerLink="/docs">Docs</a>
 * <button voltButton size="icon" aria-label="Close"><svg aria-hidden="true">…</svg></button>
 * ```
 *
 * Native semantics are untouched: no role is added, `type` is yours to set (a `<button>` inside a
 * `<form>` submits unless you write `type="button"`), and every attribute — `aria-*`, `id`,
 * `routerLink`, `href`, `target` — stays on the element.
 *
 * `disabled` only applies to `<button>`. HTML has no disabled link, and faking one with
 * `pointer-events` leaves it reachable by keyboard; render a disabled `<button voltButton>` or drop
 * the link instead.
 *
 * To keep a blocked action focusable so `aria-describedby` can explain why, use
 * `aria-disabled="true"` instead of `disabled`. Volt only dims it; it does **not** stop clicks or
 * Enter/Space, so guard the handler yourself (`if (blocked()) return;`).
 */
@Directive({
  selector: 'button[voltButton], a[voltButton]',
  host: {
    '[class]': 'classes()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.disabled]': 'nativeDisabled() ? "" : null',
    '[attr.data-disabled]': 'nativeDisabled() ? "" : null',
  },
})
export class VoltNativeButton {
  private readonly isButton =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName.toLowerCase() === 'button';

  readonly variant = input<ButtonVariants['variant']>('solid');
  readonly size = input<ButtonVariants['size']>('md');
  /** Disables a `<button>`. Ignored on `<a>`, see above. */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly class = input<string>('');

  protected readonly nativeDisabled = computed(() => this.isButton && this.disabled());

  protected readonly classes = injectHostClasses(() =>
    cn(buttonVariants({ variant: this.variant(), size: this.size() }), this.class())
  );

  constructor() {
    // Hover/press/focus-visible data attributes only: `aria-disabled` stays the consumer's (see above).
    injectVoltInteractions({
      hover: true,
      press: true,
      focusVisible: true,
      disabled: this.nativeDisabled,
    });

    if (!this.isButton) {
      // A static `disabled` on <a> means nothing to the browser or assistive tech; drop it so
      // stylesheets keyed on [disabled] do not make the link look disabled while it still works.
      forwardAttributesFromHost('disabled');
    }

    if (isDevMode() && !this.isButton) {
      effect(() => {
        if (this.disabled()) {
          console.warn(
            '[voltButton] `disabled` has no effect on <a>. Use <button voltButton disabled> instead.'
          );
        }
      });
    }
  }
}
