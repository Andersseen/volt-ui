import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/** Inherits the alert's text colour: muted text on a status tint would fall below 4.5:1. */
@Component({
  selector: 'volt-alert-description',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltAlertDescription {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('block text-sm [&_p]:leading-relaxed', this.class())
  );
}
