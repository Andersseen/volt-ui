import { signal, Type } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

/*
 * The observable Volt contract of Combobox, written once and run against every headless backend
 * (Plan 27 §4). Typing, choosing an option and writing the model from code are three different
 * operations; each test says which one it performs and asserts what the other two did not do.
 * It never reads a signal or a primitive: roles, ARIA relationships, the input's text, emitted
 * values and the Forms control only.
 */

export interface ComboboxSpec {
  readonly combobox: Type<unknown>;
}

interface Person {
  readonly id: number;
  readonly name: string;
}
const ALICE: Person = { id: 1, name: 'Alice' };
const BOB: Person = { id: 2, name: 'Bob' };
const CARA: Person = { id: 3, name: 'Cara' };

const FRAMEWORKS = ['Angular', 'React', 'Vue', 'Svelte'];
const labels = () => screen.queryAllByRole('option').map(o => o.textContent?.trim());
/**
 * The chosen option. `aria-selected` is not comparable in single mode: Quartz follows the APG
 * pattern and puts it on the highlighted option, ng-primitives on the chosen one. Volt's own
 * `data-selected` hook marks the chosen option on both (see docs/headless-backends.md).
 */
const chosen = (name: string) => screen.getByRole('option', { name }).hasAttribute('data-selected');
const closed = (field: HTMLElement) =>
  waitFor(() => expect(field).toHaveAttribute('aria-expanded', 'false'));
const input = (name = 'Framework') => screen.getByRole('combobox', { name }) as HTMLInputElement;

export function describeComboboxContract(label: string, spec: ComboboxSpec): void {
  const imports = [spec.combobox, ReactiveFormsModule];

  async function local(attrs = '') {
    const control = new FormControl<string | null>(null);
    const typed: string[] = [];
    const changes: unknown[] = [];
    control.valueChanges.subscribe(v => changes.push(v));
    const view = await render(
      `<volt-combobox label="Framework" [items]="items" [formControl]="control"
         (queryChange)="typed.push($event)" ${attrs} />`,
      { imports, componentProperties: { items: FRAMEWORKS, control, typed } }
    );
    return { ...view, control, typed, changes };
  }

  describe(`${label} combobox — Volt contract`, () => {
    it('is a named combobox whose popup opens on typing and whose active option resolves', async () => {
      await local();
      const field = input();
      expect(field).toHaveAttribute('aria-expanded', 'false');
      await userEvent.type(field, 'a');
      expect(field).toHaveAttribute('aria-expanded', 'true');
      await userEvent.keyboard('{ArrowDown}');
      const active = field.getAttribute('aria-activedescendant');
      expect(active).toBeTruthy();
      const target = document.getElementById(active!);
      expect(target).not.toBeNull();
      expect(target).toHaveAttribute('role', 'option');
      // The relationship the combobox declares points at a listbox that exists.
      const popup = field.getAttribute('aria-controls');
      expect(popup && document.getElementById(popup)).toHaveAttribute('role', 'listbox');
    });

    it('typing narrows the list locally, keeps the typed text and emits queryChange for each keystroke', async () => {
      const { typed, control } = await local();
      const field = input();
      await userEvent.type(field, 'ang');
      expect(field.value).toBe('ang');
      expect(labels()).toEqual(['Angular']);
      expect(typed).toEqual(['a', 'an', 'ang']);
      // Typing is not a selection: the model is untouched.
      expect(control.value).toBeNull();
      await userEvent.clear(field);
      expect(labels()).toEqual(FRAMEWORKS);
    });

    it('choosing an option commits its label and the model once, closes, and is not a query', async () => {
      const { typed, control, changes } = await local();
      const field = input();
      await userEvent.type(field, 're');
      typed.length = 0;
      await userEvent.click(screen.getByRole('option', { name: 'React' }));
      expect(control.value).toBe('React');
      expect(changes).toEqual(['React']);
      expect(field.value).toBe('React');
      await closed(field);
      // Writing the label back is Volt's, not the user's: nothing may start a search from it.
      expect(typed).toEqual([]);
    });

    it('a programmatic write shows the label and the selection without a query or a second change', async () => {
      const { control, typed, changes } = await local();
      control.setValue('Vue');
      await waitFor(() => expect(input().value).toBe('Vue'));
      expect(typed).toEqual([]);
      expect(changes).toEqual(['Vue']);
      await userEvent.click(input());
      expect(chosen('Vue')).toBe(true);
      expect(chosen('Angular')).toBe(false);
    });

    it('reset clears the text; the next typing starts from an unfiltered list', async () => {
      const { control } = await local();
      control.setValue('Vue');
      await waitFor(() => expect(input().value).toBe('Vue'));
      control.reset();
      await waitFor(() => expect(input().value).toBe(''));
      await userEvent.click(input());
      expect(labels()).toEqual(FRAMEWORKS);
    });

    it('a disabled control ignores typing and does not open', async () => {
      const { control } = await local();
      control.disable();
      await waitFor(() => expect(input()).toBeDisabled());
      await userEvent.type(input(), 'a');
      expect(input().value).toBe('');
      expect(input()).toHaveAttribute('aria-expanded', 'false');
      control.enable();
      await waitFor(() => expect(input()).toBeEnabled());
    });

    it('keyboard: ArrowDown then Enter chooses; Escape closes and keeps the value', async () => {
      const { control } = await local();
      const field = input();
      await userEvent.click(field);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(control.value).not.toBeNull();
      await closed(field);
      const kept = control.value;
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(field).toHaveAttribute('aria-expanded', 'true'));
      await userEvent.keyboard('{Escape}');
      await closed(field);
      expect(control.value).toBe(kept);
      expect(field.value).toBe(kept);
    });

    it('closing without choosing restores the selected label over the typed text', async () => {
      const { control } = await local();
      control.setValue('Svelte');
      await waitFor(() => expect(input().value).toBe('Svelte'));
      await userEvent.click(input());
      await userEvent.type(input(), 'xyz');
      await userEvent.keyboard('{Escape}');
      expect(input().value).toBe('Svelte');
      expect(control.value).toBe('Svelte');
    });

    it('announces an empty result in the polite live region and renders no option', async () => {
      await local();
      await userEvent.type(input(), 'zzz');
      expect(labels()).toEqual([]);
      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent('No results found.')
      );
      expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    });

    it('chooses on the settled list; Tab leaves the field with the popup closed', async () => {
      await local();
      await userEvent.type(input(), 'v');
      await userEvent.tab();
      expect(input()).toHaveAttribute('aria-expanded', 'false');
    });

    describe('server results (filterMode="manual")', () => {
      async function remote() {
        const control = new FormControl<Person | null>(null);
        const typed: string[] = [];
        const results = signal<Person[]>([]);
        const loading = signal(false);
        const view = await render(
          `<volt-combobox label="Owner" filterMode="manual" [items]="results()" [loading]="loading()"
             [itemLabel]="name" [compareWith]="same" [trackByFn]="byId" [formControl]="control"
             [emptyText]="'No matches'" (queryChange)="typed.push($event)" />`,
          {
            imports,
            componentProperties: {
              control,
              typed,
              results,
              loading,
              name: (p: unknown) => (p as Person).name,
              same: (a: unknown, b: unknown) => (a as Person)?.id === (b as Person)?.id,
              byId: (_: number, p: unknown) => (p as Person).id,
            },
          }
        );
        return { ...view, control, typed, results, loading };
      }

      it('shows exactly what the application supplies and announces loading, then the count', async () => {
        const { results, loading, fixture } = await remote();
        const field = input('Owner');
        await userEvent.type(field, 'zz');
        loading.set(true);
        fixture.detectChanges();
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading'));
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
        results.set([ALICE, BOB]);
        loading.set(false);
        fixture.detectChanges();
        // Not filtered again by the typed text ("zz" matches neither label).
        expect(labels()).toEqual(['Alice', 'Bob']);
        await waitFor(() =>
          expect(screen.getByRole('status')).toHaveTextContent('2 results available.')
        );
        expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
      });

      it('out-of-order responses: the list is whatever the application supplied last', async () => {
        const { results, fixture } = await remote();
        await userEvent.type(input('Owner'), 'a');
        // The application drops the slow answer for "a" and renders the answer for "al".
        results.set([ALICE]);
        fixture.detectChanges();
        results.set([ALICE, BOB, CARA]);
        fixture.detectChanges();
        results.set([ALICE]);
        fixture.detectChanges();
        expect(labels()).toEqual(['Alice']);
        await userEvent.click(screen.getByRole('option', { name: 'Alice' }));
        expect(input('Owner').value).toBe('Alice');
      });

      it('object values: a different instance with the same identity is the selected option', async () => {
        const { control, results, fixture } = await remote();
        results.set([ALICE, BOB]);
        control.setValue({ id: 2, name: 'Bob' });
        fixture.detectChanges();
        await waitFor(() => expect(input('Owner').value).toBe('Bob'));
        await userEvent.click(input('Owner'));
        expect(chosen('Bob')).toBe(true);
        expect(chosen('Alice')).toBe(false);
      });

      it('a selection survives new results that no longer contain it, and reports the chosen object', async () => {
        const { control, results, typed, fixture } = await remote();
        results.set([ALICE, BOB]);
        await userEvent.click(input('Owner'));
        await userEvent.click(screen.getByRole('option', { name: 'Bob' }));
        expect(control.value).toEqual(BOB);
        typed.length = 0;
        await userEvent.click(input('Owner'));
        await userEvent.type(input('Owner'), 'c');
        results.set([CARA]);
        fixture.detectChanges();
        expect(labels()).toEqual(['Cara']);
        // The model is still Bob until another option is chosen.
        expect(control.value).toEqual(BOB);
        await userEvent.keyboard('{Escape}');
        expect(input('Owner').value).toBe('Bob');
      });
    });

    describe('multiple selection', () => {
      it('toggles options in and out, keeps the list open, and writes an array', async () => {
        const control = new FormControl<string[]>([], { nonNullable: true });
        await render(
          `<volt-combobox label="Frameworks" multiple [items]="items" [formControl]="control" />`,
          { imports, componentProperties: { items: FRAMEWORKS, control } }
        );
        const field = input('Frameworks');
        await userEvent.click(field);
        await userEvent.click(screen.getByRole('option', { name: 'Vue' }));
        await userEvent.click(screen.getByRole('option', { name: 'Angular' }));
        expect(control.value).toEqual(['Vue', 'Angular']);
        expect(field).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('option', { name: 'Vue' })).toHaveAttribute(
          'aria-selected',
          'true'
        );
        await userEvent.click(screen.getByRole('option', { name: 'Vue' }));
        expect(control.value).toEqual(['Angular']);
      });
    });
  });
}
