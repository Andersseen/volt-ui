import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltDropdownMenuTrigger,
  VoltDropdownMenu,
  VoltDropdownMenuItem,
  VoltDropdownMenuSeparator,
  VoltDropdownMenuLabel,
} from 'volt';
import { VoltButton } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { DROPDOWN_MENU_USAGE } from '../../../../lib/snippets/usage';
import { DROPDOWN_MENU_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-dropdown-menu-demo',
  standalone: true,
  imports: [
    ComponentSourceViewer,
    VoltDropdownMenuTrigger,
    VoltDropdownMenu,
    VoltDropdownMenuItem,
    VoltDropdownMenuSeparator,
    VoltDropdownMenuLabel,
    VoltButton,
    CodePanel,
    ApiReference,
  ],
  templateUrl: './dropdown-menu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class DropdownMenuDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly dropdownMenuApi = DROPDOWN_MENU_API;
  readonly dropdownMenuUsage = DROPDOWN_MENU_USAGE;
}
