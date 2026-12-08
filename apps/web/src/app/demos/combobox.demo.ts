import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltCombobox } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-combobox-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltCombobox],
  templateUrl: './combobox.demo.html',
})
export class ComboboxDemo {
  readonly framework = preserved('framework', '');
  readonly frameworks = ['Angular', 'React', 'Vue', 'Svelte'];
}
