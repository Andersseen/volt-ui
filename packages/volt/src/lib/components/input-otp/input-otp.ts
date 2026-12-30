import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgpInputOtpInput, ngpInputOtp, provideInputOtpState } from 'ng-primitives/input-otp';
import { VoltInputOtpSlot } from './input-otp-slot';
import { injectFormControlState } from '../../form-control-state';
import { forwardAttributesFromHost, forwardDescribedBy } from '../../host-forwarding';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-input-otp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    provideInputOtpState(),
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltInputOtp),
      multi: true,
    },
  ],
  // NgpInputOtpInput is what connects the hidden input to the primitive's state.
  // Without it in imports, `ngpInputOtpInput` below is an inert attribute: the input
  // still accepts text but no slot ever fills.
  imports: [NgpInputOtpInput, VoltInputOtpSlot],
  host: {
    '[class]': 'classes()',
    '[attr.aria-invalid]': 'formControlState.invalid() ? "true" : null',
    '[attr.aria-disabled]': 'isDisabled()',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '(focusout)': 'onTouched()',
  },
  template: `
    <input
      #control
      ngpInputOtpInput
      [disabled]="isDisabled()"
      [attr.id]="id() || null"
      [attr.aria-label]="name() || null"
      [attr.aria-labelledby]="ariaLabelledby() || null"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      class="sr-only"
    />
    @for (slot of slots(); track $index) {
      <volt-input-otp-slot />
    }
  `,
})
export class VoltInputOtp implements ControlValueAccessor {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('flex items-center gap-stack', this.class())
  );

  protected readonly formControlState = injectFormControlState();

  readonly value = model<string>('');
  readonly complete = output<string>();
  readonly length = input<number, unknown>(6, { transform: numberAttribute });
  readonly pattern = input<string>('[0-9]');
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

  private readonly control = viewChild.required<ElementRef<HTMLInputElement>>('control');

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    forwardAttributesFromHost('id', 'aria-label', 'aria-labelledby');
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.control().nativeElement,
      () => null
    );
    afterRenderEffect({
      read: () => {
        this.id();
        this.labelled.set((this.control().nativeElement.labels?.length ?? 0) > 0);
      },
    });
    // Driven through the primitive's function form rather than the NgpInputOtp host directive:
    // upstream state is read-only and fed by inputs, so a host directive can only receive what
    // a consumer binds — never Volt's own defaults ('○' placeholder, numeric input mode).
    // The primitive follows the `value` model and reports typing back through `onValueChange`,
    // so `[(value)]` emits once per change and the form is notified from the same place.
    ngpInputOtp({
      value: this.value,
      pattern: this.pattern,
      inputMode: this.inputMode,
      disabled: this.isDisabled,
      placeholder: this.placeholder,
      onValueChange: value => {
        this.value.set(value);
        this.onChange(value);
      },
      onComplete: value => this.complete.emit(value),
    });
  }

  protected readonly slots = () =>
    Array.from({ length: this.length() }, (_, i) => ({
      index: i,
      placeholder: this.placeholder(),
    }));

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
