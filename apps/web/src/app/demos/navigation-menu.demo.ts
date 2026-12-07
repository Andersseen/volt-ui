import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  VoltNavigationMenu,
  VoltNavigationMenuList,
  VoltNavigationMenuItem,
  VoltNavigationMenuTrigger,
  VoltNavigationMenuContent,
  VoltNavigationMenuContentItem,
  VoltNavigationMenuLink,
  VoltToggleGroup,
  VoltToggleGroupItem,
} from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import {
  COMPONENT_LINKS,
  GETTING_STARTED_LINKS,
  NAV_LAYOUTS,
  NAV_VARIANTS,
  NavigationMenuShowcase,
} from './navigation-menu.data';

@Component({
  selector: 'app-navigation-menu-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    VoltNavigationMenu,
    VoltNavigationMenuList,
    VoltNavigationMenuItem,
    VoltNavigationMenuTrigger,
    VoltNavigationMenuContent,
    VoltNavigationMenuContentItem,
    VoltNavigationMenuLink,
    VoltToggleGroup,
    VoltToggleGroupItem,
  ],
  templateUrl: './navigation-menu.demo.html',
})
export class NavigationMenuDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  protected readonly variants = NAV_VARIANTS;
  protected readonly layouts = NAV_LAYOUTS;
  protected readonly gettingStarted = GETTING_STARTED_LINKS;
  protected readonly componentLinks = COMPONENT_LINKS;

  private readonly showcase = inject(NavigationMenuShowcase);
  protected readonly variantValue = this.showcase.variantValue;
  protected readonly layoutValue = this.showcase.layoutValue;
  protected readonly variant = this.showcase.variant;
  protected readonly layout = this.showcase.layout;
}
