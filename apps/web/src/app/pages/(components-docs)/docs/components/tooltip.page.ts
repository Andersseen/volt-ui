import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltTooltip, VoltTooltipContent } from 'volt';
import { VoltButton } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TOOLTIP_USAGE } from '../../../../lib/snippets/usage';
import { TOOLTIP_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-tooltip-demo',
  standalone: true,
  imports: [
    ComponentSourceViewer,
    VoltTooltip,
    VoltTooltipContent,
    VoltButton,
    CodePanel,
    ApiReference,
  ],
  templateUrl: './tooltip.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class TooltipDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly tooltipApi = TOOLTIP_API;
  readonly tooltipUsage = TOOLTIP_USAGE;
}
