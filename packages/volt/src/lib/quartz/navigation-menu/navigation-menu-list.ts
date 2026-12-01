import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { NavigationMenuListDirective } from '@quartz-headless/primitives';
import { cn } from '../../utils';
import { VoltNavigationMenu } from './navigation-menu';

/*
 * Quartz-entry list of top-level items. Arrow keys move between them (Quartz's roving focus,
 * mirrored in RTL); `wrap` is accepted for API parity and has no effect, as Quartz 0.16 always
 * stops at the first and last item.
 */
@Component({
  selector: 'volt-navigation-menu-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NavigationMenuListDirective],
  host: {
    '[class]': 'classes()',
    '[attr.data-orientation]': 'menu.orientation()',
  },
  template: `<ng-content />`,
})
export class VoltNavigationMenuList {
  protected readonly menu = inject(VoltNavigationMenu);

  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'group flex flex-1 list-none items-center justify-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
      this.class()
    )
  );

  readonly wrap = input<boolean, unknown>(false, { transform: booleanAttribute });
}
