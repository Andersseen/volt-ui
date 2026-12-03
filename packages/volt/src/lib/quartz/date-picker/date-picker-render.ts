import {
  type EmbeddedViewRef,
  Directive,
  effect,
  inject,
  Injector,
  Renderer2,
  signal,
  TemplateRef,
  untracked,
  ViewContainerRef,
  type WritableSignal,
} from '@angular/core';
import type { CalendarDay } from '@quartz-headless/primitives';
import { VOLT_CALENDAR, VOLT_CALENDAR_DAY, VOLT_CALENDAR_WEEK } from './calendar-context';

/** Template context of `*voltDatePickerRowRender`: the seven dates of the week. */
export interface VoltDatePickerRowContext {
  $implicit: Date[];
}

/** Template context of `*voltDatePickerCellRender="let day"`: the day's date. */
export interface VoltDatePickerCellContext {
  $implicit: Date;
}

interface Slot<T, C> {
  readonly view: EmbeddedViewRef<C>;
  readonly source: WritableSignal<T>;
}

/**
 * Repeats its element once per week of the month the calendar is showing (Quartz's calendar hands out
 * six weeks, not a template), the Quartz-entry counterpart of `*ngpDatePickerRowRender`. The rows
 * are created once and updated in place when the month, the selection or the hover preview changes,
 * so the focused day button and the pointer are never recreated under the user. The row element is
 * written `role="row"`.
 *
 * ```html
 * <div *voltDatePickerRowRender class="grid grid-cols-7">
 *   <volt-date-picker-cell *voltDatePickerCellRender="let day">…</volt-date-picker-cell>
 * </div>
 * ```
 */
@Directive({ selector: '[voltDatePickerRowRender]' })
export class VoltDatePickerRowRender {
  private readonly template = inject<TemplateRef<VoltDatePickerRowContext>>(TemplateRef);
  private readonly container = inject(ViewContainerRef);
  private readonly calendar = inject(VOLT_CALENDAR);
  private readonly injector = inject(Injector);
  private readonly renderer = inject(Renderer2);
  private readonly slots: Slot<readonly CalendarDay[], VoltDatePickerRowContext>[] = [];

  constructor() {
    effect(() => {
      const weeks = this.calendar.weeks();
      untracked(() => this.sync(weeks));
    });
  }

  private sync(weeks: readonly (readonly CalendarDay[])[]): void {
    while (this.slots.length > weeks.length) this.slots.pop()?.view.destroy();
    weeks.forEach((week, index) => {
      let slot = this.slots[index];
      if (!slot) {
        const source = signal<readonly CalendarDay[]>(week);
        const view = this.container.createEmbeddedView(
          this.template,
          { $implicit: dates(week) },
          {
            injector: Injector.create({
              parent: this.injector,
              providers: [{ provide: VOLT_CALENDAR_WEEK, useValue: source.asReadonly() }],
            }),
          }
        );
        for (const node of view.rootNodes) {
          if (node instanceof Element) this.renderer.setAttribute(node, 'role', 'row');
        }
        slot = { view, source };
        this.slots[index] = slot;
      } else {
        slot.source.set(week);
        slot.view.context.$implicit = dates(week);
      }
      slot.view.markForCheck();
    });
  }

  static ngTemplateContextGuard(
    _directive: VoltDatePickerRowRender,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- a type guard names its subject
    context: unknown
  ): context is VoltDatePickerRowContext {
    return true;
  }
}

/**
 * Repeats its element once per day of the week of its row, with the day's `Date` as the template
 * variable: the Quartz-entry counterpart of `*ngpDatePickerCellRender`. The cells are updated in
 * place like the rows. `volt-date-picker-cell` and `volt-date-picker-date-button` inside read the
 * day from it.
 */
@Directive({ selector: '[voltDatePickerCellRender]' })
export class VoltDatePickerCellRender {
  private readonly template = inject<TemplateRef<VoltDatePickerCellContext>>(TemplateRef);
  private readonly container = inject(ViewContainerRef);
  private readonly week = inject(VOLT_CALENDAR_WEEK);
  private readonly injector = inject(Injector);
  private readonly slots: Slot<CalendarDay, VoltDatePickerCellContext>[] = [];

  constructor() {
    effect(() => {
      const week = this.week();
      untracked(() => this.sync(week));
    });
  }

  private sync(week: readonly CalendarDay[]): void {
    while (this.slots.length > week.length) this.slots.pop()?.view.destroy();
    week.forEach((day, index) => {
      let slot = this.slots[index];
      if (!slot) {
        const source = signal(day);
        const view = this.container.createEmbeddedView(
          this.template,
          { $implicit: day.date },
          {
            injector: Injector.create({
              parent: this.injector,
              providers: [{ provide: VOLT_CALENDAR_DAY, useValue: source.asReadonly() }],
            }),
          }
        );
        slot = { view, source };
        this.slots[index] = slot;
      } else {
        slot.source.set(day);
        slot.view.context.$implicit = day.date;
      }
      slot.view.markForCheck();
    });
  }

  static ngTemplateContextGuard(
    _directive: VoltDatePickerCellRender,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- a type guard names its subject
    context: unknown
  ): context is VoltDatePickerCellContext {
    return true;
  }
}

function dates(week: readonly CalendarDay[]): Date[] {
  return week.map(day => day.date);
}
