import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltSeparator } from 'volt';

@Component({
  selector: 'app-separator-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSeparator],
  templateUrl: './separator.demo.html',
})
export class SeparatorDemo {}
