import {
  booleanAttribute,
  computed,
  Directive,
  input,
  type AfterContentChecked,
} from '@angular/core';
import { injectReplacementCheck } from '../../form-control-state';
import { injectVoltInteractions } from '../../interactions';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';

/*
 * Quartz-entry `select[voltNativeSelect]`: same contract as the ng-primitives one. A native
 * `<select>` needs no headless engine; it registers with the Quartz entry's `volt-form-field` (label,
 * descriptions, Forms status) and is disabled by its input or by its Forms control.
 */
@Directive({
  selector: 'select[voltNativeSelect]',
  standalone: true,
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'controlId()',
    '[attr.disabled]': "isDisabled() ? '' : null",
    '[attr.aria-labelledby]': 'formControl.labelledBy()',
    '[attr.aria-describedby]': 'formControl.describedBy()',
    '[attr.aria-invalid]':
      "formControl.status().invalid && formControl.status().touched ? 'true' : null",
    '[attr.data-invalid]': "status()['data-invalid']",
    '[attr.data-valid]': "status()['data-valid']",
    '[attr.data-touched]': "status()['data-touched']",
    '[attr.data-pristine]': "status()['data-pristine']",
    '[attr.data-dirty]': "status()['data-dirty']",
    '[attr.data-pending]': "status()['data-pending']",
    '[attr.data-disabled]': "isDisabled() ? '' : null",
  },
})
export class VoltNativeSelect implements AfterContentChecked {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly class = input<string>('');
  /** The element's id; generated when omitted, so `<volt-label>` and `<label for>` can name it. */
  readonly id = input<string>('');

  private readonly generatedId = injectVoltId('volt-native-select');
  protected readonly controlId = computed(() => this.id() || this.generatedId);
  protected readonly formControl = injectVoltFormControl(() => this.controlId());
  private readonly checkReplacement = injectReplacementCheck(this.formControl.directive);
  protected readonly status = computed(() => statusAttributes(this.formControl.status()));
  protected readonly isDisabled = computed(
    () => this.disabled() || !!this.formControl.status().disabled
  );

  protected readonly classes = injectHostClasses(() =>
    cn(
      'flex h-control-md w-full cursor-pointer rounded-md border-(length:--volt-control-border-width) border-input bg-background px-inset-sm py-2 text-sm text-foreground transition-colors focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      this.class()
    )
  );

  constructor() {
    injectVoltInteractions({
      hover: true,
      press: true,
      focusVisible: true,
      disabled: this.isDisabled,
    });
  }

  ngAfterContentChecked(): void {
    this.checkReplacement();
  }
}
