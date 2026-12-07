import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltSlider } from 'volt';

@Component({
  selector: 'app-slider-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSlider],
  templateUrl: './slider.demo.html',
})
export class SliderDemo {
  readonly value = signal(40);
}
