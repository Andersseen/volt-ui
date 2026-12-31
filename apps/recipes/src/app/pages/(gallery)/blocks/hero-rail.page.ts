import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HeroRail } from '../../../blocks/hero-rail/hero-rail';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/hero-rail/hero-rail.ts?raw';
import dataSource from '../../../blocks/hero-rail/hero-rail.data.ts?raw';

@Component({
  selector: 'app-docs-block-hero-rail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, HeroRail],
  template: `
    <app-block-showcase [block]="block" [code]="code" [files]="files">
      <app-hero-rail />
    </app-block-showcase>
  `,
})
export default class DocsBlockHeroRail {
  protected readonly block = blockBySlug('hero-rail');
  protected readonly code = toConsumerSource(source);
  protected readonly files = [{ name: 'hero-rail.data.ts', code: dataSource }];
}
