import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ComboboxTriggerDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';

/* Quartz-entry toggle button part, for compositions built directly on Quartz's `qzCombobox`. */
@Component({
  selector: 'volt-combobox-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComboboxTriggerDirective],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <button
      qzComboboxTrigger
      type="button"
      [id]="id()"
      class="inline-flex h-control-md w-control-md shrink-0 cursor-pointer items-center justify-center rounded-md border-(length:--volt-control-border-width) border-input bg-background text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
    >
      <ng-content />
    </button>
  `,
})
export class VoltComboboxButton {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('contents', this.class()));

  readonly id = input(injectVoltId('volt-combobox-button'));
}
