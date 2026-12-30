import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-table-head',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    role: 'columnheader',
  },
  template: `<ng-content />`,
})
export class VoltTableHead {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'table-cell h-control-lg px-inset-md text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0',
      this.class()
    )
  );
}
