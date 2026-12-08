import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { BADGE_USAGE } from '../../../../lib/snippets/usage';
import { BADGE_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { BadgeDemo } from '../../../../demos/badge.demo';

@Component({
  selector: 'app-badge-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './badge.component.html',
})
export default class BadgePage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly badgeApi = BADGE_API;
  readonly badgeUsage = BADGE_USAGE;

  protected readonly demoHost = BadgeDemo;
}
