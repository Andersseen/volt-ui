import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AuthLogin } from '../../../blocks/auth-login/auth-login';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/auth-login/auth-login.ts?raw';

@Component({
  selector: 'app-docs-block-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, AuthLogin],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-auth-login />
    </app-block-showcase>
  `,
})
export default class DocsBlockLogin {
  protected readonly block = blockBySlug('login');
  protected readonly code = toConsumerSource(source);
}
