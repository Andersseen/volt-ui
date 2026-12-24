import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ApiReference } from '../../../../components/api-reference';
import { Prose } from '@shared/components/prose';
import { CodePanel } from '@shared/components/code-panel';
import { BUTTON_API } from '../../../../lib/api-reference.generated';
import { BUTTON_USAGE } from '../../../../lib/snippets/usage';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { ButtonDemo } from '../../../../demos/button.demo';

@Component({
  selector: 'app-button-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo, Prose],
  templateUrl: './button.component.html',
})
export default class ButtonPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  readonly buttonUsage = BUTTON_USAGE;
  readonly buttonApi = BUTTON_API;

  protected readonly demoHost = ButtonDemo;
}
