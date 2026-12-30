import { ChangeDetectionStrategy, Component, contentChild, input } from '@angular/core';
import {
  NgpNavigationMenuItem,
  provideNavigationMenuItemState,
} from 'ng-primitives/navigation-menu';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltNavigationMenuTrigger } from './navigation-menu-trigger';

@Component({
  selector: 'volt-navigation-menu-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideNavigationMenuItemState()],
  host: {
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: NgpNavigationMenuItem,
      inputs: ['ngpNavigationMenuItemValue: value'],
    },
  ],
  template: `<ng-content />`,
})
export class VoltNavigationMenuItem {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('relative', this.class()));

  readonly value = input<string>();

  /** @internal The item's trigger; its panel returns focus to it on Escape. */
  readonly trigger = contentChild(VoltNavigationMenuTrigger);
}
