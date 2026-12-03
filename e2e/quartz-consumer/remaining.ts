import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
// The nine families Plan 12 brought to the Quartz entry, from the same `./backend` re-export as the
// rest of the fixture. The two date render directives are the one place the engines differ in a
// template: `scripts/check-quartz-consumer.mjs` rewrites `*voltDatePicker…Render` to the
// ng-primitives selector for the ng-primitives builds.
import {
  VoltAutofill,
  VoltDatePicker,
  VoltDatePickerCell,
  VoltDatePickerCellRender,
  VoltDatePickerDateButton,
  VoltDatePickerGrid,
  VoltDatePickerLabel,
  VoltDatePickerNextMonth,
  VoltDatePickerPreviousMonth,
  VoltDatePickerRowRender,
  VoltDrawer,
  VoltDrawerClose,
  VoltDrawerContent,
  VoltDrawerDescription,
  VoltDrawerOverlay,
  VoltDrawerTitle,
  VoltFileDropzone,
  VoltFileUpload,
  VoltInputOtp,
  VoltPopoverContent,
  VoltPopoverTrigger,
  VoltRangeSlider,
  VoltToastService,
  VoltToolbar,
  VoltToolbarButton,
} from './backend';

@Component({
  selector: 'app-remaining',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    VoltAutofill,
    VoltDatePicker,
    VoltDatePickerCell,
    VoltDatePickerCellRender,
    VoltDatePickerDateButton,
    VoltDatePickerGrid,
    VoltDatePickerLabel,
    VoltDatePickerNextMonth,
    VoltDatePickerPreviousMonth,
    VoltDatePickerRowRender,
    VoltDrawer,
    VoltDrawerClose,
    VoltDrawerContent,
    VoltDrawerDescription,
    VoltDrawerOverlay,
    VoltDrawerTitle,
    VoltFileDropzone,
    VoltFileUpload,
    VoltInputOtp,
    VoltPopoverContent,
    VoltPopoverTrigger,
    VoltRangeSlider,
    VoltToolbar,
    VoltToolbarButton,
  ],
  template: `
    <section aria-label="Remaining families" class="flex flex-col gap-4">
      <volt-toolbar aria-label="Formatting">
        <button voltToolbarButton>Cut</button>
        <button voltToolbarButton disabled>Copy</button>
        <button voltToolbarButton>Paste</button>
      </volt-toolbar>

      <input voltAutofill aria-label="Autofilled email" type="email" autocomplete="email" />

      <volt-range-slider
        aria-label="Price range"
        ariaLabelLow="Minimum price"
        ariaLabelHigh="Maximum price"
        [min]="0"
        [max]="100"
        [low]="20"
        [high]="80"
        (lowChange)="range.set('low ' + $event)"
        (highChange)="range.set('high ' + $event)"
      />
      <output id="range-value">{{ range() }}</output>

      <volt-input-otp aria-label="Code" [length]="4" [formControl]="otp" />
      <output id="otp-value">{{ otp.value }}</output>

      <input voltFileUpload type="file" aria-label="Attachment" />
      <volt-file-dropzone fileTypes="image/png" (selected)="files.set($event?.length ?? 0)">
        Drop files
      </volt-file-dropzone>
      <output id="files-value">{{ files() }}</output>

      <button type="button" [voltDrawer]="drawerPanel">Open drawer</button>
      <ng-template #drawerPanel>
        <div voltDrawerOverlay></div>
        <div voltDrawerContent side="right">
          <h2 voltDrawerTitle>Filters</h2>
          <p voltDrawerDescription>Narrow the list.</p>
          <volt-drawer-close />
        </div>
      </ng-template>

      <button type="button" [voltPopover]="popoverPanel">Open popover</button>
      <ng-template #popoverPanel>
        <volt-popover-content>Popover body</volt-popover-content>
      </ng-template>

      <button type="button" (click)="toast.success('Saved')">Show toast</button>

      <volt-date-picker [formControl]="date" aria-label="Date">
        <div>
          <volt-date-picker-previous-month aria-label="Previous month"
            >&lsaquo;</volt-date-picker-previous-month
          >
          <volt-date-picker-label>Calendar</volt-date-picker-label>
          <volt-date-picker-next-month aria-label="Next month"
            >&rsaquo;</volt-date-picker-next-month
          >
        </div>
        <volt-date-picker-grid>
          <div role="row" *voltDatePickerRowRender>
            <volt-date-picker-cell *voltDatePickerCellRender="let day">
              <volt-date-picker-date-button>{{ day.getDate() }}</volt-date-picker-date-button>
            </volt-date-picker-cell>
          </div>
        </volt-date-picker-grid>
      </volt-date-picker>
      <output id="date-value"
        >{{ date.value?.getFullYear() }}-{{ (date.value?.getMonth() ?? 0) + 1 }}-{{
          date.value?.getDate()
        }}</output
      >
    </section>
  `,
})
export class RemainingDemo {
  protected readonly toast = inject(VoltToastService);
  readonly range = signal('none');
  readonly files = signal(0);
  readonly otp = new FormControl('', { nonNullable: true });
  readonly date = new FormControl<Date | null>(new Date(2030, 5, 15));
}
