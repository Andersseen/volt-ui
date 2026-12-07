import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltSwitch, VoltLabel } from 'volt';

@Component({
  selector: 'app-switch-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSwitch, VoltLabel],
  templateUrl: './switch.demo.html',
})
export class SwitchDemo {
  readonly enabled = signal(false);
}
