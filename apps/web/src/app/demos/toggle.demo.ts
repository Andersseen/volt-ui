import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltToggle } from 'volt';
import { LmnBoldIcon, LmnItalicIcon } from 'lumen-icons';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-toggle-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToggle, LmnItalicIcon, LmnBoldIcon],
  templateUrl: './toggle.demo.html',
})
export class ToggleDemo {
  italic = preserved('italic', false);
  bold = preserved('bold', true);
}
