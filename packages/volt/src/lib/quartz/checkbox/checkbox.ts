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
import { CheckboxDirective } from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
import { forwardAttributesFromHost, forwardDescribedBy } from '../../host-forwarding';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';
import { injectVoltId } from '../../volt-ids';

/*
 * Quartz Headless backend for `volt-checkbox`. Public contract identical to the ng-primitives
 * one: Volt keeps `checked` and `indeterminate` as two models; Quartz folds them into one
 * `boolean | 'indeterminate'`, mapped at this boundary. Quartz only reports user activations
 * through `checkedChangeCommitted`, so programmatic writes never reach `onChange`.
 */
@Component({
  selector: 'volt-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CheckboxDirective],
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
      qzCheckbox
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [id]="id()"
      [checked]="state()"
      [disabled]="isDisabled()"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || null"
      [attr.aria-labelledby]="formControl.labelledBy()"
      [attr.aria-describedby]="formControl.describedBy()"
      [attr.data-invalid]="statusHooks()['data-invalid']"
      [attr.data-valid]="statusHooks()['data-valid']"
      [attr.data-touched]="statusHooks()['data-touched']"
      [attr.data-pristine]="statusHooks()['data-pristine']"
      [attr.data-dirty]="statusHooks()['data-dirty']"
      [attr.data-pending]="statusHooks()['data-pending']"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      [attr.data-checked]="checked() ? '' : null"
      [attr.data-indeterminate]="indeterminate() ? '' : null"
      [attr.data-disabled]="isDisabled() ? '' : statusHooks()['data-disabled']"
      (checkedChangeCommitted)="onCommitted($event)"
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
  /** Registration with the surrounding `volt-form-field`: labels, descriptions, Forms status. */
  protected readonly formControl = injectVoltFormControl(() => this.id());
  protected readonly statusHooks = computed(() => statusAttributes(this.formControl.status()));

  private readonly controlDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  /** Volt's two models folded into Quartz's single tri-state. */
  protected readonly state = computed<boolean | 'indeterminate'>(() =>
    this.indeterminate() ? 'indeterminate' : this.checked()
  );

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // Both belong to the native button; a copy on the host would duplicate them.
    forwardAttributesFromHost('id', 'aria-label');
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.control().nativeElement,
      () => this.formControl.field
    );
  }

  protected onCommitted(next: boolean | 'indeterminate'): void {
    // Activating a mixed checkbox resolves to checked, as it does with ng-primitives.
    const value = next === true;
    this.indeterminate.set(false);
    this.checked.set(value);
    this.onChange(value);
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
