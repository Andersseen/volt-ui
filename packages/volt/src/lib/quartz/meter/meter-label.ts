import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { VoltMeter } from './meter';

/* Quartz-entry label: names its meter (`aria-labelledby`) while it exists. */
@Component({
  selector: 'volt-meter-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id()',
  },
  template: `<ng-content />`,
})
export class VoltMeterLabel {
  private readonly meter = inject(VoltMeter);

  readonly id = input<string>(injectVoltId('volt-meter-label'));
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('block text-sm font-medium text-foreground', this.class())
  );

  constructor() {
    let current: string | undefined;
    effect(() => {
      current = this.id();
      this.meter.labelId.set(current);
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.meter.labelId() === current) this.meter.labelId.set(undefined);
    });
  }
}
