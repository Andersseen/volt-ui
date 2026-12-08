import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ApiReference } from '../../../../components/api-reference';
import { POPOVER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { PopoverDemo } from '../../../../demos/popover.demo';

@Component({
  selector: 'app-popover-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, ApiReference, BackendDemo],
  templateUrl: './popover.component.html',
})
export default class PopoverPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly popoverApi = POPOVER_API;

  protected readonly demoHost = PopoverDemo;
}
