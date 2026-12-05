import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltBreadcrumbs,
  VoltBreadcrumbList,
  VoltBreadcrumbItem,
  VoltBreadcrumbLink,
  VoltNativeBreadcrumbLink,
  VoltBreadcrumbPage,
  VoltBreadcrumbSeparator,
} from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { BREADCRUMBS_USAGE } from '../../../../lib/snippets/usage';
import { BREADCRUMBS_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-breadcrumbs-demo',
  standalone: true,
  imports: [
    ComponentSourceViewer,
    VoltBreadcrumbs,
    VoltBreadcrumbList,
    VoltBreadcrumbItem,
    VoltBreadcrumbLink,
    VoltNativeBreadcrumbLink,
    VoltBreadcrumbPage,
    VoltBreadcrumbSeparator,
    CodePanel,
    ApiReference,
  ],
  templateUrl: './breadcrumbs.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class BreadcrumbsDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly breadcrumbsApi = BREADCRUMBS_API;
  readonly breadcrumbsUsage = BREADCRUMBS_USAGE;
}
