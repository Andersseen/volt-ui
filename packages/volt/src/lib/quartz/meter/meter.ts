import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { MeterDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

const DEFAULT_LABEL = (value: number, max: number, min = 0) =>
  `${max === min ? 0 : Math.round(((value - min) / (max - min)) * 100)}%`;

/*
 * Quartz Headless backend for `volt-meter`: same public contract as the ng-primitives one. Quartz's
 * `MeterDirective` writes `role="meter"` and the `aria-value*` attributes from Volt's inputs (the
 * `valueLabel` function becomes its `valueText`); naming the meter after a projected
 * `volt-meter-label` is Volt's, as Quartz has no label part.
 */
@Component({
  selector: 'volt-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [MeterDirective],
  host: {
    '[class]': 'classes()',
    '[attr.aria-labelledby]': 'labelId() ?? null',
  },
  template: `<ng-content />`,
})
export class VoltMeter {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('block w-full', this.class()));

  readonly value = input<number, unknown>(0, { transform: numberAttribute });
  readonly min = input<number, unknown>(0, { transform: numberAttribute });
  readonly max = input<number, unknown>(100, { transform: numberAttribute });
  readonly valueLabel = input<(value: number, max: number) => string>();

  /** The id of the label that names the meter, registered by `volt-meter-label`. */
  readonly labelId = signal<string | undefined>(undefined);

  /** 0–100, clamped, as the indicator draws it. */
  readonly percentage = computed(() => {
    const value = this.value();
    const min = this.min();
    const max = this.max();
    if (max <= min) return value >= max ? 100 : 0;
    return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  });

  constructor() {
    const quartz = inject(MeterDirective, { self: true });
    overrideQuartzInput(quartz, 'value', this.value);
    overrideQuartzInput(quartz, 'min', this.min);
    overrideQuartzInput(quartz, 'max', this.max);
    overrideQuartzInput(
      quartz,
      'valueText',
      computed(() => {
        const label = this.valueLabel();
        return label
          ? label(this.value(), this.max())
          : DEFAULT_LABEL(this.value(), this.max(), this.min());
      })
    );
  }
}
