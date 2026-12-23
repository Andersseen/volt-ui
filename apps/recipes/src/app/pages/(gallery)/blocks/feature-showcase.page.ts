import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeatureShowcase } from '../../../blocks/feature-showcase/feature-showcase';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/feature-showcase/feature-showcase.ts?raw';

@Component({
  selector: 'app-docs-block-feature-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, FeatureShowcase],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-feature-showcase />
    </app-block-showcase>
  `,
})
export default class DocsBlockFeatureShowcase {
  protected readonly block = blockBySlug('feature-showcase');
  protected readonly code = toConsumerSource(source);
}
