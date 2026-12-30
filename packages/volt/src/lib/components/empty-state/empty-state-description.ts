import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-empty-state-description',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltEmptyStateDescription {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('block text-pretty text-sm text-muted-foreground [&_p]:leading-relaxed', this.class())
  );
}
