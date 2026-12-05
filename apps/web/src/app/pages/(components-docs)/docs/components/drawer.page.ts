import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  VoltDrawer,
  VoltDrawerContent,
  VoltDrawerTitle,
  VoltDrawerDescription,
  VoltDrawerOverlay,
  VoltDrawerClose,
  VoltButton,
  VoltSwitch,
} from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { LmnXIcon } from 'lumen-icons';
import { DRAWER_USAGE } from '../../../../lib/snippets/usage';
import { DRAWER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-drawer-demo',
  standalone: true,
  imports: [
    ComponentSourceViewer,
    VoltDrawer,
    VoltDrawerContent,
    VoltDrawerTitle,
    VoltDrawerDescription,
    VoltDrawerOverlay,
    VoltDrawerClose,
    VoltButton,
    VoltSwitch,
    CodePanel,
    LmnXIcon,
    ApiReference,
  ],
  templateUrl: './drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class DrawerDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly drawerApi = DRAWER_API;
  readonly drawerUsage = DRAWER_USAGE;
  readonly darkMode = signal(false);
  readonly notifications = signal(false);
}
