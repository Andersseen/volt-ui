import { InjectionToken, type Signal } from '@angular/core';
import type { CalendarDay } from '@quartz-headless/primitives';

/** What the calendar parts need from the picker around them (single date or range). */
export interface VoltCalendar {
  readonly weeks: Signal<readonly (readonly CalendarDay[])[]>;
  readonly isDisabled: Signal<boolean>;
}

export const VOLT_CALENDAR = new InjectionToken<VoltCalendar>('VOLT_CALENDAR');

/** The seven days of the week a row is showing; provided to everything inside `voltDatePickerRowRender`. */
export const VOLT_CALENDAR_WEEK = new InjectionToken<Signal<readonly CalendarDay[]>>(
  'VOLT_CALENDAR_WEEK'
);

/** The day a cell is showing; provided to everything inside `voltDatePickerCellRender`. */
export const VOLT_CALENDAR_DAY = new InjectionToken<Signal<CalendarDay>>('VOLT_CALENDAR_DAY');
