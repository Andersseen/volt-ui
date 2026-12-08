import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { COMBOBOX_SNIPPET } from '../../../../lib/snippets/index';
import { COMBOBOX_USAGE } from '../../../../lib/snippets/usage';
import { COMBOBOX_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { ComboboxDemo } from '../../../../demos/combobox.demo';

@Component({
  selector: 'app-combobox-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.combobox.title') }}
        </h1>
        <p class="text-base text-muted-foreground mt-2">
          {{ t('components.combobox.description') }}
        </p>
      </div>
      <div class="w-full h-px bg-border"></div>
      <app-code-panel distribution [title]="t('ui.codePanel.usage')" [code]="usage" [tabbed]="true">
        <app-backend-demo name="combobox" [host]="demoHost" />
      </app-code-panel>
      <!-- API Reference -->
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="comboboxApi" />
      </div>

      <app-component-source name="combobox" />
    </div>
  `,
})
export default class ComboboxPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly comboboxApi = COMBOBOX_API;
  readonly code = COMBOBOX_SNIPPET;
  readonly usage = COMBOBOX_USAGE;

  protected readonly demoHost = ComboboxDemo;
}
