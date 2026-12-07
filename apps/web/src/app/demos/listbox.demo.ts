import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltListbox, VoltListboxHeader, VoltListboxOption, VoltListboxSection } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-listbox-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltListbox, VoltListboxHeader, VoltListboxOption, VoltListboxSection],
  templateUrl: './listbox.demo.html',
})
export class ListboxDemo {
  readonly selected = preserved('selected', ['angular']);
}
