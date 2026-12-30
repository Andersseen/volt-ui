import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltProgress } from './progress';

/* Quartz-entry value text: hidden from assistive technology, which reads `aria-valuetext`. */
@Component({
  selector: 'volt-progress-value',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    'aria-hidden': 'true',
    '[attr.data-progressing]': 'progress.flags().progressing',
    '[attr.data-indeterminate]': 'progress.flags().indeterminate',
    '[attr.data-complete]': 'progress.flags().complete',
  },
  template: `<ng-content />`,
})
export class VoltProgressValue {
  protected readonly progress = inject(VoltProgress);

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'col-start-2 row-start-1 mb-1.5 block text-right text-sm tabular-nums text-muted-foreground',
      this.class()
    )
  );
}
