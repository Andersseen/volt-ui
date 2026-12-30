import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-dropdown-menu-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDropdownMenuLabel {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('px-inset-xs py-item-y text-xs font-semibold text-muted-foreground', this.class())
  );
}
