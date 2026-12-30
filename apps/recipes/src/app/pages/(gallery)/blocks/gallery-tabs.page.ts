import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GalleryTabs } from '../../../blocks/gallery-tabs/gallery-tabs';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/gallery-tabs/gallery-tabs.ts?raw';
import dataSource from '../../../blocks/gallery-tabs/gallery-tabs.data.ts?raw';

@Component({
  selector: 'app-docs-block-gallery-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, GalleryTabs],
  template: `
    <app-block-showcase [block]="block" [code]="code" [files]="files">
      <app-gallery-tabs />
    </app-block-showcase>
  `,
})
export default class DocsBlockGalleryTabs {
  protected readonly block = blockBySlug('gallery-tabs');
  protected readonly code = toConsumerSource(source);
  protected readonly files = [{ name: 'gallery-tabs.data.ts', code: dataSource }];
}
