// A callback for another type than the items: must be a compile error.
import { Component } from '@angular/core';
import { VoltCombobox } from '@voltui/components';

@Component({
  selector: 'app-mistaken-options',
  imports: [VoltCombobox],
  template: `<volt-combobox [items]="countries" [itemLabel]="title" />`,
})
export class MistakenOptions {
  protected readonly countries = [{ id: 1, name: 'Spain' }];
  protected readonly title = (film: { title: string }) => film.title;
}
