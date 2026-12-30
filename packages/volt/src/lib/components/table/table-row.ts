import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-table-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    role: 'row',
  },
  template: `<ng-content />`,
})
export class VoltTableRow {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'table-row border-b-(length:--volt-divider-width) border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted',
      this.class()
    )
  );
}
