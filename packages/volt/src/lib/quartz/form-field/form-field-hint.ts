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

/** Field description, referenced by the control's `aria-describedby`. `class` styles the text. */
@Component({
  selector: 'volt-hint',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      [id]="hintId"
      [class]="classes()"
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
export class VoltHint {
  readonly class = input<string>('');

  protected readonly classes = computed(() => cn('text-sm text-muted-foreground', this.class()));

  private readonly formField = injectVoltFormField();
  protected readonly hintId = injectVoltId('volt-hint');
  protected readonly status = computed(() => statusAttributes(this.formField?.status() ?? null));

  constructor() {
    forwardClassFromHost();
    const field = this.formField;
    if (field) {
      effect(() => untracked(() => field.addDescription(this.hintId)));
      inject(DestroyRef).onDestroy(() => field.removeDescription(this.hintId));
    }
  }
}
