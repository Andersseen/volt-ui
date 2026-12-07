import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltToggle } from 'volt';
import { LmnBoldIcon, LmnItalicIcon } from 'lumen-icons';

@Component({
  selector: 'app-toggle-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToggle, LmnItalicIcon, LmnBoldIcon],
  templateUrl: './toggle.demo.html',
})
export class ToggleDemo {
  italic = signal(false);
  bold = signal(true);
}
