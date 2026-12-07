import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { NAVIGATION_MENU_USAGE } from '../../../../lib/snippets/usage';
import { NAVIGATION_MENU_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { NavigationMenuShowcase, usageFor } from '../../../../demos/navigation-menu.data';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { Prose } from '@shared/components/prose';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { NavigationMenuDemo } from '../../../../demos/navigation-menu.demo';

@Component({
  selector: 'app-navigation-menu-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo, Prose],
  templateUrl: './navigation-menu.component.html',
})
export default class NavigationMenuPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  private readonly showcase = inject(NavigationMenuShowcase);

  readonly navigationMenuApi = NAVIGATION_MENU_API;
  protected readonly navigationMenuUsage = computed(() =>
    usageFor(NAVIGATION_MENU_USAGE, this.showcase.variant(), this.showcase.layout())
  );

  protected readonly demoHost = NavigationMenuDemo;
}
