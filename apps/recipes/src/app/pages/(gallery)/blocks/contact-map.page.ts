import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContactMap } from '../../../blocks/contact-map/contact-map';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/contact-map/contact-map.ts?raw';
import dataSource from '../../../blocks/contact-map/contact-map.data.ts?raw';

@Component({
  selector: 'app-docs-block-contact-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, ContactMap],
  template: `
    <app-block-showcase [block]="block" [code]="code" [files]="files">
      <app-contact-map />
    </app-block-showcase>
  `,
})
export default class DocsBlockContactMap {
  protected readonly block = blockBySlug('contact-map');
  protected readonly code = toConsumerSource(source);
  protected readonly files = [{ name: 'contact-map.data.ts', code: dataSource }];
}
