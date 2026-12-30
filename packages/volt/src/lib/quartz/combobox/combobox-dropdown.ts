import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ComboboxListboxDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../../components/theme/theme-scope';
import { injectVoltId } from '../../volt-ids';

/*
 * Quartz-entry listbox part, for compositions built directly on Quartz's `qzCombobox`. The
 * listbox's id is Quartz's (the input's `aria-controls` points at it); `id` is accepted for API
 * parity and not applied.
 */
@Component({
  selector: 'volt-combobox-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComboboxListboxDirective, VoltThemeInherit],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <div
      qzComboboxListbox
      voltThemeInherit
      class="absolute z-50 w-full overflow-hidden rounded-md border-(length:--border-width) border-border bg-popover p-1 text-popover-foreground shadow-md"
    >
      <ng-content />
    </div>
  `,
})
export class VoltComboboxDropdown {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('contents', this.class()));

  readonly id = input(injectVoltId('volt-combobox-dropdown'));
}
