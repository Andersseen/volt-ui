import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { BREADCRUMBS_USAGE } from '../../../../lib/snippets/usage';
import { BREADCRUMBS_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { BreadcrumbsDemo } from '../../../../demos/breadcrumbs.demo';

@Component({
  selector: 'app-breadcrumbs-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './breadcrumbs.component.html',
})
export default class BreadcrumbsPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly breadcrumbsApi = BREADCRUMBS_API;
  readonly breadcrumbsUsage = BREADCRUMBS_USAGE;

  protected readonly demoHost = BreadcrumbsDemo;
}
