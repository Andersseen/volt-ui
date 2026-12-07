import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltToggleGroup, VoltToggleGroupItem } from 'volt';

@Component({
  selector: 'app-toggle-group-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToggleGroup, VoltToggleGroupItem],
  templateUrl: './toggle-group.demo.html',
})
export class ToggleGroupDemo {
  readonly value = signal(['bold']);
}
