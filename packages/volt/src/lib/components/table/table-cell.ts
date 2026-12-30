import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-table-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    role: 'cell',
  },
  template: `<ng-content />`,
})
export class VoltTableCell {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('table-cell p-inset-md align-middle [&:has([role=checkbox])]:pr-0', this.class())
  );
}
