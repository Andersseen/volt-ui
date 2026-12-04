import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltSlider } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { SLIDER_USAGE } from '../../../../lib/snippets/usage';
import { SLIDER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-slider-demo',
  standalone: true,
  imports: [ComponentSourceViewer, VoltSlider, CodePanel, ApiReference],
  templateUrl: './slider.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SliderDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly sliderApi = SLIDER_API;
  readonly sliderUsage = SLIDER_USAGE;
  readonly value = signal(40);
}
