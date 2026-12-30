import { booleanAttribute, Directive, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_DIALOG_INSTANCE } from '../dialog/dialog-service';

/* Quartz-entry drawer backdrop: a click on it dismisses the drawer (unless told not to). */
@Directive({
  selector: '[voltDrawerOverlay]',
  host: {
    'aria-hidden': 'true',
    '[class]': 'classes()',
    '[attr.data-exit]': "dialog?.exiting() ? '' : null",
    '(click)': 'onClick($event)',
  },
})
export class VoltDrawerOverlay {
  readonly class = input<string>('');
  readonly closeOnClick = input<boolean, unknown>(true, { transform: booleanAttribute });

  protected readonly dialog = inject(VOLT_DIALOG_INSTANCE, { optional: true });

  protected readonly classes = injectHostClasses(() =>
    cn(
      'fixed inset-0 bg-foreground/50 animate-in fade-in-0 data-[exit]:animate-out data-[exit]:fade-out-0 duration-200',
      this.class()
    )
  );

  protected onClick(event: MouseEvent): void {
    if (event.target !== event.currentTarget) return;
    if (this.closeOnClick() && this.dialog?.closeOnClick !== false) this.dialog?.dismiss();
  }
}
