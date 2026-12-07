import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  VoltAvatar,
  VoltCard,
  VoltNativeButton,
  VoltSeparator,
  VoltSidebar,
  VoltSidebarContent,
  VoltSidebarFooter,
  VoltSidebarGroup,
  VoltSidebarHeader,
  VoltSidebarItem,
  VoltSidebarService,
} from 'volt';
import {
  LmnAvatarIcon,
  LmnGridIcon,
  LmnHomeIcon,
  LmnMailIcon,
  LmnMenuIcon,
  LmnSearchIcon,
  LmnSettingsIcon,
} from 'lumen-icons';

@Component({
  selector: 'app-sidebar-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    VoltSidebar,
    VoltSidebarContent,
    VoltSidebarFooter,
    VoltSidebarGroup,
    VoltSidebarHeader,
    VoltSidebarItem,
    VoltAvatar,
    VoltCard,
    VoltNativeButton,
    VoltSeparator,
    LmnHomeIcon,
    LmnSettingsIcon,
    LmnMailIcon,
    LmnAvatarIcon,
    LmnGridIcon,
    LmnMenuIcon,
    LmnSearchIcon,
  ],
  templateUrl: './sidebar.demo.html',
})
export class SidebarDemo {
  sidebarService = inject(VoltSidebarService);
}
