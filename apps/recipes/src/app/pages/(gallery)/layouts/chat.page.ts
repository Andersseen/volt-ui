import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ChatLayout } from '../../../layouts/chat/chat';
import { LayoutShowcase } from '../../../components/layout-showcase';
import { layoutBySlug } from '../../../lib/layouts-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../layouts/chat/chat.ts?raw';

@Component({
  selector: 'app-docs-layout-chat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LayoutShowcase, ChatLayout],
  template: `
    <app-layout-showcase [layout]="layout" [code]="code">
      <app-chat-layout />
    </app-layout-showcase>
  `,
})
export default class DocsLayoutChat {
  protected readonly layout = layoutBySlug('chat');
  protected readonly code = toConsumerSource(source);
}
