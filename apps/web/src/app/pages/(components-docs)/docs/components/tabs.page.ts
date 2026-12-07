import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TABS_USAGE } from '../../../../lib/snippets/usage';
import { TABS_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { TabsDemo } from '../../../../demos/tabs.demo';

@Component({
  selector: 'app-tabs-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './tabs.component.html',
})
export default class TabsPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly tabsApi = TABS_API;
  readonly tabsUsage = TABS_USAGE;

  protected readonly demoHost = TabsDemo;
}
