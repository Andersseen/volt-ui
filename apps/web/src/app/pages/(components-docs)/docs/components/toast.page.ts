import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TOAST_SNIPPET } from '../../../../lib/snippets/index';
import { TOAST_USAGE } from '../../../../lib/snippets/usage';
import { TOAST_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { ToastDemo } from '../../../../demos/toast.demo';

@Component({
  selector: 'app-toast-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.toast.title') }}
        </h1>
        <p class="text-base text-muted-foreground mt-2">{{ t('components.toast.description') }}</p>
      </div>
      <div class="w-full h-px bg-border"></div>
      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usage"
        [tabbed]="true"
      >
        <app-backend-demo name="toast" [host]="demoHost" />
      </app-code-panel>
      <!-- API Reference -->
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="toastApi" />
      </div>

      <app-component-source name="toast" />
    </div>
  `,
})
export default class ToastPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly toastApi = TOAST_API;
  readonly code = TOAST_SNIPPET;
  readonly usage = TOAST_USAGE;

  protected readonly demoHost = ToastDemo;
}
