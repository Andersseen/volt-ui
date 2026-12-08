import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { RADIO_USAGE } from '../../../../lib/snippets/usage';
import { RADIO_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { RadioDemo } from '../../../../demos/radio.demo';

@Component({
  selector: 'app-radio-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './radio.component.html',
})
export default class RadioPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly radioApi = RADIO_API;
  readonly radioUsage = RADIO_USAGE;

  protected readonly demoHost = RadioDemo;
}
