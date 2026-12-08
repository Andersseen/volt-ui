import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltButton, VoltPopoverContent, VoltPopoverTrigger } from 'volt';

@Component({
  selector: 'app-popover-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltButton, VoltPopoverContent, VoltPopoverTrigger],
  templateUrl: './popover.demo.html',
})
export class PopoverDemo {}
