import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NavbarMarketing } from '../../../blocks/navbar-marketing/navbar-marketing';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/navbar-marketing/navbar-marketing.ts?raw';

@Component({
  selector: 'app-docs-block-navbar-marketing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, NavbarMarketing],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-navbar-marketing />
    </app-block-showcase>
  `,
})
export default class DocsBlockNavbarMarketing {
  protected readonly block = blockBySlug('navbar-marketing');
  protected readonly code = toConsumerSource(source);
}
