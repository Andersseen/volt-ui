/*
 * Long option lists, the same for both engines: only the rows on screen are mounted, and keyboard
 * navigation, selection and Forms work over the ones that are not.
 */
import { Component, signal, type Type } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { VoltVirtualOptions } from '../src/lib/virtual-options';

export interface VirtualKit {
  select: Type<unknown>;
  content: Type<unknown>;
  item: Type<unknown>;
  combobox: Type<unknown>;
}

interface City {
  id: number;
  name: string;
}

const cities = (count: number): City[] =>
  Array.from({ length: count }, (_, id) => ({ id, name: `City ${id}` }));

const rowCount = () => document.querySelectorAll('[role="option"]').length;
const optionNames = () =>
  [...document.querySelectorAll('[role="option"]')].map(o => o.textContent?.trim());

/** The option the control points at, or `null` if the reference dangles. */
function activeOption(control: HTMLElement): HTMLElement | null {
  const listbox = document.querySelector('[role="listbox"]');
  const id =
    control.getAttribute('aria-activedescendant') ??
    listbox?.getAttribute('aria-activedescendant') ??
    document.activeElement?.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id) : null;
}

const activeName = (control: HTMLElement) => activeOption(control)?.textContent?.trim();

export function describeVirtualSelectionContract(engine: string, kit: VirtualKit): void {
  function selectHost(items: City[], disabled: (city: City) => boolean = () => false) {
    @Component({
      imports: [ReactiveFormsModule, kit.select, kit.content, kit.item, VoltVirtualOptions],
      template: `
        <volt-select
          [formControl]="control"
          [displayWith]="label"
          aria-label="City"
          placeholder="Pick"
        >
          <volt-select-content>
            <volt-virtual-options
              [items]="items()"
              [itemLabel]="label"
              [itemDisabled]="disabled"
              [itemSize]="30"
              [height]="120"
            >
              <ng-template let-city let-index="index">
                <volt-select-item [value]="city" [index]="index" [disabled]="disabled(city)">
                  {{ city.name }}
                </volt-select-item>
              </ng-template>
            </volt-virtual-options>
          </volt-select-content>
        </volt-select>
      `,
    })
    class Host {
      readonly control = new FormControl<City | null>(null);
      readonly items = signal(items);
      readonly label = (city: unknown) => (city as City | null)?.name ?? '';
      readonly disabled = (city: unknown) => disabled(city as City);
    }
    return Host;
  }

  function comboboxHost(items: City[]) {
    @Component({
      imports: [ReactiveFormsModule, kit.combobox],
      template: `
        <volt-combobox
          [formControl]="control"
          [items]="items"
          [itemLabel]="label"
          [itemSize]="30"
          virtual
          label="City"
        />
      `,
    })
    class Host {
      readonly control = new FormControl<City | null>(null);
      readonly items = items;
      readonly label = (city: unknown) => (city as City | null)?.name ?? '';
    }
    return Host;
  }

  describe(`${engine}: virtualized select`, () => {
    it('mounts a window, not the collection, and reports each row position in it', async () => {
      const user = userEvent.setup();
      await render(selectHost(cities(10_000)));

      await user.click(screen.getByRole('combobox', { name: 'City' }));
      await waitFor(() => expect(rowCount()).toBeGreaterThan(0));

      expect(rowCount()).toBeLessThan(30);
      const first = screen.getByRole('option', { name: 'City 0' });
      expect(first.getAttribute('aria-posinset')).toBe('1');
      expect(first.getAttribute('aria-setsize')).toBe('10000');
    });

    it('moves to the ends with Home and End and selects a row that was not mounted', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(selectHost(cities(1_000)));
      const trigger = screen.getByRole('combobox', { name: 'City' });

      trigger.focus();
      await user.keyboard('{Enter}');
      await waitFor(() => expect(activeName(trigger)).toBe('City 0'));

      await user.keyboard('{End}');
      await waitFor(() => expect(activeName(trigger)).toBe('City 999'));
      expect(rowCount()).toBeLessThan(30);

      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(activeName(trigger)).toBe('City 998'));

      await user.keyboard('{Enter}');
      await waitFor(() => expect(trigger.textContent).toContain('City 998'));
      expect((fixture.componentInstance as { control: FormControl<City> }).control.value.id).toBe(
        998
      );
    });

    it('arrows across the edge of the mounted window', async () => {
      const user = userEvent.setup();
      await render(selectHost(cities(1_000)));
      const trigger = screen.getByRole('combobox', { name: 'City' });

      trigger.focus();
      await user.keyboard('{Enter}');
      await waitFor(() => expect(activeName(trigger)).toBe('City 0'));
      for (let step = 0; step < 12; step++) await user.keyboard('{ArrowDown}');

      await waitFor(() => expect(activeName(trigger)).toBe('City 12'));
    });

    it('skips disabled rows, including at the ends', async () => {
      const user = userEvent.setup();
      await render(selectHost(cities(500), city => city.id === 0 || city.id === 499));
      const trigger = screen.getByRole('combobox', { name: 'City' });

      trigger.focus();
      await user.keyboard('{Enter}');
      await waitFor(() => expect(activeName(trigger)).toBe('City 1'));

      await user.keyboard('{End}');
      await waitFor(() => expect(activeName(trigger)).toBe('City 498'));

      await user.keyboard('{Home}');
      await waitFor(() => expect(activeName(trigger)).toBe('City 1'));
    });

    it('reopens at a value set by the form while it was off screen', async () => {
      const user = userEvent.setup();
      const items = cities(1_000);
      const { fixture } = await render(selectHost(items));
      const trigger = screen.getByRole('combobox', { name: 'City' });

      (fixture.componentInstance as { control: FormControl<City> }).control.setValue(items[700]);
      await fixture.whenStable();
      expect(trigger.textContent).toContain('City 700');

      await user.click(trigger);

      await waitFor(() => expect(optionNames()).toContain('City 700'));
      expect(screen.getByRole('option', { name: 'City 700' }).getAttribute('aria-selected')).toBe(
        'true'
      );
      await waitFor(() => expect(activeName(trigger)).toBe('City 700'));
    });

    it('follows a replaced collection', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(selectHost(cities(1_000)));
      const host = fixture.componentInstance as { items: ReturnType<typeof signal<City[]>> };

      host.items.set([{ id: 5, name: 'Only one' }]);
      await fixture.whenStable();
      await user.click(screen.getByRole('combobox', { name: 'City' }));

      await waitFor(() => expect(optionNames()).toEqual(['Only one']));
    });
  });

  describe(`${engine}: virtualized combobox`, () => {
    it('filters the whole collection, not the mounted rows', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(comboboxHost(cities(10_000)));
      const input = screen.getByRole('combobox', { name: 'City' });

      await user.click(input);
      await waitFor(() => expect(rowCount()).toBeGreaterThan(0));
      expect(rowCount()).toBeLessThan(30);

      await user.type(input, '9999');
      await waitFor(() => expect(optionNames()).toEqual(['City 9999']));

      await user.click(screen.getByRole('option', { name: 'City 9999' }));
      expect((fixture.componentInstance as { control: FormControl<City> }).control.value.id).toBe(
        9999
      );
    });

    it('states each mounted row as a part of the filtered list', async () => {
      const user = userEvent.setup();
      await render(comboboxHost(cities(10_000)));
      const input = screen.getByRole('combobox', { name: 'City' });
      const place = (name: string) => {
        const option = screen.getByRole('option', { name });
        return [option.getAttribute('aria-posinset'), option.getAttribute('aria-setsize')];
      };

      await user.click(input);
      await waitFor(() => expect(place('City 0')).toEqual(['1', '10000']));
      // 111 names contain "City 99": itself, 990–999 and 9900–9999.
      await user.type(input, 'City 99');
      await waitFor(() => expect(place('City 990')).toEqual(['2', '111']));
    });

    it('reaches the last row by keyboard and selects it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(comboboxHost(cities(1_000)));
      const input = screen.getByRole('combobox', { name: 'City' });

      await user.click(input);
      await waitFor(() => expect(rowCount()).toBeGreaterThan(0));
      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(activeName(input)).toBe('City 999'));
      await user.keyboard('{Enter}');

      await waitFor(() =>
        expect(
          (fixture.componentInstance as { control: FormControl<City> }).control.value?.id
        ).toBe(999)
      );
    });
  });
}
