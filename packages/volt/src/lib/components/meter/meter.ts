import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';
import { NgpMeter, provideMeterState } from 'ng-primitives/meter';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideMeterState()],
  host: {
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: NgpMeter,
      inputs: [
        'ngpMeterValue: value',
        'ngpMeterMin: min',
        'ngpMeterMax: max',
        'ngpMeterValueLabel: valueLabel',
      ],
    },
  ],
  template: `<ng-content />`,
})
export class VoltMeter {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('block w-full', this.class()));

  readonly value = input<number, unknown>(0, { transform: numberAttribute });
  readonly min = input<number, unknown>(0, { transform: numberAttribute });
  readonly max = input<number, unknown>(100, { transform: numberAttribute });
  readonly valueLabel = input<(value: number, max: number) => string>();
}
