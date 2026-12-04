import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltSwitch, VoltLabel } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SWITCH_USAGE } from '../../../../lib/snippets/usage';
import { SWITCH_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-switch-demo',
  standalone: true,
  imports: [ComponentSourceViewer, VoltSwitch, VoltLabel, CodePanel, ApiReference],
  templateUrl: './switch.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SwitchDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly switchApi = SWITCH_API;
  readonly switchUsage = SWITCH_USAGE;
  readonly enabled = signal(false);
}
