import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltSkeleton } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SKELETON_USAGE } from '../../../../lib/snippets/usage';
import { SKELETON_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-skeleton-demo',
  standalone: true,
  imports: [ComponentSourceViewer, VoltSkeleton, CodePanel, ApiReference],
  templateUrl: './skeleton.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SkeletonDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly skeletonApi = SKELETON_API;
  readonly skeletonUsage = SKELETON_USAGE;
}
