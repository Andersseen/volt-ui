import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-table-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    role: 'rowgroup',
  },
  template: `<ng-content />`,
})
export class VoltTableFooter {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'table-footer-group border-t-(length:--volt-divider-width) border-border bg-muted/50 font-medium [&>tr]:last:border-b-0',
      this.class()
    )
  );
}
