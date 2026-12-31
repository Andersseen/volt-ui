import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { ALERT_SNIPPET } from '../../../../lib/snippets/index';
import { ALERT_USAGE } from '../../../../lib/snippets/usage';
import { ALERT_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { AlertDemo } from '../../../../demos/alert.demo';

@Component({
  selector: 'app-alert-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-6">
      <h1 class="text-3xl font-bold tracking-tight text-foreground">Alert</h1>

      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usage"
        [tabbed]="true"
      >
        <app-backend-demo name="alert" [host]="demoHost" />
      </app-code-panel>

      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="api" />
      </div>

      <app-component-source name="alert" />
    </div>
  `,
})
export default class AlertPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly api = ALERT_API;
  readonly code = ALERT_SNIPPET;
  readonly usage = ALERT_USAGE;

  protected readonly demoHost = AlertDemo;
}
