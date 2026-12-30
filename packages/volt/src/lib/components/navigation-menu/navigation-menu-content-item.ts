import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  NgpNavigationMenuContentItem,
  provideNavigationMenuContentItemState,
} from 'ng-primitives/navigation-menu';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-navigation-menu-content-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideNavigationMenuContentItemState()],
  host: {
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: NgpNavigationMenuContentItem,
      inputs: ['ngpNavigationMenuContentItemDisabled: disabled'],
    },
  ],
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
