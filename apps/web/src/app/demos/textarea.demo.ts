import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltTextarea } from 'volt';

@Component({
  selector: 'app-textarea-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltTextarea],
  templateUrl: './textarea.demo.html',
})
export class TextareaDemo {
  readonly message = signal('Write a short note...');
}
