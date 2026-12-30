import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltMeter } from './meter';

/* Quartz-entry indicator: its width is the meter's clamped percentage. */
@Component({
  selector: 'volt-meter-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[style.width.%]': 'meter.percentage()',
  },
  template: ``,
})
export class VoltMeterIndicator {
  protected readonly meter = inject(VoltMeter);

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'block h-full rounded-pill bg-primary transition-[width] duration-300 ease-in-out motion-reduce:transition-none',
      this.class()
    )
  );
}
