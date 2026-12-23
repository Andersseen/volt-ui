// Code written before the inputs were generic (1.10 and earlier): all of it must keep compiling.
import { Component, signal, viewChild } from '@angular/core';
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
  selector: 'app-untyped-options',
  imports: IMPORTS,
  template: `
    <volt-combobox
      [items]="countries"
      [itemLabel]="label"
      [compareWith]="same"
      [itemDisabled]="off"
      [trackByFn]="track"
      [(value)]="country"
    />
    <volt-combobox [items]="countries" [itemLabel]="label" [(value)]="text" />
    <volt-combobox [items]="mixed" [(value)]="count" />
    <volt-combobox multiple [items]="strings" [(value)]="frozen" (valueChange)="changed($event)" />
    <volt-combobox [items]="[]" [(value)]="country" />

    <volt-select [(value)]="text" [displayWith]="label" />
    <volt-select [formControl]="control" [displayWith]="label" />
    <volt-select multiple [(value)]="frozen" />
    <volt-select value="es" #select>
      <volt-select-content>
        <volt-virtual-options [items]="frozen()" [itemLabel]="label">
          <ng-template let-item let-index="index">
            <volt-select-item [value]="item" [index]="index">{{ item }}</volt-select-item>
          </ng-template>
        </volt-virtual-options>
      </volt-select-content>
    </volt-select>
    {{ select.value() }}
  `,
})
export class UntypedOptions {
  protected readonly countries: Country[] = [];
  protected readonly strings = ['a'];
  protected readonly mixed: (string | number)[] = ['a', 1];
  protected readonly country = signal<Country | null>(null);
  protected readonly text = signal('');
  protected readonly control = new FormControl('');
  protected readonly count = signal<number | undefined>(1);
  protected readonly frozen = signal<readonly string[]>([]);
  protected readonly label = (item: unknown) => String(item);
  protected readonly same = (a: unknown, b: unknown) => a === b;
  protected readonly off = (item: unknown) => !item;
  protected readonly track = (index: number, item: unknown) => item ?? index;

  private readonly byClass = viewChild.required(VoltSelect);
  private readonly byName = viewChild<VoltSelect>('select');
  private readonly combobox = viewChild.required(VoltCombobox);

  protected changed(value: unknown): void {
    this.byClass().value.set({ any: 'value' });
    this.combobox().value.set(value);
    const select: VoltSelect | undefined = this.byName();
    const items: unknown[] = this.combobox().items();
    const label: (item: unknown) => string = this.combobox().itemLabel();
    label(select?.displayWith()(items[0]));
  }
}

export class ExtendedSelect extends VoltSelect {
  text(): string {
    return this.displayWith()(this.value());
  }
}
