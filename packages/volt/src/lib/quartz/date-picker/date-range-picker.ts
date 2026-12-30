import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  LOCALE_ID,
  model,
  signal,
  untracked,
} from '@angular/core';
import { DateRangePickerDirective } from '@quartz-headless/primitives';
import type { VoltDatePickerFirstDayOfWeek } from '../../components/date-picker/first-day-of-week';
import { sameDay } from '../../components/date-picker/same-day';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_CALENDAR, type VoltCalendar } from './calendar-context';

/*
 * Quartz Headless backend for `volt-date-range-picker`: `DateRangePickerDirective` owns the range
 * rules (a first pick sets the start and clears the end, a second pick commits a sorted range, the
 * pointer preview, no range across a blocked day) and the same grid and keyboard as the single picker.
 * Volt keeps `startDate`, `endDate` and `focusedDate` as models, `firstDayOfWeek` 1–7 and `undefined`
 * for "not set". Like the ng-primitives one it is not a form control.
 */
@Component({
  selector: 'volt-date-range-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: VOLT_CALENDAR, useExisting: forwardRef(() => VoltDateRangePicker) }],
  hostDirectives: [DateRangePickerDirective],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDateRangePicker implements VoltCalendar {
  private readonly quartz = inject(DateRangePickerDirective, { self: true });

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'grid w-fit gap-inset-sm rounded-md border-(length:--border-width) border-border bg-popover p-inset-sm text-popover-foreground shadow-sm',
      this.class()
    )
  );

  readonly min = input<Date>();
  readonly max = input<Date>();
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly dateDisabled = input<(date: Date) => boolean>(() => false);
  readonly firstDayOfWeek = input<VoltDatePickerFirstDayOfWeek>(7);
  readonly startDate = model<Date | undefined>();
  readonly endDate = model<Date | undefined>();
  readonly focusedDate = model<Date | undefined>();

  readonly weeks = this.quartz.weeks;
  readonly isDisabled = this.quartz.isDisabled;

  constructor() {
    overrideQuartzInput(
      this.quartz,
      'min',
      computed(() => this.min() ?? null)
    );
    overrideQuartzInput(
      this.quartz,
      'max',
      computed(() => this.max() ?? null)
    );
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
    overrideQuartzInput(this.quartz, 'dateDisabled', this.dateDisabled);
    overrideQuartzInput(
      this.quartz,
      'firstDayOfWeek',
      computed(() => this.firstDayOfWeek() % 7)
    );
    overrideQuartzInput(this.quartz, 'locale', signal(inject(LOCALE_ID)));

    // Volt owns the dates and mirrors them into Quartz silently; a user's pick comes back through
    // `rangeChangeCommitted`.
    effect(() => {
      const start = this.startDate();
      untracked(() => {
        if (!sameDay(start, this.quartz.start())) {
          this.quartz.writeFormValue({ start: start ?? null, end: this.quartz.end() });
          this.showMonthOf(start);
        }
      });
    });
    effect(() => {
      const end = this.endDate();
      untracked(() => {
        if (!sameDay(end, this.quartz.end())) {
          this.quartz.writeFormValue({ start: this.quartz.start(), end: end ?? null });
        }
      });
    });
    this.quartz.rangeChangeCommitted.subscribe(range => {
      this.startDate.set(range.start ?? undefined);
      this.endDate.set(range.end ?? undefined);
    });

    effect(() => {
      const focused = this.focusedDate();
      untracked(() => {
        if (focused && !sameDay(focused, this.quartz.focusedDate())) this.quartz.moveFocus(focused);
      });
    });
    const initialFocused = this.quartz.focused();
    let firstFocused = true;
    effect(() => {
      const focused = this.quartz.focusedDate();
      untracked(() => {
        const quiet = firstFocused && (!focused || sameDay(focused, initialFocused));
        if (focused && !quiet && !sameDay(focused, this.focusedDate()))
          this.focusedDate.set(focused);
        firstFocused = false;
      });
    });
  }

  /** A start date set from outside in another month would be selected but off screen. */
  private showMonthOf(date: Date | undefined): void {
    const month = this.quartz.month();
    if (
      date &&
      (date.getFullYear() !== month.getFullYear() || date.getMonth() !== month.getMonth())
    ) {
      this.quartz.moveFocus(date);
    }
  }
}
