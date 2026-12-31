import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { EMPTY_STATE_SNIPPET } from '../../../../lib/snippets/index';
import { EMPTY_STATE_USAGE } from '../../../../lib/snippets/usage';
import { EMPTY_STATE_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { Prose } from '@shared/components/prose';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { EmptyStateDemo } from '../../../../demos/empty-state.demo';

@Component({
  selector: 'app-empty-state-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo, Prose],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.emptyState.title') }}
        </h1>
        <p class="text-lg text-muted-foreground mt-2">
          {{ t('components.emptyState.description') }}
        </p>
      </div>

      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usage"
        [tabbed]="true"
      >
        <app-backend-demo name="empty-state" [host]="demoHost" />
      </app-code-panel>

      <div class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight text-foreground">
          {{ t('ui.section.usageNotes') }}
        </h2>
        <ul class="list-disc list-inside space-y-2 text-muted-foreground">
          <li><app-prose key="components.emptyState.guidance.content" /></li>
          <li><app-prose key="components.emptyState.guidance.heading" /></li>
          <li><app-prose key="components.emptyState.guidance.actions" /></li>
        </ul>
      </div>

      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="api" />
      </div>

      <app-component-source name="empty-state" />
    </div>
  `,
})
export default class EmptyStatePage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly api = EMPTY_STATE_API;
  readonly code = EMPTY_STATE_SNIPPET;
  readonly usage = EMPTY_STATE_USAGE;

  protected readonly demoHost = EmptyStateDemo;
}
