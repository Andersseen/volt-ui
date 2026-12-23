import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  model,
  signal,
  ElementRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgpCheckbox } from 'ng-primitives/checkbox';
import { injectFormControlState } from '../../form-control-state';
import { forwardAttributesFromHost, forwardDescribedBy } from '../../host-forwarding';
import { injectFormFieldState } from 'ng-primitives/form-field';
import { injectVoltId } from '../../volt-ids';
import { VoltControlStatus } from '../../ngp-control-status';

@Component({
  selector: 'volt-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltControlStatus, NgpCheckbox],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltCheckbox),
      multi: true,
    },
  ],
  template: `
    <button
      #control
      ngpCheckbox
      type="button"
      [id]="id()"
      [ngpCheckboxChecked]="checked()"
      [ngpCheckboxIndeterminate]="indeterminate()"
      [ngpCheckboxDisabled]="isDisabled()"
      [ngpCheckboxRequired]="required()"
      [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || null"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      (ngpCheckboxCheckedChange)="onCheckedChange($event)"
      (ngpCheckboxIndeterminateChange)="onIndeterminateChange($event)"
      (blur)="onTouched()"
      class="peer flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border-(length:--volt-control-border-width) border-primary ring-offset-background focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) disabled:cursor-not-allowed disabled:opacity-50 data-[checked]:bg-primary data-[checked]:text-primary-foreground data-[indeterminate]:bg-primary data-[indeterminate]:text-primary-foreground"
    >
      @if (indeterminate()) {
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="h-3 w-3"
          aria-hidden="true"
        >
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
      } @else if (checked()) {
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="h-3 w-3"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      }
    </button>
  `,
})
export class VoltCheckbox implements ControlValueAccessor {
  protected readonly formControlState = injectFormControlState();

  readonly id = input(injectVoltId('volt-checkbox'));
  /** Accessible name for a checkbox without a visible `<label>`. */
  readonly ariaLabel = input('');
  /** Same as `ariaLabel`, for the attribute spelling consumers write naturally. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- mirrors VoltSwitch: `ariaLabel` owns the camelCase name
  readonly ariaLabelAttribute = input<string | undefined>(undefined, { alias: 'aria-label' });
  /**
   * Ids of elements that describe the control, applied to the native element. Inside a
   * `volt-form-field` they are added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  readonly checked = model(false);
  readonly indeterminate = model(false);
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly control = viewChild.required<ElementRef<HTMLElement>>('control');
  private readonly controlDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // Both belong to the native button; a copy on the host would duplicate them.
    forwardAttributesFromHost('id', 'aria-label');
    const formField = injectFormFieldState({ optional: true });
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.control().nativeElement,
      () => formField()
    );
  }

  protected onCheckedChange(value: boolean): void {
    this.checked.set(value);
    this.onChange(value);
  }

  protected onIndeterminateChange(value: boolean): void {
    // model() emits `indeterminateChange` itself; a second output of that name is an error in Angular 22.
    this.indeterminate.set(value);
  }

  writeValue(value: boolean | null | undefined): void {
    const next = !!value;
    // A write that changes the value resolves a mixed state. Writing the value the checkbox already
    // has — the forms setup write, a "select all" parent re-syncing — leaves the consumer's
    // `indeterminate` binding alone; clearing it there wiped a bound mixed state that the parent's
    // unchanged binding would never send again.
    if (next !== this.checked()) {
      this.checked.set(next);
      this.indeterminate.set(false);
    }
  }

  registerOnChange(fn: (value: boolean) => void): void {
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
