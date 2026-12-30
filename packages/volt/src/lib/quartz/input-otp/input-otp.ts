import {
  booleanAttribute,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  isDevMode,
  model,
  numberAttribute,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { InputOtpComponent } from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
import { forwardAttributesFromHost, forwardDescribedBy } from '../../host-forwarding';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_INPUT_OTP_CONTEXT, type VoltInputOtpContext } from './input-otp-context';
import { VoltInputOtpSlot } from './input-otp-slot';

const DEFAULT_PATTERN = '[0-9]';

/*
 * Quartz Headless backend for `volt-input-otp`: same public contract as the ng-primitives one.
 * `InputOtpComponent` is a component with its own template (it cannot be a host directive): it
 * owns the one real `<input>` (typing, paste, IME composition, `autocomplete="one-time-code"`,
 * filtering by the pattern, truncation to `length`) and reports the value and the caret. Volt
 * renders its own styled cells from that state and hides Quartz's unstyleable ones. The
 * `pattern` string of Volt's contract is compiled to the per-character `RegExp` Quartz expects.
 */
@Component({
  selector: 'volt-input-otp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltInputOtp),
      multi: true,
    },
    { provide: VOLT_INPUT_OTP_CONTEXT, useExisting: forwardRef(() => VoltInputOtp) },
  ],
  imports: [InputOtpComponent, VoltInputOtpSlot],
  host: {
    '[class]': 'classes()',
    '[attr.aria-invalid]': 'formControlState.invalid() ? "true" : null',
    '[attr.aria-disabled]': 'isDisabled()',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'focused.set(false); onTouched()',
  },
  template: `
    <qz-input-otp
      class="contents [&_.qz-otp-input]:sr-only [&_.qz-otp-slots]:hidden"
      [length]="length()"
      [pattern]="expression()"
      [inputMode]="inputMode()"
      [disabled]="isDisabled()"
      [ariaLabel]="name() ?? ''"
      [labelledBy]="ariaLabelledby() ?? ''"
      [value]="value()"
      (valueChange)="onValue($event)"
      (completed)="complete.emit($event)"
    />
    @for (slot of slotList(); track $index) {
      <volt-input-otp-slot />
    }
  `,
})
export class VoltInputOtp implements ControlValueAccessor, VoltInputOtpContext {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly quartz = viewChild.required(InputOtpComponent);

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('flex items-center gap-stack', this.class())
  );

  protected readonly formControlState = injectFormControlState();

  readonly value = model<string>('');
  readonly complete = output<string>();
  readonly length = input<number, unknown>(6, { transform: numberAttribute });
  readonly pattern = input<string>(DEFAULT_PATTERN);
  readonly inputMode = input<'numeric' | 'text' | 'decimal' | 'tel' | 'search' | 'email' | 'url'>(
    'numeric'
  );
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Accessible name of the one real input. Without it (or the attributes below): "One-time password". */
  readonly ariaLabel = input<string>('');
  /** Same as `ariaLabel`, for the attribute spelling consumers write naturally. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- `ariaLabel` (1.0) already owns the camelCase name
  readonly ariaLabelAttribute = input<string | undefined>(undefined, { alias: 'aria-label' });
  /** Ids of the elements that name the input; wins over the label. */

  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  /** Ids of the elements that describe the input. */

  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  /**
   * `id` of the real input, so a `<label for>` reaches it. A label found there after render names
   * the input in place of the default "One-time password" (a label added later is not noticed).
   */
  readonly id = input<string>('');
  /** Whether a `<label for>` reaches the input; read after render, so false on the server. */
  private readonly labelled = signal(false);
  protected readonly name = computed(
    () =>
      this.ariaLabel() ||
      this.ariaLabelAttribute() ||
      (this.labelled() ? null : 'One-time password')
  );
  readonly placeholder = input<string>('○');

  private readonly controlDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  readonly focused = signal(false);
  protected readonly slotList = computed(() => Array.from({ length: this.slotCount() }));
  private readonly slotCount = computed(() => Math.max(1, Math.floor(this.length())));

  /** Volt's `pattern` is a string tested against each character; Quartz takes the `RegExp`. */
  protected readonly expression = computed(() => {
    const pattern = this.pattern();
    try {
      return new RegExp(pattern);
    } catch {
      if (isDevMode()) {
        console.warn(
          `[volt-input-otp] "${pattern}" is not a valid pattern; using ${DEFAULT_PATTERN}.`
        );
      }
      return new RegExp(DEFAULT_PATTERN);
    }
  });

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  /*
   * Quartz renders the input itself and exposes only its name, so the id and the invalid state are
   * written to it after render.
   */
  constructor() {
    forwardAttributesFromHost('id', 'aria-label', 'aria-labelledby');
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.nativeInput() ?? undefined,
      () => null
    );
    const renderer = inject(Renderer2);
    afterRenderEffect({
      write: () => {
        const id = this.id();
        const invalid = this.formControlState.invalid();
        const input = this.nativeInput();
        if (!input) return;
        if (id) renderer.setAttribute(input, 'id', id);
        else renderer.removeAttribute(input, 'id');
        // Quartz writes the name it is given; with none, the label must not compete with "".
        if (!this.name()) renderer.removeAttribute(input, 'aria-label');
        this.labelled.set((input.labels?.length ?? 0) > 0);
        if (invalid) renderer.setAttribute(input, 'aria-invalid', 'true');
        else renderer.removeAttribute(input, 'aria-invalid');
      },
    });
  }

  private nativeInput(): HTMLInputElement | null {
    return this.host.nativeElement.querySelector<HTMLInputElement>('input.qz-otp-input');
  }

  // VoltInputOtpContext — what the slots read
  readonly activeSlot = computed(() => this.quartz().activeSlot());
  private readonly slots = signal<readonly object[]>([]);

  register(slot: object): void {
    this.slots.update(current => [...current, slot]);
  }

  unregister(slot: object): void {
    this.slots.update(current => current.filter(item => item !== slot));
  }

  indexOf(slot: object): number {
    return this.slots().indexOf(slot);
  }

  focusAt(position: number): void {
    const input = this.nativeInput();
    if (!input) return;
    input.focus();
    input.setSelectionRange(position, position);
    this.quartz().activeSlot.set(Math.min(position, this.slotCount() - 1));
  }

  /**
   * Quartz's model changes for a typed or pasted value and when a shorter `length` truncates the
   * value: either way Volt's model and the form control must follow, once.
   */
  protected onValue(next: string): void {
    if (next === this.value()) return;
    this.value.set(next);
    this.onChange(next);
  }

  writeValue(value: string | null | undefined): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
    this.formControlState.rebind();
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.controlDisabled.set(isDisabled);
  }
}
