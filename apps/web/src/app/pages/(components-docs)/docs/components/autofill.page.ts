import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { AUTOFILL_USAGE } from '../../../../lib/snippets/usage';
import { AUTOFILL_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { AutofillDemo } from '../../../../demos/autofill.demo';

@Component({
  selector: 'app-autofill-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-8">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('components.autofill.title') }}</h1>
        <p class="mt-2 text-muted-foreground">{{ t('components.autofill.description') }}</p>
      </div>

      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usageCode"
        [tabbed]="true"
      >
        <app-backend-demo name="autofill" [host]="demoHost" />
      </app-code-panel>

      <!-- API Reference -->
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="autofillApi" />
      </div>

      <app-component-source name="autofill" />
    </div>
  `,
})
export default class AutofillPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly autofillApi = AUTOFILL_API;
  readonly usageCode = AUTOFILL_USAGE;

  protected readonly demoHost = AutofillDemo;
}
