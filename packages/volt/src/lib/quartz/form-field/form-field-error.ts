import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { forwardClassFromHost } from '../../host-forwarding';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { injectVoltFormField, statusAttributes } from './form-field-state';

/**
 * Validation message. It is an alert, so a screen reader announces it when it is *inserted*: render it
 * once the field has been left or the form submitted (`@if (control.touched && control.invalid)`),
 * not on every keystroke. While it is rendered and its validator fails, the field's control lists it
 * in `aria-describedby`. `class` styles the text.
 *
 * Without Angular Forms — a field validated with signals, `<volt-input [state]="…">` — nothing reports a
 * failing validator, so being rendered is the signal: the message describes the control for as long as
 * it is in the DOM. (Quartz entry; same contract as the ng-primitives one.)
 */
@Component({
  selector: 'volt-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      role="alert"
      aria-live="assertive"
      [id]="errorId"
      [class]="classes()"
      [attr.data-validator]="failing() ? 'fail' : 'pass'"
      [attr.data-invalid]="status()['data-invalid']"
      [attr.data-valid]="status()['data-valid']"
      [attr.data-touched]="status()['data-touched']"
      [attr.data-pristine]="status()['data-pristine']"
      [attr.data-dirty]="status()['data-dirty']"
      [attr.data-pending]="status()['data-pending']"
      [attr.data-disabled]="status()['data-disabled']"
    >
      <ng-content />
    </span>
  `,
})
export class VoltError {
  readonly class = input<string>('');

  protected readonly classes = computed(() => cn('text-error text-sm font-medium', this.class()));

  private readonly formField = injectVoltFormField();
  protected readonly errorId = injectVoltId('volt-error');
  protected readonly status = computed(() => statusAttributes(this.formField?.status() ?? null));
  /** A validator of the field's control fails. */
  protected readonly failing = computed(() => (this.formField?.errors().length ?? 0) > 0);

  constructor() {
    forwardClassFromHost();
    const field = this.formField;
    if (!field) return;
    // Described while a validator fails — or, without Forms (`invalid` is null), while rendered.
    effect(onCleanup => {
      if (field.invalid() === null || this.failing()) {
        untracked(() => field.addDescription(this.errorId));
        onCleanup(() => untracked(() => field.removeDescription(this.errorId)));
      }
    });
    inject(DestroyRef).onDestroy(() => field.removeDescription(this.errorId));
  }
}
