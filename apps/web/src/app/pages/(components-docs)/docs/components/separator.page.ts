import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltSeparator } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SEPARATOR_USAGE } from '../../../../lib/snippets/usage';
import { SEPARATOR_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-separator-demo',
  standalone: true,
  imports: [ComponentSourceViewer, VoltSeparator, CodePanel, ApiReference],
  templateUrl: './separator.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SeparatorDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly separatorApi = SEPARATOR_API;
  readonly separatorUsage = SEPARATOR_USAGE;
}
