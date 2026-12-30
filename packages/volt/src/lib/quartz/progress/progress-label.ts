import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { VoltProgress } from './progress';

/* Quartz-entry label: names its progress bar (`aria-labelledby`) while it exists. */
@Component({
  selector: 'volt-progress-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id()',
    '[attr.data-progressing]': 'progress.flags().progressing',
    '[attr.data-indeterminate]': 'progress.flags().indeterminate',
    '[attr.data-complete]': 'progress.flags().complete',
  },
  template: `<ng-content />`,
})
export class VoltProgressLabel {
  protected readonly progress = inject(VoltProgress);

  readonly id = input<string>(injectVoltId('volt-progress-label'));
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'col-start-1 row-start-1 mb-1.5 block min-w-0 text-sm font-medium text-foreground',
      this.class()
    )
  );

  constructor() {
    let current: string | undefined;
    effect(() => {
      current = this.id();
      this.progress.labelId.set(current);
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.progress.labelId() === current) this.progress.labelId.set(undefined);
    });
  }
}
