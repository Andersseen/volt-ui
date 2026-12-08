import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltRangeSlider } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-range-slider-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltRangeSlider],
  templateUrl: './range-slider.demo.html',
})
export class RangeSliderDemo {
  readonly low = preserved('low', 20);
  readonly high = preserved('high', 80);
}
