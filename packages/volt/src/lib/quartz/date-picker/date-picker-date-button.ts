import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';
import { CalendarDateButtonDirective } from '@quartz-headless/primitives';
import { cn } from '../../utils';
import { VOLT_CALENDAR, VOLT_CALENDAR_DAY } from './calendar-context';

/*
 * Quartz-entry day button. Quartz's `CalendarDateButtonDirective` is a native `<button>` (roving
 * tabindex, arrows, Home / End, PageUp / PageDown, click and Enter / Space, hover preview), so the
 * element that is focused and announced is a real button inside this element, which draws nothing
 * itself. Volt writes the styling hooks (`data-today`, `data-selected`, `data-outside-month`,
 * `data-disabled`, `data-range-*`) on that button.
 */
@Component({
  selector: 'volt-date-picker-date-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalendarDateButtonDirective],
  host: {
    class: 'contents',
    // The accessible name belongs to the inner button.
    '[attr.aria-label]': 'null',
    // The same hooks as the ng-primitives host, so a consumer styles or queries either engine alike.
    '[attr.data-today]': "day()?.today ? '' : null",
    '[attr.data-selected]': "day()?.selected ? '' : null",
    '[attr.data-outside-month]': "day() && !day()!.inCurrentMonth ? '' : null",
    '[attr.data-disabled]': "disabled() ? '' : null",
    '[attr.data-range-start]': "day()?.rangeStart ? '' : null",
    '[attr.data-range-end]': "day()?.rangeEnd ? '' : null",
    '[attr.data-range-between]':
      "day()?.inRange && !day()!.rangeStart && !day()!.rangeEnd ? '' : null",
  },
  template: `
    @if (day(); as day) {
      <button
        [qzCalendarDateButton]="day"
        [locale]="locale"
        [dateLabel]="label"
        [class]="classes()"
        [attr.data-today]="day.today ? '' : null"
        [attr.data-selected]="day.selected ? '' : null"
        [attr.data-outside-month]="day.inCurrentMonth ? null : ''"
        [attr.data-disabled]="disabled() ? '' : null"
        [attr.data-range-start]="day.rangeStart ? '' : null"
        [attr.data-range-end]="day.rangeEnd ? '' : null"
        [attr.data-range-between]="day.inRange && !day.rangeStart && !day.rangeEnd ? '' : null"
      >
        <ng-content />
      </button>
    }
  `,
})
export class VoltDatePickerDateButton {
  readonly class = input<string>('');

  /**
   * The day's accessible name. Defaults to the full date in the app's `LOCALE_ID` ("Wednesday,
   * July 15, 2026"), because the visible text — the day number — names no month or year.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  private readonly source = inject(VOLT_CALENDAR_DAY, { optional: true });
  private readonly calendar = inject(VOLT_CALENDAR, { optional: true });
  protected readonly locale = inject(LOCALE_ID);

  protected readonly day = computed(() => this.source?.() ?? null);
  protected readonly disabled = computed(
    () => !!(this.day()?.disabled || this.calendar?.isDisabled())
  );

  protected readonly label = (date: Date, locale: string): string =>
    this.ariaLabel() || new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date);

  /**
   * The calendar is drawn on `popover`; in dark palettes `accent` (= `muted`) and `popover` are nearly
   * the same lightness, so hover and the range body tint from `foreground` and `primary` instead.
   */
  protected readonly classes = computed(() =>
    cn(
      'inline-flex size-control-dense cursor-pointer select-none items-center justify-center rounded-sm text-sm transition-colors motion-reduce:transition-none hover:bg-foreground/10 focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring data-[today]:font-semibold data-[selected]:bg-primary data-[selected]:text-primary-foreground data-[outside-month]:text-muted-foreground data-[disabled]:pointer-events-none data-[disabled]:cursor-default data-[disabled]:opacity-40 data-[range-between]:bg-primary/15 data-[range-between]:text-foreground data-[range-between]:hover:bg-primary/25 data-[range-start]:rounded-e-none data-[range-end]:rounded-s-none data-[range-start]:data-[range-end]:rounded-sm',
      this.class()
    )
  );
}
