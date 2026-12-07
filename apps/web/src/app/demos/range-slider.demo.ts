import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltRangeSlider } from 'volt';

@Component({
  selector: 'app-range-slider-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltRangeSlider],
  templateUrl: './range-slider.demo.html',
})
export class RangeSliderDemo {
  readonly low = signal(20);
  readonly high = signal(80);
}
