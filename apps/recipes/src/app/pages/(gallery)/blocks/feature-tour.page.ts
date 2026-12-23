import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeatureTour } from '../../../blocks/feature-tour/feature-tour';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/feature-tour/feature-tour.ts?raw';

@Component({
  selector: 'app-docs-block-feature-tour',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, FeatureTour],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-feature-tour />
    </app-block-showcase>
  `,
})
export default class DocsBlockFeatureTour {
  protected readonly block = blockBySlug('feature-tour');
  protected readonly code = toConsumerSource(source);
}
