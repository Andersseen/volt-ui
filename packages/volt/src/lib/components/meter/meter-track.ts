import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpMeterTrack } from 'ng-primitives/meter';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-meter-track',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpMeterTrack],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltMeterTrack {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'relative block h-track w-full overflow-hidden rounded-pill border-(length:--volt-track-border-width) border-border bg-track',
      this.class()
    )
  );
}
