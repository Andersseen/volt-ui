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
import { LmnXIcon } from 'lumen-icons';

@Component({
  selector: 'app-drawer-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltDrawer,
    VoltDrawerContent,
    VoltDrawerTitle,
    VoltDrawerDescription,
    VoltDrawerOverlay,
    VoltDrawerClose,
    VoltButton,
    VoltSwitch,
    LmnXIcon,
  ],
  templateUrl: './drawer.demo.html',
})
export class DrawerDemo {
  readonly darkMode = signal(false);
  readonly notifications = signal(false);
}
