import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-toast-description',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltToastDescription {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('text-sm text-muted-foreground', this.class())
  );
}
