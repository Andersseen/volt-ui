import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { PROGRESS_USAGE } from '../../../../lib/snippets/usage';
import { PROGRESS_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { ProgressDemo } from '../../../../demos/progress.demo';

@Component({
  selector: 'app-progress-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './progress.component.html',
})
export default class ProgressPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly progressApi = PROGRESS_API;
  readonly progressUsage = PROGRESS_USAGE;

  protected readonly demoHost = ProgressDemo;
}
