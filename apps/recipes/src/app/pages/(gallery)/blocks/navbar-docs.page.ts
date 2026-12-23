import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NavbarDocs } from '../../../blocks/navbar-docs/navbar-docs';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/navbar-docs/navbar-docs.ts?raw';

@Component({
  selector: 'app-docs-block-navbar-docs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, NavbarDocs],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-navbar-docs />
    </app-block-showcase>
  `,
})
export default class DocsBlockNavbarDocs {
  protected readonly block = blockBySlug('navbar-docs');
  protected readonly code = toConsumerSource(source);
}
