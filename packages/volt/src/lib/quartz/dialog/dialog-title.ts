import { Directive, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_DIALOG_INSTANCE } from './dialog-service';

/* Quartz-entry dialog title: its id names the dialog (`aria-labelledby` on Quartz's panel). */
@Directive({
  selector: '[voltDialogTitle]',
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id() || dialog?.titleId || null',
  },
})
export class VoltDialogTitle {
  readonly class = input<string>('');
  readonly id = input<string>('');

  protected readonly dialog = inject(VOLT_DIALOG_INSTANCE, { optional: true });

  protected readonly classes = injectHostClasses(() =>
    cn('text-lg font-semibold leading-none tracking-tight', this.class())
  );
}
