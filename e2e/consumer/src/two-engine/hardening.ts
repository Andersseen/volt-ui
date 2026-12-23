import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * Plan 29: a form control replaced under a mounted field, ten thousand options of which the first
 * and last 40% are disabled, and pagination at its boundaries. One template, both engines.
 */
interface Row {
  readonly id: number;
  readonly name: string;
  readonly disabled: boolean;
}

const COUNT = 10_000;
const ROWS: readonly Row[] = Array.from({ length: COUNT }, (_, id) => ({
  id,
  name: `Row ${id}`,
  disabled: id < COUNT * 0.4 || id >= COUNT * 0.6,
}));

const TEMPLATE = `
  <div class="grid max-w-md gap-6">
    <volt-form-field>
      <volt-label>Email</volt-label>
      <volt-input [formControl]="control()" />
      @if (control().touched && control().invalid) {
        <volt-error>Email is required</volt-error>
      }
    </volt-form-field>
    <volt-switch aria-label="Alerts" [formControl]="flag()" />
    <button type="button" class="rounded border px-3 py-2" (click)="swap()">Replace controls</button>
    <output data-testid="values">{{ control().value }}|{{ flag().value }}</output>

    <volt-combobox virtual label="Row" [items]="rows" [itemLabel]="name" [itemDisabled]="off"
      [itemSize]="36" />

    <volt-pagination aria-label="Pages" [(page)]="page" [pageCount]="3">
      <volt-pagination-previous />
      <volt-pagination-button [page]="1" />
      <volt-pagination-button [page]="2" />
      <volt-pagination-button [page]="3" />
      <volt-pagination-next />
    </volt-pagination>
    <output data-testid="page">{{ page() }}</output>
  </div>
`;

type Engine = typeof primitives;
const NAMES = [
  'VoltFormField',
  'VoltLabel',
  'VoltError',
  'VoltInput',
  'VoltSwitch',
  'VoltCombobox',
  'VoltPagination',
  'VoltPaginationButton',
  'VoltPaginationNext',
  'VoltPaginationPrevious',
] as const;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, ...NAMES.map(name => engine[name] as Type<unknown>)],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly rows = ROWS;
    protected readonly name = (row: Row) => row.name;
    protected readonly off = (row: Row) => row.disabled;
    protected readonly page = signal(2);
    protected readonly control = signal(new FormControl({ value: 'first', disabled: true }));
    protected readonly flag = signal(new FormControl({ value: false, disabled: true }));

    protected swap(): void {
      this.control.set(new FormControl({ value: '', disabled: false }, Validators.required));
      this.flag.set(new FormControl({ value: true, disabled: false }));
    }
  }
  return Fixture;
}

export const HardeningPrimitives = fixture('app-hardening-primitives', primitives);
export const HardeningQuartz = fixture('app-hardening-quartz', quartz as unknown as Engine);
