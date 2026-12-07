import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SLIDER_USAGE } from '../../../../lib/snippets/usage';
import { SLIDER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { SliderDemo } from '../../../../demos/slider.demo';

@Component({
  selector: 'app-slider-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './slider.component.html',
})
export default class SliderPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly sliderApi = SLIDER_API;
  readonly sliderUsage = SLIDER_USAGE;

  protected readonly demoHost = SliderDemo;
}
