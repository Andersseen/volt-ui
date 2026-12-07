import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltRadioGroup, VoltRadioItem } from 'volt';

@Component({
  selector: 'app-radio-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltRadioGroup, VoltRadioItem],
  templateUrl: './radio.demo.html',
})
export class RadioDemo {}
