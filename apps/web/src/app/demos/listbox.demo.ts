import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltListbox, VoltListboxHeader, VoltListboxOption, VoltListboxSection } from 'volt';

@Component({
  selector: 'app-listbox-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltListbox, VoltListboxHeader, VoltListboxOption, VoltListboxSection],
  templateUrl: './listbox.demo.html',
})
export class ListboxDemo {
  readonly selected = signal(['angular']);
}
