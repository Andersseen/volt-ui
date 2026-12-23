import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeatureCarousel } from '../../../blocks/feature-carousel/feature-carousel';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/feature-carousel/feature-carousel.ts?raw';

@Component({
  selector: 'app-docs-block-feature-carousel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, FeatureCarousel],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-feature-carousel />
    </app-block-showcase>
  `,
})
export default class DocsBlockFeatureCarousel {
  protected readonly block = blockBySlug('feature-carousel');
  protected readonly code = toConsumerSource(source);
}
