import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltSlider } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-slider-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSlider],
  templateUrl: './slider.demo.html',
})
export class SliderDemo {
  readonly value = preserved('value', 40);
}
