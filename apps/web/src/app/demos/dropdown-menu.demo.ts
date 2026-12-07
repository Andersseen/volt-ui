import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltDropdownMenuTrigger,
  VoltDropdownMenu,
  VoltDropdownMenuItem,
  VoltDropdownMenuSeparator,
  VoltDropdownMenuLabel,
} from 'volt';
import { VoltButton } from 'volt';

@Component({
  selector: 'app-dropdown-menu-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltDropdownMenuTrigger,
    VoltDropdownMenu,
    VoltDropdownMenuItem,
    VoltDropdownMenuSeparator,
    VoltDropdownMenuLabel,
    VoltButton,
  ],
  templateUrl: './dropdown-menu.demo.html',
})
export class DropdownMenuDemo {}
