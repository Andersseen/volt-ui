import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltBadge } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { BADGE_USAGE } from '../../../../lib/snippets/usage';
import { BADGE_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-badge-demo',
  standalone: true,
  imports: [ComponentSourceViewer, VoltBadge, CodePanel, ApiReference],
  templateUrl: './badge.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class BadgeDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly badgeApi = BADGE_API;
  readonly badgeUsage = BADGE_USAGE;
}
