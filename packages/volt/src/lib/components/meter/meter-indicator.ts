import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpMeterIndicator } from 'ng-primitives/meter';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-meter-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpMeterIndicator],
  host: {
    '[class]': 'classes()',
  },
  template: ``,
})
export class VoltMeterIndicator {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'block h-full rounded-pill bg-primary transition-[width] duration-300 ease-in-out motion-reduce:transition-none',
      this.class()
    )
  );
}
