import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  LOCALE_ID,
  model,
  signal,
  untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DatePickerDirective } from '@quartz-headless/primitives';
import type { VoltDatePickerFirstDayOfWeek } from '../../components/date-picker/first-day-of-week';
import { sameDay } from '../../components/date-picker/same-day';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_CALENDAR, type VoltCalendar } from './calendar-context';

export type { VoltDatePickerFirstDayOfWeek };

/*
 * Quartz Headless backend for `volt-date-picker`. Quartz's `DatePickerDirective` owns the month grid
 * (six weeks of local civil dates at noon, so a day never shifts across a daylight-saving change or
 * a UTC conversion), the roving-focus keyboard (arrows, Home / End, PageUp / PageDown, Shift for
 * years), min / max / `dateDisabled`, and month navigation. Volt keeps the public contract:
 * `date` and `focusedDate` models, `firstDayOfWeek` 1–7 with Sunday as 7 (Quartz counts 0–6 from
 * Sunday, so `% 7`), `undefined` (not `null`) for "no date", and the ControlValueAccessor; programmatic
 * writes never report a change.
 */
@Component({
  selector: 'volt-date-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltDatePicker),
      multi: true,
    },
    { provide: VOLT_CALENDAR, useExisting: forwardRef(() => VoltDatePicker) },
  ],
  hostDirectives: [DatePickerDirective],
  host: {
    '[class]': 'classes()',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `<ng-content />`,
})
export class VoltDatePicker implements ControlValueAccessor, VoltCalendar {
  private readonly quartz = inject(DatePickerDirective, { self: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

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
  readonly date = model<Date | undefined>();
  readonly focusedDate = model<Date | undefined>();

  readonly weeks = this.quartz.weeks;
  readonly isDisabled = this.quartz.isDisabled;

  private writtenByForm = false;
  private onChange: (value: Date | undefined) => void = () => {};
  private onTouched: () => void = () => {};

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
    // Volt: 1 = Monday … 7 = Sunday. Quartz: 0 = Sunday … 6 = Saturday.
    overrideQuartzInput(
      this.quartz,
      'firstDayOfWeek',
      computed(() => this.firstDayOfWeek() % 7)
    );
    overrideQuartzInput(this.quartz, 'locale', signal(inject(LOCALE_ID)));

    // Volt owns `date` and `focusedDate`; the template's default (`undefined`) must not erase what a
    // form control wrote first.
    let firstDate = true;
    effect(() => {
      const date = this.date();
      untracked(() => {
        if (!(firstDate && this.writtenByForm) && !sameDay(date, this.quartz.date())) {
          this.show(date);
        }
        firstDate = false;
      });
    });
    // `dateChangeCommitted` is the user's pick only; a programmatic write is silent.
    this.quartz.dateChangeCommitted.subscribe(value => {
      this.date.set(value);
      this.onChange(value);
    });

    effect(() => {
      const focused = this.focusedDate();
      untracked(() => {
        if (focused && !sameDay(focused, this.quartz.focusedDate())) this.quartz.moveFocus(focused);
      });
    });
    // The first run only stays quiet about Quartz's own default (today, or the selected date); a month
    // the picker moved to during setup (an outside date) is news the parent's `[(focusedDate)]` needs.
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

  /**
   * Selects `date` without reporting it and brings its month into view: a date set from outside (a
   * form control, a parent) in another month would be selected but off screen.
   */
  private show(date: Date | null | undefined): void {
    this.quartz.writeFormValue(date);
    const month = this.quartz.month();
    if (
      date &&
      (date.getFullYear() !== month.getFullYear() || date.getMonth() !== month.getMonth())
    ) {
      this.quartz.moveFocus(date);
    }
  }

  /** Touched means focus left the whole calendar, not that it moved between its day buttons. */
  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.onTouched();
  }

  writeValue(value: Date | undefined | null): void {
    this.writtenByForm = true;
    this.show(value);
  }

  registerOnChange(fn: (value: Date | undefined) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.quartz.setFormDisabled(isDisabled);
  }
}
