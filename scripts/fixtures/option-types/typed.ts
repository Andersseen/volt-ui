// Callbacks written with the application's own type, no conversion. Compiled by scripts/check-option-types.mjs.
import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  VoltCombobox,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltVirtualOptions,
} from '@voltui/components';

interface Country {
  id: number;
  name: string;
}

const IMPORTS = [
  ReactiveFormsModule,
  VoltCombobox,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltVirtualOptions,
];

@Component({
  selector: 'app-typed-options',
  imports: IMPORTS,
  template: `
    <volt-combobox
      [items]="countries"
      [itemLabel]="label"
      [compareWith]="same"
      [itemDisabled]="far"
      [trackByFn]="track"
      [(value)]="country"
    />
    <volt-combobox multiple [items]="countries" [itemLabel]="label" [(value)]="several" />
    <volt-combobox virtual [items]="countries" [itemLabel]="label" [formControl]="control" />

    <volt-select [(value)]="country" [displayWith]="label" [compareWith]="same" />
    <volt-select multiple [(value)]="several" [displayWith]="label" />
    <volt-select [formControl]="control" [displayWith]="label">
      <volt-select-content>
        <volt-virtual-options [items]="countries" [itemLabel]="label" [itemDisabled]="far">
          <ng-template let-country let-index="index">
            <volt-select-item [value]="country" [index]="index">{{
              country.name
            }}</volt-select-item>
          </ng-template>
        </volt-virtual-options>
      </volt-select-content>
    </volt-select>
  `,
})
export class TypedOptions {
  protected readonly countries: Country[] = [{ id: 1, name: 'Spain' }];
  protected readonly country = signal<Country | null>(null);
  protected readonly several = signal<Country[]>([]);
  protected readonly control = new FormControl<Country | null>(null);
  protected readonly label = (country: Country) => country.name;
  protected readonly same = (a: Country, b: Country) => a.id === b.id;
  protected readonly far = (country: Country) => country.id > 100;
  protected readonly track = (_index: number, country: Country) => country.id;
}
