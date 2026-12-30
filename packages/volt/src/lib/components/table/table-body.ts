import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-table-body',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    role: 'rowgroup',
  },
  template: `<ng-content />`,
})
export class VoltTableBody {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('table-row-group [&_tr:last-child]:border-0', this.class())
  );
}
