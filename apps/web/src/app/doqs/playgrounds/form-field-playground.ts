import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { BackendDemo } from '../../components/demo/backend-demo';
import { DEMO_CONTEXT } from '../../components/demo/demo-context';
import { FormFieldPlaygroundStage } from './form-field-playground.stage';

/**
 * A real `FormControl` behind a form field. `required` adds or removes the validator; the error is
 * rendered once the control is touched, which is when it is announced. The control lives here, so
 * it survives the stage being swapped for the other headless backend's.
 */
@Component({
  selector: 'app-form-field-playground',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  providers: [{ provide: DEMO_CONTEXT, useExisting: forwardRef(() => FormFieldPlayground) }],
  template: `<app-backend-demo name="form-field-playground.stage" [host]="stage" />`,
})
export class FormFieldPlayground {
  readonly label = input('Work email');
  readonly hint = input('We only use it for account updates.');
  readonly error = input('Enter a valid email address.');
  readonly required = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly statusChange = output<string>();
  readonly touchedChange = output<boolean>();

  readonly control = new FormControl('', { nonNullable: true });
  readonly status = signal('VALID');
  readonly touched = signal(false);

  protected readonly stage = FormFieldPlaygroundStage;

  constructor() {
    effect(() => {
      const validators = this.required()
        ? [Validators.required, Validators.email]
        : [Validators.email];
      this.control.setValidators(validators);
      this.control.updateValueAndValidity();
    });
    effect(() => (this.disabled() ? this.control.disable() : this.control.enable()));

    const subscription = this.control.events.subscribe(() => {
      if (this.status() !== this.control.status) {
        this.status.set(this.control.status);
        this.statusChange.emit(this.control.status);
      }
      if (this.touched() !== this.control.touched) {
        this.touched.set(this.control.touched);
        this.touchedChange.emit(this.control.touched);
      }
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }
}
