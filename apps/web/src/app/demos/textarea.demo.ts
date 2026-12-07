import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltTextarea } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-textarea-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltTextarea],
  templateUrl: './textarea.demo.html',
})
export class TextareaDemo {
  readonly message = preserved('message', 'Write a short note...');
}
