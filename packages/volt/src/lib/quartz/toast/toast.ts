import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { toastVariants, type ToastVariants } from '../../components/toast/variants';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry `volt-toast`: the same variants as the ng-primitives one. The container is already a
 * polite live region (`role="status"`), so only an error escalates, to `role="alert"`: one
 * announcement per notification.
 */
@Component({
  selector: 'volt-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.role]': 'variant() === "error" ? "alert" : null',
  },
  template: `<ng-content />`,
})
export class VoltToast {
  readonly variant = input<ToastVariants['variant']>('default');

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(toastVariants({ variant: this.variant() }), this.class())
  );
}
