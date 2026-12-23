import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NavbarApp } from '../../../blocks/navbar-app/navbar-app';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/navbar-app/navbar-app.ts?raw';

@Component({
  selector: 'app-docs-block-navbar-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, NavbarApp],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-navbar-app />
    </app-block-showcase>
  `,
})
export default class DocsBlockNavbarApp {
  protected readonly block = blockBySlug('navbar-app');
  protected readonly code = toConsumerSource(source);
}
