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
import { SwitchDirective } from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
import { forwardAttributesFromHost, forwardDescribedBy } from '../../host-forwarding';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';
import { injectVoltId } from '../../volt-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/* Quartz Headless backend for `volt-switch`; same public contract as the ng-primitives one. */
@Component({
  selector: 'volt-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SwitchDirective],
  host: {
    '[class]': 'classes()',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltSwitch),
      multi: true,
    },
  ],
  template: `
    <button
      #control
      qzSwitch
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [id]="id()"
      [checked]="checked()"
      [disabled]="isDisabled()"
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
      [attr.data-disabled]="isDisabled() ? '' : statusHooks()['data-disabled']"
      (checkedChangeCommitted)="onCommitted($event)"
      (blur)="onTouched()"
      class="relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-pill border-(length:--volt-control-border-width) border-input bg-input p-0 transition-colors duration-150 ease-in-out focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[checked]:border-primary data-[checked]:bg-primary"
    >
      <span
        [attr.data-checked]="checked() ? '' : null"
        [attr.data-disabled]="isDisabled() ? '' : null"
        class="pointer-events-none block h-5 w-5 translate-x-px rounded-pill bg-background shadow-sm ring-0 transition-transform duration-150 ease-in-out data-[checked]:translate-x-[calc(1.25rem-2*var(--volt-control-border-width)-1px)]"
      ></span>
    </button>
  `,
})
export class VoltSwitch implements ControlValueAccessor {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('inline-flex', this.class()));

  protected readonly formControlState = injectFormControlState();

  readonly id = input(injectVoltId('volt-switch'));
  readonly ariaLabel = input('');
  /** Same as `ariaLabel`, for the attribute spelling consumers write naturally. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- `ariaLabel` (1.0) already owns the camelCase name
  readonly ariaLabelAttribute = input<string | undefined>(undefined, { alias: 'aria-label' });
  /**
   * Ids of elements that describe the control, applied to the native element. Inside a
   * `volt-form-field` they are added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  readonly checked = model(false);
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly control = viewChild.required<ElementRef<HTMLElement>>('control');
  /** Registration with the surrounding `volt-form-field`: labels, descriptions, Forms status. */
  protected readonly formControl = injectVoltFormControl(() => this.id());
  protected readonly statusHooks = computed(() => statusAttributes(this.formControl.status()));

  private readonly controlDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // Both belong to the native switch button, not the host.
    forwardAttributesFromHost('id', 'aria-label');
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.control().nativeElement,
      () => this.formControl.field
    );
  }

  protected onCommitted(value: boolean): void {
    this.checked.set(value);
    this.onChange(value);
  }

  writeValue(value: boolean | null | undefined): void {
    this.checked.set(!!value);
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
