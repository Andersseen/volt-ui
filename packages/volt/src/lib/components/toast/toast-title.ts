import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-toast-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltToastTitle {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('text-sm font-semibold text-foreground', this.class())
  );
}
