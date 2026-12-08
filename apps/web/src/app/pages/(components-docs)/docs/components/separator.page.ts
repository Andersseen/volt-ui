import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SEPARATOR_USAGE } from '../../../../lib/snippets/usage';
import { SEPARATOR_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { SeparatorDemo } from '../../../../demos/separator.demo';

@Component({
  selector: 'app-separator-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './separator.component.html',
})
export default class SeparatorPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly separatorApi = SEPARATOR_API;
  readonly separatorUsage = SEPARATOR_USAGE;

  protected readonly demoHost = SeparatorDemo;
}
