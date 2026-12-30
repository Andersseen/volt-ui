import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry submenu entry: a styled wrapper around the consumer's link. The disclosure pattern
 * Quartz implements keeps the panel's links in the Tab order, so it carries no `menuitem` role.
 */
@Component({
  selector: 'volt-navigation-menu-content-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
  template: `<ng-content />`,
})
export class VoltNavigationMenuContentItem {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'block select-none rounded-md p-inset-sm leading-none no-underline outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.class()
    )
  );

  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
}
