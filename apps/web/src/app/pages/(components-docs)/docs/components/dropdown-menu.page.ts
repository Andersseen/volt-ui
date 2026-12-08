import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { DROPDOWN_MENU_USAGE } from '../../../../lib/snippets/usage';
import { DROPDOWN_MENU_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { DropdownMenuDemo } from '../../../../demos/dropdown-menu.demo';

@Component({
  selector: 'app-dropdown-menu-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './dropdown-menu.component.html',
})
export default class DropdownMenuPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly dropdownMenuApi = DROPDOWN_MENU_API;
  readonly dropdownMenuUsage = DROPDOWN_MENU_USAGE;

  protected readonly demoHost = DropdownMenuDemo;
}
