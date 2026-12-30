import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { CalendarPreviousMonthDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_CALENDAR } from './calendar-context';

/*
 * Quartz-entry "previous month" control. Quartz's directive moves the calendar and, on a custom
 * element like this one, leaves Enter / Space to Volt (the `role="button"` and the key handlers
 * below, as in the ng-primitives backend). The accessible name is the `aria-label` you write.
 */
@Component({
  selector: 'volt-date-picker-previous-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [CalendarPreviousMonthDirective],
  host: {
    '[class]': 'classes()',
    role: 'button',
    '[attr.tabindex]': 'disabled() ? -1 : 0',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    // A custom element has no `disabled` attribute to speak of; `aria-disabled` is the state.
    '[attr.disabled]': 'null',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '(keydown.enter)': 'activate($event)',
    '(keydown.space)': 'activate($event)',
  },
  template: `<ng-content />`,
})
export class VoltDatePickerPreviousMonth {
  readonly class = input<string>('');
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  private readonly calendar = inject(VOLT_CALENDAR);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly disabled = computed(() => this.calendar.isDisabled());

  constructor() {
    overrideQuartzInput(
      inject(CalendarPreviousMonthDirective, { self: true }),
      'label',
      computed(() => this.ariaLabel() ?? '')
    );
  }

  protected activate(event: Event): void {
    event.preventDefault();
    if (!this.disabled()) this.element.nativeElement.click();
  }

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex size-control-sm cursor-pointer select-none items-center justify-center rounded-sm border-(length:--volt-control-border-width) border-input bg-background text-sm transition-colors motion-reduce:transition-none hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring data-[disabled]:pointer-events-none data-[disabled]:cursor-default data-[disabled]:opacity-50',
      this.class()
    )
  );
}
