import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TOOLBAR_SNIPPET } from '../../../../lib/snippets/index';
import { TOOLBAR_USAGE } from '../../../../lib/snippets/usage';
import { TOOLBAR_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { ToolbarDemo } from '../../../../demos/toolbar.demo';

@Component({
  selector: 'app-toolbar-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.toolbar.title') }}
        </h1>
        <p class="text-base text-muted-foreground mt-2">
          {{ t('components.toolbar.description') }}
        </p>
      </div>
      <div class="w-full h-px bg-border"></div>
      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usage"
        [tabbed]="true"
      >
        <app-backend-demo name="toolbar" [host]="demoHost" />
      </app-code-panel>
      <!-- API Reference -->
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="toolbarApi" />
      </div>

      <app-component-source name="toolbar" />
    </div>
  `,
})
export default class ToolbarPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly toolbarApi = TOOLBAR_API;
  readonly code = TOOLBAR_SNIPPET;
  readonly usage = TOOLBAR_USAGE;

  protected readonly demoHost = ToolbarDemo;
}
