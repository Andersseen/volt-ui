import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-resizable-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltResizablePanel {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('flex-1 min-w-0 min-h-0 overflow-auto', this.class())
  );
}
