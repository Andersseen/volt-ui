import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltProgress, VoltProgressLabel, VoltProgressValue } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-progress-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltProgress, VoltProgressLabel, VoltProgressValue],
  templateUrl: './progress.demo.html',
})
export class ProgressDemo {
  readonly value = preserved('value', 60);
}
