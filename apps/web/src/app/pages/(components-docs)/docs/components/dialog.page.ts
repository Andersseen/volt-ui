import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { DIALOG_USAGE } from '../../../../lib/snippets/usage';
import { DIALOG_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { DialogDemo } from '../../../../demos/dialog.demo';

@Component({
  selector: 'app-dialog-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './dialog.component.html',
})
export default class DialogPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly dialogApi = DIALOG_API;
  readonly dialogUsage = DIALOG_USAGE;

  protected readonly demoHost = DialogDemo;
}
