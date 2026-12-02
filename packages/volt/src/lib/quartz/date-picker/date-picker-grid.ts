import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CalendarGridDirective } from '@quartz-headless/primitives';
import { cn } from '../../utils';

/*
 * Quartz-entry calendar grid: `role="grid"`, named after the month, with Quartz's pointer-leave
 * handling for the range preview. Same classes as the ng-primitives one.
 */
@Component({
  selector: 'volt-date-picker-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [CalendarGridDirective],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDatePickerGrid {
  readonly class = input<string>('');

  protected readonly classes = computed(() => cn('grid select-none gap-1', this.class()));
}
