import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  NgpDatePickerCellRender,
  NgpDatePickerRowRender,
  VoltDatePickerCell,
  VoltDatePickerDateButton,
  VoltDatePicker,
  VoltDatePickerGrid,
  VoltDatePickerLabel,
  VoltDatePickerNextMonth,
  VoltDatePickerPreviousMonth,
} from 'volt';

@Component({
  selector: 'app-date-picker-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltDatePicker,
    VoltDatePickerCell,
    VoltDatePickerDateButton,
    VoltDatePickerGrid,
    VoltDatePickerLabel,
    VoltDatePickerNextMonth,
    VoltDatePickerPreviousMonth,
    NgpDatePickerCellRender,
    NgpDatePickerRowRender,
  ],
  templateUrl: './date-picker.demo.html',
})
export class DatePickerDemo {
  readonly date = signal<Date | undefined>(new Date(2026, 4, 14));
  readonly focusedDate = signal<Date>(new Date(2026, 4, 14));
  readonly label = computed(() =>
    this.focusedDate().toLocaleString('en-US', {
      month: 'long',
      year: 'numeric',
    })
  );
  readonly weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
}
