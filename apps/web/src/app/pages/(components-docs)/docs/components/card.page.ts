import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ApiReference } from '../../../../components/api-reference';
import { CodePanel } from '@shared/components/code-panel';
import { CARD_API } from '../../../../lib/api-reference.generated';
import { CARD_USAGE } from '../../../../lib/snippets/usage';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { CardDemo } from '../../../../demos/card.demo';

@Component({
  selector: 'app-card-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './card.component.html',
})
export default class CardPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly cardApi = CARD_API;
  readonly cardUsage = CARD_USAGE;

  protected readonly demoHost = CardDemo;
}
