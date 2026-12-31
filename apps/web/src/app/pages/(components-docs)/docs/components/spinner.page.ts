import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SPINNER_SNIPPET } from '../../../../lib/snippets/index';
import { SPINNER_USAGE } from '../../../../lib/snippets/usage';
import { SPINNER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { Prose } from '@shared/components/prose';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { SpinnerDemo } from '../../../../demos/spinner.demo';

@Component({
  selector: 'app-spinner-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo, Prose],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.spinner.title') }}
        </h1>
        <p class="text-lg text-muted-foreground mt-2">
          {{ t('components.spinner.description') }}
        </p>
      </div>

      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usage"
        [tabbed]="true"
      >
        <app-backend-demo name="spinner" [host]="demoHost" />
      </app-code-panel>

      <div class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight text-foreground">
          {{ t('ui.section.usageNotes') }}
        </h2>
        <ul class="list-disc list-inside space-y-2 text-muted-foreground">
          <li><app-prose key="components.spinner.guidance.decorative" /></li>
          <li><app-prose key="components.spinner.guidance.status" /></li>
          <li><app-prose key="components.spinner.guidance.busy" /></li>
          <li><app-prose key="components.spinner.guidance.motion" /></li>
        </ul>
      </div>

      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="api" />
      </div>

      <app-component-source name="spinner" />
    </div>
  `,
})
export default class SpinnerPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly api = SPINNER_API;
  readonly code = SPINNER_SNIPPET;
  readonly usage = SPINNER_USAGE;

  protected readonly demoHost = SpinnerDemo;
}
