import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SKELETON_USAGE } from '../../../../lib/snippets/usage';
import { SKELETON_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { SkeletonDemo } from '../../../../demos/skeleton.demo';

@Component({
  selector: 'app-skeleton-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './skeleton.component.html',
})
export default class SkeletonPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly skeletonApi = SKELETON_API;
  readonly skeletonUsage = SKELETON_USAGE;

  protected readonly demoHost = SkeletonDemo;
}
