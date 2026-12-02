import {
  booleanAttribute,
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
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { InputOtpComponent } from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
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
      [ariaLabel]="ariaLabel()"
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

  protected readonly classes = computed(() => cn('flex items-center gap-stack', this.class()));

  protected readonly formControlState = injectFormControlState();

  readonly value = model<string>('');
  readonly complete = output<string>();
  readonly length = input<number, unknown>(6, { transform: numberAttribute });
  readonly pattern = input<string>(DEFAULT_PATTERN);
  readonly inputMode = input<'numeric' | 'text' | 'decimal' | 'tel' | 'search' | 'email' | 'url'>(
    'numeric'
  );
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>('One-time password');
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
    const input = this.host.nativeElement.querySelector<HTMLInputElement>('input.qz-otp-input');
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
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.controlDisabled.set(isDisabled);
  }
}
