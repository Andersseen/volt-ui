import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { RANGE_SLIDER_USAGE } from '../../../../lib/snippets/usage';
import { RANGE_SLIDER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { RangeSliderDemo } from '../../../../demos/range-slider.demo';

@Component({
  selector: 'app-range-slider-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './range-slider.component.html',
})
export default class RangeSliderPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly rangeSliderApi = RANGE_SLIDER_API;
  readonly rangeSliderUsage = RANGE_SLIDER_USAGE;

  protected readonly demoHost = RangeSliderDemo;
}
