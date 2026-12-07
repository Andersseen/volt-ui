import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltTooltip, VoltTooltipContent } from 'volt';
import { VoltButton } from 'volt';

@Component({
  selector: 'app-tooltip-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltTooltip, VoltTooltipContent, VoltButton],
  templateUrl: './tooltip.demo.html',
})
export class TooltipDemo {}
