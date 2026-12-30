import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TOGGLE_GROUP_SNIPPET } from '../../../../lib/snippets/index';
import { TOGGLE_GROUP_USAGE } from '../../../../lib/snippets/usage';
import { TOGGLE_GROUP_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { ToggleGroupDemo } from '../../../../demos/toggle-group.demo';

@Component({
  selector: 'app-toggle-group-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.toggleGroup.title') }}
        </h1>
        <p class="text-base text-muted-foreground mt-2">
          {{ t('components.toggleGroup.description') }}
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
        <app-backend-demo name="toggle-group" [host]="demoHost" />
      </app-code-panel>
      <!-- API Reference -->
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="toggleGroupApi" />
      </div>

      <app-component-source name="toggle-group" />
    </div>
  `,
})
export default class ToggleGroupPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly toggleGroupApi = TOGGLE_GROUP_API;
  readonly code = TOGGLE_GROUP_SNIPPET;
  readonly usage = TOGGLE_GROUP_USAGE;

  protected readonly demoHost = ToggleGroupDemo;
}
