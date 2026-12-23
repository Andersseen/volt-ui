import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HeroSpotlight } from '../../../blocks/hero-spotlight/hero-spotlight';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/hero-spotlight/hero-spotlight.ts?raw';

@Component({
  selector: 'app-docs-block-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, HeroSpotlight],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-hero-spotlight />
    </app-block-showcase>
  `,
})
export default class DocsBlockHero {
  protected readonly block = blockBySlug('hero');
  protected readonly code = toConsumerSource(source);
}
