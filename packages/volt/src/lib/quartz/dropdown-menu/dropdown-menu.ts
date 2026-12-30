import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MenuDirective } from '@quartz-headless/primitives';
import { VoltThemeInherit } from '../../components/theme/theme-scope';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry menu panel: Quartz's `MenuDirective` owns `role="menu"`, roving focus between items
 * (arrows, Home / End, typeahead) and Escape. Same classes as the ng-primitives panel; it carries
 * the theme scope of its trigger into the overlay layer.
 */
@Component({
  selector: 'volt-dropdown-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [MenuDirective, VoltThemeInherit],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDropdownMenu {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'fixed z-50 min-w-[8rem] overflow-hidden rounded-md border-(length:--border-width) border-border bg-popover p-1 text-popover-foreground shadow-md outline-hidden',
      this.class()
    )
  );
}
