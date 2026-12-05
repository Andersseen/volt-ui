import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltAccordion, VoltAccordionItem, VoltAccordionTrigger, VoltAccordionContent } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { ACCORDION_USAGE } from '../../../../lib/snippets/usage';
import { ACCORDION_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-accordion-demo',
  standalone: true,
  imports: [
    ComponentSourceViewer,
    VoltAccordion,
    VoltAccordionItem,
    VoltAccordionTrigger,
    VoltAccordionContent,
    CodePanel,
    ApiReference,
  ],
  templateUrl: './accordion.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class AccordionDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly accordionApi = ACCORDION_API;
  readonly accordionUsage = ACCORDION_USAGE;
}
