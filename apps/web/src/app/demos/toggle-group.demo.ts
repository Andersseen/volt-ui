import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltToggleGroup, VoltToggleGroupItem } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-toggle-group-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToggleGroup, VoltToggleGroupItem],
  templateUrl: './toggle-group.demo.html',
})
export class ToggleGroupDemo {
  readonly value = preserved('value', ['bold']);
}
