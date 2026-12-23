/*
 * Long option lists, the same for both engines: only the rows on screen are mounted, and keyboard
 * navigation, selection and Forms work over the ones that are not.
 */
import { Component, signal, type Type, type WritableSignal } from '@angular/core';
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

type Disabled = (city: City) => boolean;

/** Which rows of a collection of `count` are disabled. */
const DISABLED: Record<string, (count: number) => Disabled> = {
  none: () => () => false,
  prefix: count => city => city.id < count / 2,
  suffix: count => city => city.id >= count / 2,
  'both ends': count => city => city.id < count * 0.4 || city.id >= count * 0.6,
  alternating: () => city => city.id % 2 === 0,
  middle: count => city => city.id > 2 && city.id < count - 3,
  all: () => () => true,
};

/** Rows on screen, the overscan at each edge, and the few rows a list keeps for the next key. */
const MOUNTED_LIMIT = 20;

interface VirtualHost {
  control: FormControl<City | null>;
  items: WritableSignal<City[]>;
  disabled: WritableSignal<(city: unknown) => boolean>;
}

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
              [itemDisabled]="disabled()"
              [itemSize]="30"
              [height]="120"
            >
              <ng-template let-city let-index="index">
                <volt-select-item [value]="city" [index]="index" [disabled]="disabled()(city)">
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
      readonly disabled = signal((city: unknown) => disabled(city as City));
    }
    return Host;
  }

  function comboboxHost(items: City[], disabled: (city: City) => boolean = () => false) {
    @Component({
      imports: [ReactiveFormsModule, kit.combobox],
      template: `
        <volt-combobox
          [formControl]="control"
          [items]="items()"
          [itemLabel]="label"
          [itemDisabled]="disabled()"
          [itemSize]="30"
          virtual
          label="City"
        />
      `,
    })
    class Host {
      readonly control = new FormControl<City | null>(null);
      readonly items = signal(items);
      readonly label = (city: unknown) => (city as City | null)?.name ?? '';
      readonly disabled = signal((city: unknown) => disabled(city as City));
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

  for (const kind of ['select', 'combobox'] as const) {
    // An editable field keeps plain Home and End for its caret in Quartz; Ctrl reaches the list in both.
    const key = (name: 'Home' | 'End') =>
      kind === 'select' ? `{${name}}` : `{Control>}{${name}}{/Control}`;
    const host = (items: City[], disabled?: Disabled) =>
      kind === 'select' ? selectHost(items, disabled) : comboboxHost(items, disabled);

    /** Opens the list from the keyboard, which activates its first enabled row. */
    async function open(items: City[], disabled?: Disabled) {
      const user = userEvent.setup();
      const { fixture } = await render(host(items, disabled));
      const control = screen.getByRole('combobox', { name: 'City' });
      if (kind === 'select') {
        control.focus();
        await user.keyboard('{Enter}');
      } else {
        await user.click(control);
      }
      if (items.length) await waitFor(() => expect(rowCount()).toBeGreaterThan(0));
      // The list takes the keys once it has pointed at a row, one frame after the rows appear.
      if (items.some(city => !disabled?.(city))) {
        await waitFor(() => expect(activeOption(control)).not.toBeNull());
      }
      return { user, control, fixture, state: fixture.componentInstance as VirtualHost };
    }

    describe(`${engine}: ${kind} window and logical navigation`, () => {
      for (const count of [0, 1, 100, 1_000, 10_000]) {
        for (const [pattern, of] of Object.entries(DISABLED)) {
          it(`${count} rows, ${pattern} disabled: mounts a bounded window and reaches both enabled ends`, async () => {
            const items = cities(count);
            const disabled = of(count);
            const enabled = items.filter(city => !disabled(city));
            const { user, control } = await open(items, disabled);
            const bounded = () => expect(rowCount()).toBeLessThanOrEqual(MOUNTED_LIMIT);

            bounded();
            if (!enabled.length) {
              await user.keyboard(`${key('End')}{ArrowDown}${key('Home')}{ArrowUp}`);
              expect(activeOption(control)).toBeNull();
              bounded();
              return;
            }
            const first = enabled[0].name;
            const last = enabled[enabled.length - 1].name;
            await waitFor(() => expect(activeName(control)).toBe(first));

            await user.keyboard(key('End'));
            await waitFor(() => expect(activeName(control)).toBe(last));
            bounded();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect([first, last]).toContain(activeName(control)));

            await user.keyboard(key('Home'));
            await waitFor(() => expect(activeName(control)).toBe(first));
            if (enabled.length > 1) {
              await user.keyboard('{ArrowDown}');
              await waitFor(() => expect(activeName(control)).toBe(enabled[1].name));
            }
            bounded();
            const option = activeOption(control)!;
            const id = Number(option.textContent!.trim().slice('City '.length));
            expect(option.getAttribute('aria-posinset')).toBe(String(id + 1));
            expect(option.getAttribute('aria-setsize')).toBe(String(count));
          });
        }
      }

      it('steps over a disabled run longer than the window', async () => {
        const { user, control } = await open(cities(1_000), city => city.id > 2 && city.id < 900);

        for (let step = 0; step < 3; step++) await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(activeName(control)).toBe('City 900'));
        await user.keyboard('{ArrowUp}');
        await waitFor(() => expect(activeName(control)).toBe('City 2'));
      });

      it('keeps the active row when rows before it change their disabled state', async () => {
        const { user, control, fixture, state } = await open(cities(1_000), city => city.id < 500);
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(activeName(control)).toBe('City 501'));

        state.disabled.set(city => (city as City).id < 100);
        await fixture.whenStable();

        await waitFor(() => expect(activeName(control)).toBe('City 501'));
        await user.keyboard(key('Home'));
        await waitFor(() => expect(activeName(control)).toBe('City 100'));
      });

      it('never leaves the active reference on a row that became disabled', async () => {
        const { user, control, fixture, state } = await open(cities(1_000));
        await user.keyboard('{ArrowDown}{ArrowDown}');
        await waitFor(() => expect(activeName(control)).toBe('City 2'));

        state.disabled.set(city => (city as City).id === 2);
        await fixture.whenStable();

        await waitFor(() => expect(activeName(control)).not.toBe('City 2'));
        await user.keyboard(key('End'));
        await waitFor(() => expect(activeName(control)).toBe('City 999'));
      });

      it('opens at a selected row outside the first window, past a disabled prefix', async () => {
        const user = userEvent.setup();
        const items = cities(1_000);
        const { fixture } = await render(host(items, city => city.id < 500));
        const state = fixture.componentInstance as VirtualHost;
        state.control.setValue(items[800]);
        await fixture.whenStable();
        const control = screen.getByRole('combobox', { name: 'City' });

        await user.click(control);

        await waitFor(() => expect(activeName(control)).toBe('City 800'));
        expect(rowCount()).toBeLessThanOrEqual(MOUNTED_LIMIT);
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(activeName(control)).toBe('City 801'));
      });

      it('replaces the collection while the list is scrolled', async () => {
        const { user, control, fixture, state } = await open(cities(1_000));
        await user.keyboard(key('End'));
        await waitFor(() => expect(activeName(control)).toBe('City 999'));

        state.items.set(cities(50).map(city => ({ id: city.id, name: `Town ${city.id}` })));
        await fixture.whenStable();

        await waitFor(() =>
          expect(optionNames().every(name => name?.startsWith('Town'))).toBe(true)
        );
        expect(rowCount()).toBeLessThanOrEqual(MOUNTED_LIMIT);
        await user.keyboard(key('End'));
        await waitFor(() => expect(activeName(control)).toBe('Town 49'));
      });

      it('scrolls with the mouse without moving the keyboard position to another row', async () => {
        const { user, control, fixture, state } = await open(cities(1_000));
        for (let step = 0; step < 5; step++) await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(activeName(control)).toBe('City 5'));

        const viewport = document.querySelector<HTMLElement>('[data-virtual-viewport]')!;
        viewport.scrollTop = 15_000;
        viewport.dispatchEvent(new Event('scroll'));
        await fixture.whenStable();
        expect(optionNames()).toContain('City 501');

        // The reference names the row that is active, or nothing: never a row that only came into view.
        expect([undefined, 'City 5']).toContain(activeName(control));
        await user.keyboard('{Enter}');
        expect([undefined, 5]).toContain(state.control.value?.id);
      });

      it('selects the row under the pointer, not the one with its number', async () => {
        const { user, state } = await open(cities(1_000), city => city.id < 500 && city.id !== 3);

        await user.click(screen.getByRole('option', { name: 'City 3' }));

        await waitFor(() => expect(state.control.value?.id).toBe(3));
      });
    });
  }

  it(`${engine}: reads the disabled state of the collection once per change, not per key`, async () => {
    const user = userEvent.setup();
    let calls = 0;
    await render(
      selectHost(cities(10_000), city => {
        calls++;
        return city.id < 100;
      })
    );
    const control = screen.getByRole('combobox', { name: 'City' });
    control.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(activeName(control)).toBe('City 100'));

    calls = 0;
    for (let step = 0; step < 20; step++) await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(activeName(control)).toBe('City 120'));
    // Only the rows that were mounted on the way are asked again.
    expect(calls).toBeLessThan(1_000);
  });

  it(`${engine}: a combobox that is not virtualized opens at its selected option too`, async () => {
    const user = userEvent.setup();
    @Component({
      imports: [ReactiveFormsModule, kit.combobox],
      template: `<volt-combobox [formControl]="control" [items]="items" label="City" />`,
    })
    class Host {
      readonly control = new FormControl('Lviv');
      readonly items = ['Kyiv', 'Odesa', 'Lviv', 'Dnipro'];
    }
    await render(Host);
    const control = screen.getByRole('combobox', { name: 'City' });

    await user.click(control);

    await waitFor(() => expect(activeName(control)).toBe('Lviv'));
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(activeName(control)).toBe('Dnipro'));
  });

  it(`${engine}: navigates server results that do not contain the typed text`, async () => {
    const user = userEvent.setup();
    @Component({
      imports: [ReactiveFormsModule, kit.combobox],
      template: `
        <volt-combobox
          [items]="items"
          [itemLabel]="name"
          filterMode="manual"
          virtual
          label="City"
        />
      `,
    })
    class Host {
      readonly items = cities(300);
      readonly name = (city: unknown) => (city as City).name;
    }
    await render(Host);
    const control = screen.getByRole('combobox', { name: 'City' });

    await user.type(control, 'capital');
    await waitFor(() => expect(activeName(control)).toBe('City 0'));
    expect(activeOption(control)!.getAttribute('aria-setsize')).toBe('300');
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(activeName(control)).toBe('City 1'));
  });

  it(`${engine}: filters past a disabled prefix while open`, async () => {
    const user = userEvent.setup();
    await render(comboboxHost(cities(1_000), city => city.id < 500));
    const control = screen.getByRole('combobox', { name: 'City' });
    await user.click(control);
    await waitFor(() => expect(activeName(control)).toBe('City 500'));

    await user.type(control, 'City 99');
    await waitFor(() => expect(optionNames()).toContain('City 999'));
    await user.keyboard('{Control>}{Home}{/Control}');
    await waitFor(() => expect(activeName(control)).toBe('City 990'));
    await user.keyboard('{Enter}');
    await waitFor(() => expect((control as HTMLInputElement).value).toBe('City 990'));
  });
}
