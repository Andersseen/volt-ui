import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MenuSeparatorDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/* Quartz-entry separator: `role="separator"` between menu items. */
@Component({
  selector: 'volt-dropdown-menu-separator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [MenuSeparatorDirective],
  host: {
    '[class]': 'classes()',
  },
  template: ``,
})
export class VoltDropdownMenuSeparator {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('-mx-1 my-1 h-px bg-border', this.class())
  );
}
