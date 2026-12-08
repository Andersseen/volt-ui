import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltMeter,
  VoltMeterIndicator,
  VoltMeterLabel,
  VoltMeterTrack,
  VoltMeterValue,
} from 'volt';

@Component({
  selector: 'app-meter-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltMeter, VoltMeterTrack, VoltMeterIndicator, VoltMeterLabel, VoltMeterValue],
  templateUrl: './meter.demo.html',
})
export class MeterDemo {}
