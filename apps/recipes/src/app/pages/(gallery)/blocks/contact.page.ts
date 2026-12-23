import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContactSplit } from '../../../blocks/contact-split/contact-split';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/contact-split/contact-split.ts?raw';

@Component({
  selector: 'app-docs-block-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, ContactSplit],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-contact-split />
    </app-block-showcase>
  `,
})
export default class DocsBlockContact {
  protected readonly block = blockBySlug('contact');
  protected readonly code = toConsumerSource(source);
}
