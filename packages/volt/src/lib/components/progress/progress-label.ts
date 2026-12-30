import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpProgressLabel } from 'ng-primitives/progress';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-progress-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: NgpProgressLabel,
      inputs: ['id'],
    },
  ],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltProgressLabel {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'col-start-1 row-start-1 mb-1.5 block min-w-0 text-sm font-medium text-foreground',
      this.class()
    )
  );
}
