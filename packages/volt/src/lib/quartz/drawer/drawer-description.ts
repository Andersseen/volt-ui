import { Directive, computed, inject, input } from '@angular/core';
import { cn } from '../../utils';
import { VOLT_DIALOG_INSTANCE } from '../dialog/dialog-service';

/* Quartz-entry drawer description: its id describes the drawer (`aria-describedby`). */
@Directive({
  selector: '[voltDrawerDescription]',
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id() || dialog?.descriptionId || null',
  },
})
export class VoltDrawerDescription {
  readonly class = input<string>('');
  readonly id = input<string>('');

  protected readonly dialog = inject(VOLT_DIALOG_INSTANCE, { optional: true });

  protected readonly classes = computed(() => cn('text-sm text-muted-foreground', this.class()));
}
