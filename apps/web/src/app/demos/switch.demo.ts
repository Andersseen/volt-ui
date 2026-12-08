import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltSwitch, VoltLabel } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-switch-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSwitch, VoltLabel],
  templateUrl: './switch.demo.html',
})
export class SwitchDemo {
  readonly enabled = preserved('enabled', false);
}
