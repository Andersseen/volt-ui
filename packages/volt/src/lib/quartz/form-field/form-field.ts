import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { statusAttributes, VoltFormFieldState } from './form-field-state';

/*
 * Quartz-entry `volt-form-field`: same contract as the ng-primitives one — it wires its label, hint
 * and error to the control inside it, and reflects the control's Forms status as `data-*` hooks.
 * See `form-field-state.ts` for why the registry is Volt's own.
 */
@Component({
  selector: 'volt-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [VoltFormFieldState],
  host: {
    '[class]': 'classes()',
    '[attr.data-invalid]': "status()['data-invalid']",
    '[attr.data-valid]': "status()['data-valid']",
    '[attr.data-touched]': "status()['data-touched']",
    '[attr.data-pristine]': "status()['data-pristine']",
    '[attr.data-dirty]': "status()['data-dirty']",
    '[attr.data-pending]': "status()['data-pending']",
    '[attr.data-disabled]': "status()['data-disabled']",
  },
  template: `<ng-content />`,
})
export class VoltFormField {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('space-y-stack w-full block', this.class())
  );

  private readonly field = inject(VoltFormFieldState, { self: true });
  protected readonly status = computed(() => statusAttributes(this.field.status()));
}
