import { Component, type Type } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import {
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltSelectLabel,
  VoltSelectSeparator,
  VoltTable,
  VoltTableBody,
  VoltTableCaption,
  VoltTableCell,
  VoltTableHead,
  VoltTableHeader,
  VoltTableRow,
} from 'volt';
import { SELECT_USAGE, TABLE_USAGE } from './usage';

/** The published template itself, so the example a visitor copies is what is checked. */
const templateOf = (usage: string) => /template: `([\s\S]*?)`,\n\}\)/.exec(usage)![1];

const example = (usage: string, imports: Type<unknown>[], fields: object) => {
  @Component({ imports, template: templateOf(usage) })
  class Example {
    constructor() {
      Object.assign(this, fields);
    }
  }
  return Example;
};

describe('usage examples', () => {
  it('Select is named, and shows the text of its initial value', async () => {
    const imports = [
      ReactiveFormsModule,
      VoltSelect,
      VoltSelectContent,
      VoltSelectItem,
      VoltSelectLabel,
      VoltSelectSeparator,
    ];
    await render(
      example(SELECT_USAGE, imports, {
        selected: new FormControl('banana', { nonNullable: true }),
        labelOf: (value: unknown) => (value === 'banana' ? 'Banana' : String(value)),
      })
    );

    expect(screen.getByRole('combobox', { name: 'Produce' })).toHaveTextContent('Banana');
  });

  it('Table scrolls in a named region the keyboard can reach', async () => {
    const imports = [
      VoltTable,
      VoltTableHeader,
      VoltTableBody,
      VoltTableRow,
      VoltTableHead,
      VoltTableCell,
      VoltTableCaption,
    ];
    await render(example(TABLE_USAGE, imports, {}));

    const region = screen.getByRole('region', { name: 'Recent invoices' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toContainElement(screen.getByRole('table'));
  });
});
