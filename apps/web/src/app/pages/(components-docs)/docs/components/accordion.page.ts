import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { ACCORDION_USAGE } from '../../../../lib/snippets/usage';
import { ACCORDION_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { AccordionDemo } from '../../../../demos/accordion.demo';

@Component({
  selector: 'app-accordion-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './accordion.component.html',
})
export default class AccordionPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly accordionApi = ACCORDION_API;
  readonly accordionUsage = ACCORDION_USAGE;

  protected readonly demoHost = AccordionDemo;
}
