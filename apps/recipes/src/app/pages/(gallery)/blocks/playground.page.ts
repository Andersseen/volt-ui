import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ConfigPlayground } from '../../../blocks/config-playground/config-playground';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/config-playground/config-playground.ts?raw';

@Component({
  selector: 'app-docs-block-playground',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, ConfigPlayground],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-config-playground />
    </app-block-showcase>
  `,
})
export default class DocsBlockPlayground {
  protected readonly block = blockBySlug('playground');
  protected readonly code = toConsumerSource(source);
}
