import { Directive, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_DIALOG_INSTANCE } from '../dialog/dialog-service';

/* Quartz-entry drawer title: its id names the drawer (`aria-labelledby` on Quartz's panel). */
@Directive({
  selector: '[voltDrawerTitle]',
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id() || dialog?.titleId || null',
  },
})
export class VoltDrawerTitle {
  readonly class = input<string>('');
  readonly id = input<string>('');

  protected readonly dialog = inject(VOLT_DIALOG_INSTANCE, { optional: true });

  protected readonly classes = injectHostClasses(() =>
    cn('text-lg font-semibold leading-none tracking-tight', this.class())
  );
}
