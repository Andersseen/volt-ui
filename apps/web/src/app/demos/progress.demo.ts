import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltProgress, VoltProgressLabel, VoltProgressValue } from 'volt';

@Component({
  selector: 'app-progress-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltProgress, VoltProgressLabel, VoltProgressValue],
  templateUrl: './progress.demo.html',
})
export class ProgressDemo {
  readonly value = signal(60);
}
