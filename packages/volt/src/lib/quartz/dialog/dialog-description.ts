import { Directive, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_DIALOG_INSTANCE } from './dialog-service';

/* Quartz-entry dialog description: its id describes the dialog (`aria-describedby`). */
@Directive({
  selector: '[voltDialogDescription]',
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id() || dialog?.descriptionId || null',
  },
})
export class VoltDialogDescription {
  readonly class = input<string>('');
  readonly id = input<string>('');

  protected readonly dialog = inject(VOLT_DIALOG_INSTANCE, { optional: true });

  protected readonly classes = injectHostClasses(() =>
    cn('text-sm text-muted-foreground', this.class())
  );
}
