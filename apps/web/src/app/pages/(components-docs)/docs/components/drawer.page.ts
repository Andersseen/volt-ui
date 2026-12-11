import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { Prose } from '@shared/components/prose';
import { ApiReference } from '../../../../components/api-reference';
import { DRAWER_USAGE } from '../../../../lib/snippets/usage';
import { DRAWER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { DrawerDemo } from '../../../../demos/drawer.demo';

@Component({
  selector: 'app-drawer-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo, Prose],
  templateUrl: './drawer.component.html',
})
export default class DrawerPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly drawerApi = DRAWER_API;
  readonly drawerUsage = DRAWER_USAGE;

  protected readonly demoHost = DrawerDemo;
}
