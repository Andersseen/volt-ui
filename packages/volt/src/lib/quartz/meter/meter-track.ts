import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/* Quartz-entry track: presentational, as in the ng-primitives backend. */
@Component({
  selector: 'volt-meter-track',
  changeDetection: ChangeDetectionStrategy.OnPush,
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
