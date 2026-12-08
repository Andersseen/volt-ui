import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltToolbar, VoltToolbarButton } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-toolbar-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToolbar, VoltToolbarButton],
  templateUrl: './toolbar.demo.html',
})
export class ToolbarDemo {
  protected readonly bold = preserved('bold', false);
  protected readonly italic = preserved('italic', false);
}
