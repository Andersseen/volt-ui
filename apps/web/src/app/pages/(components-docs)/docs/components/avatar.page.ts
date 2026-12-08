import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { AVATAR_USAGE } from '../../../../lib/snippets/usage';
import { AVATAR_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { AvatarDemo } from '../../../../demos/avatar.demo';

@Component({
  selector: 'app-avatar-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './avatar.component.html',
})
export default class AvatarPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly avatarApi = AVATAR_API;
  readonly avatarUsage = AVATAR_USAGE;

  protected readonly demoHost = AvatarDemo;
}
