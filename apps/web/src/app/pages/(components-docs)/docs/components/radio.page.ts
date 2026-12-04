import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltRadioGroup, VoltRadioItem } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { RADIO_USAGE } from '../../../../lib/snippets/usage';
import { RADIO_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-radio-demo',
  standalone: true,
  imports: [ComponentSourceViewer, VoltRadioGroup, VoltRadioItem, CodePanel, ApiReference],
  templateUrl: './radio.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class RadioDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly radioApi = RADIO_API;
  readonly radioUsage = RADIO_USAGE;
}
