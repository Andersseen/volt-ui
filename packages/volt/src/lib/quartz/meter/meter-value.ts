import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { cn } from '../../utils';

/* Quartz-entry value text: hidden from assistive technology, which reads `aria-valuetext`. */
@Component({
  selector: 'volt-meter-value',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    'aria-hidden': 'true',
  },
  template: `<ng-content />`,
})
export class VoltMeterValue {
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn('block text-sm text-muted-foreground', this.class())
  );
}
