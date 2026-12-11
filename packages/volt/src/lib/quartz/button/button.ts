import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  booleanAttribute,
  viewChild,
} from '@angular/core';
import { buttonVariants, type ButtonVariants } from '../../components/button/variants';
import { forwardAttributesFromHost } from '../../host-forwarding';
import { warnOnFocusableHost } from '../../focusable-host-warning';
import { injectVoltInteractions } from '../../interactions';
import { cn } from '../../utils';

/** An ARIA state value: booleans become `"true"` / `"false"`, `null`/`undefined` omit the attribute. */
type AriaValue = string | boolean | null | undefined;

const toAriaString = (value: AriaValue): string | null =>
  value === null || value === undefined ? null : String(value);

const FORWARDED_ARIA = [
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-expanded',
  'aria-pressed',
  'aria-controls',
  'aria-haspopup',
];

/**
 * Quartz-entry `volt-button`: same public contract as the ng-primitives one. Quartz Headless has no
 * button primitive and a native `<button>` needs none, so the only engine work — the `data-hover` /
 * `data-press` / `data-focus-visible` hooks the variants key on — is Volt's own
 * (`injectVoltInteractions`), and `data-disabled` is written here.
 *
 * Renders a native `<button>` inside the `volt-button` host.
 *
 * The ARIA attributes most often written on a button — `aria-label`, `aria-labelledby`,
 * `aria-describedby`, `aria-expanded`, `aria-pressed`, `aria-controls`, `aria-haspopup` — are
 * inputs, applied to the native button and removed from the host. Bind them as `aria-expanded` /
 * `[aria-expanded]`, not `[attr.aria-expanded]` (that targets the host).
 *
 * For links styled as buttons, or full control of every attribute, use `voltButton` on the native
 * element instead: `<a voltButton routerLink="/docs">`.
 *
 * `class` styles the native button. For 1.x compatibility Angular also leaves a static `class` on
 * the host, where layout utilities such as `ml-auto` or `w-full` keep working. The host is
 * `inline-flex`, the button's own box, so an overlay anchored to it is placed against the button.
 */
@Component({
  selector: 'volt-button',
  template: `
    <button
      #native
      [type]="type()"
      [disabled]="disabled()"
      [attr.data-disabled]="disabled() ? '' : null"
      [class]="classes()"
      [attr.data-variant]="variant()"
      [attr.data-size]="size()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-labelledby]="ariaLabelledby() || null"
      [attr.aria-describedby]="ariaDescribedby() || null"
      [attr.aria-expanded]="ariaExpanded()"
      [attr.aria-pressed]="ariaPressed()"
      [attr.aria-controls]="ariaControls() || null"
      [attr.aria-haspopup]="ariaHaspopup()"
    >
      <ng-content select="[slot=leading]" />
      <ng-content />
      <ng-content select="[slot=trailing]" />
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The host is the box an overlay directive on it (tooltip, popover, dropdown menu) measures. An
  // inline host measures the line box, not the button: `inline-flex` makes it exactly the button's
  // box while staying inline-level and keeping the button's baseline. The rule is in the theme
  // stylesheet (`themes/tokens.css`, `components` layer), not here: a component style cannot know
  // where the application's layer order is declared, and the two engines' buttons must render the
  // same attributes. A utility on the host (`hidden`, `block`, `w-full`) still wins.
})
export class VoltButton {
  readonly variant = input<ButtonVariants['variant']>('solid');
  readonly size = input<ButtonVariants['size']>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly class = input<string>('');
  /** @deprecated Use `class` — both are merged into the native button. Kept for 1.x. */
  readonly customClass = input<string>('');

  readonly ariaLabel = input<string | null | undefined>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null | undefined>(undefined, {
    alias: 'aria-labelledby',
  });
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  readonly ariaExpanded = input<string | null, AriaValue>(null, {
    alias: 'aria-expanded',
    transform: toAriaString,
  });
  readonly ariaPressed = input<string | null, AriaValue>(null, {
    alias: 'aria-pressed',
    transform: toAriaString,
  });
  readonly ariaControls = input<string | null | undefined>(undefined, { alias: 'aria-controls' });
  readonly ariaHaspopup = input<string | null, AriaValue>(null, {
    alias: 'aria-haspopup',
    transform: toAriaString,
  });

  protected readonly classes = computed(() =>
    cn(
      buttonVariants({ variant: this.variant(), size: this.size() }),
      this.class(),
      this.customClass()
    )
  );

  private readonly native = viewChild.required<ElementRef<HTMLButtonElement>>('native');

  constructor() {
    forwardAttributesFromHost(...FORWARDED_ARIA);
    warnOnFocusableHost(
      'volt-button',
      'For navigation use <a voltButton routerLink="…">; otherwise remove tabindex from <volt-button>.'
    );
    injectVoltInteractions({
      hover: true,
      press: true,
      focusVisible: true,
      disabled: this.disabled,
      element: () => this.native().nativeElement,
    });
  }
}
