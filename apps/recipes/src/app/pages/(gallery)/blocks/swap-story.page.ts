import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SwapStory } from '../../../blocks/swap-story/swap-story';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/swap-story/swap-story.ts?raw';
import dataSource from '../../../blocks/swap-story/swap-story.data.ts?raw';

@Component({
  selector: 'app-docs-block-swap-story',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, SwapStory],
  template: `
    <app-block-showcase [block]="block" [code]="code" [files]="files">
      <app-swap-story />
    </app-block-showcase>
  `,
})
export default class DocsBlockSwapStory {
  protected readonly block = blockBySlug('swap-story');
  protected readonly code = toConsumerSource(source);
  protected readonly files = [{ name: 'swap-story.data.ts', code: dataSource }];
}
