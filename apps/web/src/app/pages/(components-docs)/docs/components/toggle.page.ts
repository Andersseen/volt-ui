import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltToggle } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TOGGLE_USAGE } from '../../../../lib/snippets/usage';
import { TOGGLE_API } from '../../../../lib/api-reference.generated';
import { LmnBoldIcon, LmnItalicIcon } from 'lumen-icons';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-toggle-demo',
  standalone: true,
  imports: [ComponentSourceViewer, VoltToggle, CodePanel, LmnItalicIcon, LmnBoldIcon, ApiReference],
  templateUrl: './toggle.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class ToggleDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly toggleApi = TOGGLE_API;
  italic = signal(false);
  bold = signal(true);
  readonly toggleUsage = TOGGLE_USAGE;
}
