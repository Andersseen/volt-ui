import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_CALENDAR, VOLT_CALENDAR_DAY } from './calendar-context';

/*
 * Quartz-entry gridcell: `role="gridcell"` with `aria-selected` / `aria-disabled` for its day, plus
 * Volt's own `data-*` hooks (`data-today`, `data-selected`, `data-outside-month`, `data-disabled`,
 * `data-range-start`, `data-range-end`, `data-range-between`); `data-qz-*` is never styled.
 */
@Component({
  selector: 'volt-date-picker-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'gridcell',
    '[class]': 'classes()',
    '[attr.aria-selected]': 'day() ? (day()!.selected ? "true" : "false") : null',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.data-today]': 'day()?.today ? "" : null',
    '[attr.data-selected]': 'day()?.selected ? "" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-outside-month]': 'day() && !day()!.inCurrentMonth ? "" : null',
  },
  template: `<ng-content />`,
})
export class VoltDatePickerCell {
  readonly class = input<string>('');

  private readonly source = inject(VOLT_CALENDAR_DAY, { optional: true });
  private readonly calendar = inject(VOLT_CALENDAR, { optional: true });

  protected readonly day = computed(() => this.source?.() ?? null);
  protected readonly disabled = computed(
    () => !!(this.day()?.disabled || this.calendar?.isDisabled())
  );

  protected readonly classes = injectHostClasses(() =>
    cn('relative size-control-dense p-0 text-center text-sm', this.class())
  );
}
