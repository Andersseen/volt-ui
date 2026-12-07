import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { RESIZABLE_USAGE } from '../../../../lib/snippets/usage';
import { RESIZABLE_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { ResizableDemo } from '../../../../demos/resizable.demo';

@Component({
  selector: 'app-resizable-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './resizable.component.html',
})
export default class ResizablePage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly resizableApi = RESIZABLE_API;
  readonly resizableUsage = RESIZABLE_USAGE;

  protected readonly demoHost = ResizableDemo;
}
