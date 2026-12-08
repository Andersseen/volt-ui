import { ChangeDetectionStrategy, Component } from '@angular/core';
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
import { preserved } from '../components/demo/demo-memory';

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
  readonly darkMode = preserved('darkMode', false);
  readonly notifications = preserved('notifications', false);
}
