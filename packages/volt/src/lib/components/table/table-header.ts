import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-table-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    role: 'rowgroup',
  },
  template: `<ng-content />`,
})
export class VoltTableHeader {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('table-header-group [&_tr]:border-b', this.class())
  );
}
