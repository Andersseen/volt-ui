import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-select-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content></ng-content>`,
})
export class VoltSelectLabel {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('py-item-y pl-8 pr-2 text-sm font-semibold text-muted-foreground', this.class())
  );
}
