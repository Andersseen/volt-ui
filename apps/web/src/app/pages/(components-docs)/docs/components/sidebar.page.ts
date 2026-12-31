import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ApiReference } from '../../../../components/api-reference';
import { CodePanel } from '@shared/components/code-panel';
import { SIDEBAR_API } from '../../../../lib/api-reference.generated';
import { SIDEBAR_USAGE, SIDEBAR_WIDTH_USAGE } from '../../../../lib/snippets/usage';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { Prose } from '@shared/components/prose';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { SidebarDemo } from '../../../../demos/sidebar.demo';

@Component({
  selector: 'app-docs-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo, CodePanel, ApiReference, ComponentSourceViewer, Prose],
  template: `
    <div class="max-w-4xl mx-auto py-8 px-4 w-full h-full">
      <h1 class="text-3xl font-bold tracking-tight mb-2">{{ t('layouts.sidebarDocs.title') }}</h1>
      <p class="text-lg text-muted-foreground mb-8">
        {{ t('layouts.sidebarDocs.description') }}
      </p>

      <app-backend-demo name="sidebar" [host]="demoHost" />

      <div class="mt-16 space-y-6">
        <app-code-panel
          distribution
          [showModeToggle]="false"
          [title]="t('ui.codePanel.usage')"
          [code]="sidebarUsage"
          [description]="t('layouts.sidebarDocs.minimalShape')"
        />

        <div class="space-y-3">
          <h3 class="text-lg font-semibold">{{ t('ui.api.title') }}</h3>
          <app-api-reference [data]="sidebarApi" />
        </div>

        <div class="space-y-3">
          <h3 class="text-lg font-semibold">{{ t('layouts.sidebarDocs.widthHeading') }}</h3>
          <app-prose
            class="block text-muted-foreground"
            [text]="t('layouts.sidebarDocs.widthBody')"
          />
          <app-code-panel
            [title]="t('layouts.sidebarDocs.widthTitle')"
            [code]="sidebarWidth"
            [description]="t('layouts.sidebarDocs.widthNote')"
          />
        </div>

        <app-component-source name="sidebar" />
      </div>
    </div>
  `,
})
export default class DocsSidebar {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly sidebarApi = SIDEBAR_API;
  readonly sidebarUsage = SIDEBAR_USAGE;
  readonly sidebarWidth = SIDEBAR_WIDTH_USAGE;

  protected readonly demoHost = SidebarDemo;
}
