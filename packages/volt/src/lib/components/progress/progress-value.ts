import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpProgressValue } from 'ng-primitives/progress';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-progress-value',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpProgressValue],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltProgressValue {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'col-start-2 row-start-1 mb-1.5 block text-right text-sm tabular-nums text-muted-foreground',
      this.class()
    )
  );
}
