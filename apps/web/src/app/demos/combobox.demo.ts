import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltCombobox } from 'volt';

@Component({
  selector: 'app-combobox-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltCombobox],
  templateUrl: './combobox.demo.html',
})
export class ComboboxDemo {
  readonly framework = signal('');
  readonly frameworks = ['Angular', 'React', 'Vue', 'Svelte'];
}
