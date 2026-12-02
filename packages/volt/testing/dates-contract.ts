import { Component, computed, signal, type Type } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

/*
 * The observable Volt contract of the Date Picker, Date Range Picker and File Upload families
 * Plan 12 added to the Quartz entry, run against both headless backends
 * (`lib/quartz/ngp-and-quartz-dates.spec.ts`). The one thing that differs between engines is the
 * structural directive that renders the weeks and days — the composition names it, the assertions
 * never do. Dates are compared by civil day: an engine may carry a different time of day.
 */

export type Imports = readonly Type<unknown>[];
export interface Render {
  readonly row: string;
  readonly cell: string;
}

const ymd = (d: Date | null | undefined): string | null =>
  d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : null;

/** The calendar renders leading/trailing days too, so scope lookups to the focused month. */
const dateButton = (day: string): HTMLElement =>
  screen
    .getAllByText(day, { selector: 'volt-date-picker-date-button, volt-date-picker-date-button *' })
    .map(el => el.closest('volt-date-picker-date-button') as HTMLElement)
    .filter(el => !el.hasAttribute('data-outside-month'))[0];

/** The element a pointer lands on: ng-primitives' host is the button, Quartz's is a wrapper around one. */
const pressable = (host: HTMLElement): HTMLElement =>
  host.querySelector<HTMLElement>('button') ?? host;

export function describeDatePickerContract(label: string, imports: Imports, r: Render): void {
  @Component({
    selector: 'volt-date-picker-contract-host',
    imports: [ReactiveFormsModule, ...imports],
    template: `
      <volt-date-picker
        [formControl]="control"
        [(focusedDate)]="focusedDate"
        [dateDisabled]="dateDisabled"
        aria-label="Date"
      >
        <div>
          <volt-date-picker-previous-month aria-label="Previous month"
            >&lsaquo;</volt-date-picker-previous-month
          >
          <volt-date-picker-label>{{ label() }}</volt-date-picker-label>
          <volt-date-picker-next-month aria-label="Next month"
            >&rsaquo;</volt-date-picker-next-month
          >
        </div>
        <volt-date-picker-grid>
          <div *${r.row}>
            <volt-date-picker-cell *${r.cell}="let day">
              <volt-date-picker-date-button>{{ day.getDate() }}</volt-date-picker-date-button>
            </volt-date-picker-cell>
          </div>
        </volt-date-picker-grid>
      </volt-date-picker>
    `,
  })
  class Host {
    readonly control = new FormControl<Date | null>(new Date(2026, 6, 29));
    readonly focusedDate = signal(new Date(2026, 6, 29));
    readonly label = computed(() =>
      this.focusedDate().toLocaleString('en-US', { month: 'long', year: 'numeric' })
    );
    readonly dateDisabled = (date: Date): boolean =>
      date.getFullYear() === 2026 && date.getMonth() === 6 && date.getDate() === 15;
  }

  describe(`${label} date picker — Volt contract`, () => {
    it('renders the focused month with the form value selected', async () => {
      await render(Host);
      expect(screen.getByText('July 2026')).toBeInTheDocument();
      for (const day of ['1', '15', '29', '31']) expect(dateButton(day)).toBeInTheDocument();
      expect(dateButton('29')).toHaveAttribute('data-selected');
    });

    it('selecting a day writes it to the form and moves the selection hook', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      await user.click(pressable(dateButton('4')));
      await fixture.whenStable();
      expect(ymd(fixture.componentInstance.control.value)).toBe('2026-7-4');
      await waitFor(() => expect(dateButton('4')).toHaveAttribute('data-selected'));
      expect(dateButton('29')).not.toHaveAttribute('data-selected');
    });

    it('a day rejected by dateDisabled cannot be selected and says so', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      expect(dateButton('15')).toHaveAttribute('data-disabled');
      await user.click(pressable(dateButton('15')));
      await fixture.whenStable();
      expect(ymd(fixture.componentInstance.control.value)).toBe('2026-7-29');
    });

    it('programmatic writes show the month and do not echo a change', async () => {
      const { fixture } = await render(Host);
      const seen = vi.fn();
      fixture.componentInstance.control.valueChanges.subscribe(seen);
      fixture.componentInstance.control.setValue(new Date(2026, 7, 12));
      await fixture.whenStable();
      fixture.detectChanges();
      await waitFor(() => expect(screen.getByText('August 2026')).toBeInTheDocument());
      expect(dateButton('12')).toHaveAttribute('data-selected');
      expect(seen).toHaveBeenCalledTimes(1);
    });

    it('the month buttons move the focused month', async () => {
      const user = userEvent.setup();
      await render(Host);
      await user.click(screen.getByRole('button', { name: 'Next month' }));
      await waitFor(() => expect(screen.getByText('August 2026')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: 'Previous month' }));
      await user.click(screen.getByRole('button', { name: 'Previous month' }));
      await waitFor(() => expect(screen.getByText('June 2026')).toBeInTheDocument());
    });

    it('disabling the control disables the days', async () => {
      const { fixture } = await render(Host);
      fixture.componentInstance.control.disable();
      await fixture.whenStable();
      fixture.detectChanges();
      await waitFor(() => expect(dateButton('4')).toHaveAttribute('data-disabled'));
    });
  });
}

export function describeDateRangePickerContract(label: string, imports: Imports, r: Render): void {
  @Component({
    selector: 'volt-date-range-contract-host',
    imports: [...imports],
    template: `
      <volt-date-range-picker
        [(startDate)]="start"
        [(endDate)]="end"
        [(focusedDate)]="focused"
        [dateDisabled]="blocked"
      >
        <volt-date-picker-label>{{ month() }}</volt-date-picker-label>
        <volt-date-picker-grid>
          <div *${r.row}>
            <volt-date-picker-cell *${r.cell}="let day">
              <volt-date-picker-date-button>{{ day.getDate() }}</volt-date-picker-date-button>
            </volt-date-picker-cell>
          </div>
        </volt-date-picker-grid>
      </volt-date-range-picker>
    `,
  })
  class Host {
    readonly start = signal<Date | undefined>(new Date(2031, 2, 10));
    readonly end = signal<Date | undefined>(new Date(2031, 2, 13));
    readonly focused = signal<Date | undefined>(undefined);
    readonly blocked = (date: Date): boolean =>
      date.getFullYear() === 2031 && date.getMonth() === 2 && date.getDate() === 20;
    readonly month = () =>
      (this.focused() ?? this.start() ?? new Date()).toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
      });
  }

  describe(`${label} date range picker — Volt contract`, () => {
    it('opens on the month of a start date set from outside, with the range marked', async () => {
      await render(Host);
      await waitFor(() => expect(dateButton('10')).toBeInTheDocument());
      expect(dateButton('10')).toHaveAttribute('data-range-start');
      expect(dateButton('13')).toHaveAttribute('data-range-end');
      expect(dateButton('11')).toHaveAttribute('data-range-between');
    });

    it('two clicks pick a new range', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      await waitFor(() => expect(dateButton('10')).toBeInTheDocument());
      await user.click(pressable(dateButton('16')));
      await user.click(pressable(dateButton('18')));
      await fixture.whenStable();
      expect(ymd(fixture.componentInstance.start())).toBe('2031-3-16');
      expect(ymd(fixture.componentInstance.end())).toBe('2031-3-18');
    });

    it('a blocked day is marked disabled', async () => {
      await render(Host);
      await waitFor(() => expect(dateButton('20')).toBeInTheDocument());
      expect(dateButton('20')).toHaveAttribute('data-disabled');
    });
  });
}

// ── File upload ──────────────────────────────────────────────────────────────────────────────────

export function describeFileUploadContract(label: string, imports: Imports): void {
  @Component({
    selector: 'volt-file-upload-contract-host',
    imports: [...imports],
    template: `
      <input
        voltFileUpload
        type="file"
        accept="image/png"
        multiple
        [disabled]="disabled"
        aria-label="Pick"
      />
      <volt-file-dropzone
        fileTypes="image/png"
        multiple
        (dragOverChange)="dragOverChange($event)"
        (selected)="selected($event)"
        (rejected)="rejected()"
      >
        Drop files
      </volt-file-dropzone>
    `,
  })
  class Host {
    disabled = true;
    dragOverChange = vi.fn();
    selected = vi.fn();
    rejected = vi.fn();
  }

  describe(`${label} file upload — Volt contract`, () => {
    it('forwards the native attributes to its input and renders the dropzone content', async () => {
      const { container } = await render(Host);
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).toBeDisabled();
      expect(input).toHaveAttribute('multiple');
      expect(input).toHaveAttribute('accept', 'image/png');
      expect(container.querySelector('volt-file-dropzone')).toHaveTextContent('Drop files');
    });

    it('reports drag over and leaves', async () => {
      const { container, fixture } = await render(Host);
      const zone = container.querySelector('volt-file-dropzone') as HTMLElement;
      fireEvent.dragEnter(zone, { dataTransfer: { types: ['Files'] } });
      await fixture.whenStable();
      expect(fixture.componentInstance.dragOverChange).toHaveBeenCalledWith(true);
      fireEvent.dragLeave(zone, { dataTransfer: { types: ['Files'] } });
      await fixture.whenStable();
      expect(fixture.componentInstance.dragOverChange).toHaveBeenLastCalledWith(false);
    });
  });
}
