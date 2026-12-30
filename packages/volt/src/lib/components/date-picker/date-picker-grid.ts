import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpDatePickerGrid } from 'ng-primitives/date-picker';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-date-picker-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpDatePickerGrid],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDatePickerGrid {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('grid select-none gap-1', this.class()));
}
