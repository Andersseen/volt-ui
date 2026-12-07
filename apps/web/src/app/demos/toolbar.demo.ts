import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltToolbar, VoltToolbarButton } from 'volt';

@Component({
  selector: 'app-toolbar-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToolbar, VoltToolbarButton],
  templateUrl: './toolbar.demo.html',
})
export class ToolbarDemo {
  protected readonly bold = signal(false);
  protected readonly italic = signal(false);
}
