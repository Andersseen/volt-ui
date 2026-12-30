import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { SEARCH_USAGE } from '../../../../lib/snippets/usage';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { SearchDemo } from '../../../../demos/search.demo';

@Component({
  selector: 'app-search-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, BackendDemo],
  template: `
    <div class="space-y-8">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('components.search.title') }}</h1>
        <p class="mt-2 text-muted-foreground">{{ t('components.search.description') }}</p>
      </div>

      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usageCode"
        [tabbed]="true"
      >
        <app-backend-demo name="search" [host]="demoHost" />
      </app-code-panel>

      <app-component-source name="search" />
    </div>
  `,
})
export default class SearchPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  readonly usageCode = SEARCH_USAGE;

  protected readonly demoHost = SearchDemo;
}
