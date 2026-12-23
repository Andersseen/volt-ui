import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { render, waitFor } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';

/*
 * What a control must do when the Forms control behind it is replaced: `[formControl]="current()"`
 * pointing somewhere else, `group.setControl()`, another `[formGroup]`, a reordered `FormArray`.
 * Written once and run against both headless backends (`lib/quartz/ngp-and-quartz-dynamic-control.spec.ts`).
 *
 * Everything is read from the DOM: `aria-invalid`, whether the control is operable, and the Form
 * Field's status and error. No test forces change detection: the notification has to come from the
 * component, or a zoneless OnPush application would never see it either.
 */

export interface DynamicControlSpec {
  readonly field: Type<unknown>;
  readonly label: Type<unknown>;
  readonly error: Type<unknown>;
  readonly controls: readonly Type<unknown>[];
  /**
   * Families whose headless directive sits on the element of the Forms directive and keeps its own
   * subscription to the first control until the component is destroyed. Volt cannot release it; it
   * only makes the engine read the current control again.
   */
  readonly engineKeepsFirstControl?: readonly string[];
}

export interface DynamicControlKind {
  readonly name: string;
  /** The control's markup, with the Forms binding in `attrs`. */
  readonly markup: (attrs: string) => string;
  /** Selector, inside the test's host, of the element assistive technology reads as the control. */
  readonly target: string;
  /** How many such elements one control has (a range slider has two thumbs). */
  readonly targets?: number;
  /** A value that is not empty, for the value assertions of controls that render one. */
  readonly values: readonly [unknown, unknown];
  /** Whether `volt-form-field` wires this family (see "Form Field" in docs/headless-backends.md). */
  readonly inField: boolean;
}

export const DYNAMIC_CONTROL_KINDS: readonly DynamicControlKind[] = [
  {
    name: 'input',
    markup: attrs => `<volt-input ${attrs} />`,
    target: 'input',
    values: ['one', 'two'],
    inField: true,
  },
  {
    name: 'textarea',
    markup: attrs => `<volt-textarea ${attrs} />`,
    target: 'textarea',
    values: ['one', 'two'],
    inField: true,
  },
  {
    name: 'checkbox',
    markup: attrs => `<volt-checkbox ${attrs} />`,
    target: '[role=checkbox]',
    values: [true, false],
    inField: true,
  },
  {
    name: 'switch',
    markup: attrs => `<volt-switch ${attrs} />`,
    target: '[role=switch]',
    values: [true, false],
    inField: true,
  },
  {
    name: 'select',
    markup: attrs => `
      <volt-select ${attrs}>
        <volt-select-content>
          <volt-select-item value="a">Option A</volt-select-item>
          <volt-select-item value="b">Option B</volt-select-item>
        </volt-select-content>
      </volt-select>`,
    target: '[role=combobox]',
    values: ['a', 'b'],
    inField: true,
  },
  {
    name: 'native select',
    markup: attrs => `
      <select voltNativeSelect ${attrs}>
        <option value="a">Option A</option>
        <option value="b">Option B</option>
      </select>`,
    target: 'select',
    values: ['a', 'b'],
    inField: true,
  },
  {
    name: 'combobox',
    markup: attrs => `<volt-combobox [items]="['a', 'b']" ${attrs} />`,
    target: '[role=combobox]',
    values: ['a', 'b'],
    inField: true,
  },
  {
    name: 'radio group',
    markup: attrs => `
      <volt-radio-group ${attrs}>
        <volt-radio-item value="a">Option A</volt-radio-item>
        <volt-radio-item value="b">Option B</volt-radio-item>
      </volt-radio-group>`,
    target: '[role=radiogroup]',
    values: ['a', 'b'],
    inField: true,
  },
  {
    name: 'slider',
    markup: attrs => `<volt-slider ${attrs} />`,
    target: '[role=slider]',
    values: [10, 20],
    inField: true,
  },
  {
    name: 'range slider',
    markup: attrs => `<volt-range-slider ${attrs} />`,
    target: '[role=slider]',
    targets: 2,
    values: [
      [10, 90],
      [20, 80],
    ],
    inField: true,
  },
  {
    name: 'toggle',
    markup: attrs => `<volt-toggle ${attrs}>Bold</volt-toggle>`,
    target: 'button',
    values: [true, false],
    inField: false,
  },
  {
    name: 'toggle group',
    markup: attrs => `
      <volt-toggle-group ${attrs}>
        <volt-toggle-group-item value="a">Option A</volt-toggle-group-item>
        <volt-toggle-group-item value="b">Option B</volt-toggle-group-item>
      </volt-toggle-group>`,
    target: 'volt-toggle-group',
    values: [['a'], ['b']],
    inField: false,
  },
  {
    name: 'listbox',
    markup: attrs => `
      <volt-listbox ${attrs}>
        <volt-listbox-option value="a">Option A</volt-listbox-option>
        <volt-listbox-option value="b">Option B</volt-listbox-option>
      </volt-listbox>`,
    target: 'volt-listbox',
    values: [['a'], ['b']],
    inField: false,
  },
  {
    name: 'input otp',
    markup: attrs => `<volt-input-otp ariaLabel="Code" ${attrs} />`,
    target: 'input',
    values: ['1234', '5678'],
    inField: false,
  },
];

const failing = (): ValidationErrors => ({ failing: true });

/** Invalid whatever its value; `touched` decides whether the DOM may say so. */
const invalidControl = (value: unknown = null) => new FormControl<unknown>(value, failing);

const isDisabled = (element: Element) =>
  (element as HTMLButtonElement).disabled === true ||
  element.getAttribute('aria-disabled') === 'true' ||
  element.hasAttribute('data-disabled');

/** How many observers a control's event stream holds: what a leaked subscription would leave behind. */
const observers = (control: AbstractControl) =>
  (control.events as unknown as { source?: { observers: unknown[] } }).source?.observers.length ??
  (control as unknown as { _events: { observers: unknown[] } })._events.observers.length;

/** Lets a wrong notification arrive before asserting that none did. */
const settle = () => new Promise(resolve => setTimeout(resolve, 20));

export function describeDynamicControlContract(backend: string, spec: DynamicControlSpec): void {
  const imports = [...spec.controls, spec.field, spec.label, spec.error, ReactiveFormsModule];

  for (const kind of DYNAMIC_CONTROL_KINDS) {
    const kept = spec.engineKeepsFirstControl?.includes(kind.name) ? 1 : 0;
    const setup = async (template: string, props: Record<string, unknown>) => {
      @Component({
        selector: 'app-dynamic-control-host',
        changeDetection: ChangeDetectionStrategy.OnPush,
        imports,
        template,
      })
      class Host {}
      Object.assign(Host.prototype, props);
      const { container, fixture } = await render(Host);
      const target = (index = 0) =>
        container.querySelectorAll<HTMLElement>(kind.target)[
          index * (kind.targets ?? 1)
        ] as HTMLElement;
      const invalid = (value: boolean, index = 0) =>
        waitFor(() =>
          value
            ? expect(target(index)).toHaveAttribute('aria-invalid', 'true')
            : expect(target(index)).not.toHaveAttribute('aria-invalid', 'true')
        );
      return { container, fixture, target, invalid };
    };

    describe(`${backend} ${kind.name} — replaced Forms control`, () => {
      it('follows A → B → C, and the controls it left no longer reach it', async () => {
        const [a, b, c] = [invalidControl(), invalidControl(), invalidControl()];
        const current = signal(a);
        const { invalid, target } = await setup(kind.markup('[formControl]="current()"'), {
          current,
        });
        await waitFor(() => expect(target()).toBeTruthy());

        a.markAsTouched();
        await invalid(true);

        current.set(b);
        await invalid(false);
        b.markAsTouched();
        await invalid(true);

        a.markAsUntouched();
        await settle();
        await invalid(true);
        b.markAsUntouched();
        await invalid(false);

        current.set(c);
        await settle();
        a.markAsTouched();
        b.markAsTouched();
        await settle();
        await invalid(false);
        c.markAsTouched();
        await invalid(true);
      });

      it('releases the control it left, and the last one when it is destroyed', async () => {
        const [a, b] = [invalidControl(), invalidControl()];
        const [freeA, freeB] = [observers(a), observers(b)];
        const current = signal(a);
        const { fixture } = await setup(kind.markup('[formControl]="current()"'), { current });
        await waitFor(() => expect(observers(a)).toBeGreaterThan(freeA));

        current.set(b);
        await waitFor(() => expect(observers(b)).toBeGreaterThan(freeB));
        expect(observers(a)).toBe(freeA + kept);

        fixture.destroy();
        expect(observers(a)).toBe(freeA);
        expect(observers(b)).toBe(freeB);
      });

      it('takes the operability of the control it has now', async () => {
        const off = new FormControl<unknown>({ value: null, disabled: true });
        const on = new FormControl<unknown>(null);
        const current = signal(off);
        const { target } = await setup(kind.markup('[formControl]="current()"'), { current });
        await waitFor(() => expect(isDisabled(target())).toBe(true));

        current.set(on);
        await waitFor(() => expect(isDisabled(target())).toBe(false));
        off.enable();
        off.disable();
        await settle();
        expect(isDisabled(target())).toBe(false);

        on.disable();
        await waitFor(() => expect(isDisabled(target())).toBe(true));
        on.enable();
        await waitFor(() => expect(isDisabled(target())).toBe(false));
        current.set(off);
        await waitFor(() => expect(isDisabled(target())).toBe(true));
      });

      it('follows a replaced group and `setControl`', async () => {
        const [a, b, c] = [invalidControl(), invalidControl(), invalidControl()];
        const first = new FormGroup<Record<string, AbstractControl>>({ x: a });
        const second = new FormGroup<Record<string, AbstractControl>>({ x: b });
        const form = signal(first);
        const { invalid } = await setup(
          `<form [formGroup]="form()">${kind.markup('formControlName="x"')}</form>`,
          { form }
        );
        first.markAllAsTouched();
        await invalid(true);

        form.set(second);
        await invalid(false);
        a.markAsUntouched();
        second.markAllAsTouched();
        await invalid(true);

        // Outside change detection: nothing in the template changed.
        second.setControl('x', c);
        await invalid(false);
        b.markAsUntouched();
        await settle();
        c.markAsTouched();
        await invalid(true);
      });

      // `insert` and `removeAt` move no directive in Angular: the rows of the template do. Tracked by
      // position a row's directive gets another control; tracked by control the row itself moves.
      for (const [rows, track, binding] of [
        ['reused by position', '$index', '[formControl]="$any(control)"'],
        ['tracked by control', 'control', '[formControlName]="$index"'],
      ] as const) {
        it(`follows a \`FormArray\` through insert, reorder and removal, rows ${rows}`, async () => {
          const [a, b, c] = [invalidControl(), invalidControl(), invalidControl()];
          const items = new FormArray<AbstractControl>([a, b]);
          const form = new FormGroup({ items });
          const controls = signal([...items.controls]);
          const { invalid } = await setup(
            `<form [formGroup]="form"><div formArrayName="items">
              @for (control of controls(); track ${track}) { ${kind.markup(binding)} }
            </div></form>`,
            { form, controls }
          );
          const change = (edit: () => void) => {
            edit();
            controls.set([...items.controls]);
          };
          b.markAsTouched();
          await invalid(false, 0);
          await invalid(true, 1);

          change(() => items.insert(0, c));
          await invalid(true, 2);
          await invalid(false, 0);
          await invalid(false, 1);

          // [c, a, b] → [b, c, a]
          change(() => {
            items.removeAt(2);
            items.insert(0, b);
          });
          await invalid(true, 0);
          await invalid(false, 1);
          await invalid(false, 2);

          change(() => items.removeAt(0));
          await invalid(false, 0);
          c.markAsTouched();
          await invalid(true, 0);
          await invalid(false, 1);
        });
      }

      it('follows validators, async validators, server errors and reset on the new control', async () => {
        const a = new FormControl<unknown>(null);
        const b = new FormControl<unknown>(null);
        const current = signal(a);
        const { invalid } = await setup(kind.markup('[formControl]="current()"'), { current });
        current.set(b);
        await settle();

        b.markAsTouched();
        await settle();
        await invalid(false);
        b.addValidators(failing);
        b.updateValueAndValidity();
        await invalid(true);
        b.clearValidators();
        b.updateValueAndValidity();
        await invalid(false);

        b.addAsyncValidators(async () => failing());
        b.updateValueAndValidity();
        await invalid(true);
        b.clearAsyncValidators();
        b.updateValueAndValidity();
        await invalid(false);

        b.setErrors({ server: 'taken' });
        await invalid(true);
        b.reset();
        await invalid(false);
        b.setValue(kind.values[0]);
        b.setErrors({ server: 'taken' });
        b.markAsTouched();
        await invalid(true);
        b.setValue(kind.values[1]);
        await invalid(false);
      });

      it('is recreated without remembering the control it had before', async () => {
        const [a, b] = [invalidControl(), invalidControl()];
        const current = signal(a);
        const shown = signal(true);
        const { invalid, target } = await setup(
          `@if (shown()) { ${kind.markup('[formControl]="current()"')} }`,
          { current, shown }
        );
        a.markAsTouched();
        await invalid(true);
        shown.set(false);
        await waitFor(() => expect(target()).toBeUndefined());
        a.markAsUntouched();
        current.set(b);
        shown.set(true);
        await waitFor(() => expect(target()).toBeTruthy());
        await invalid(false);
        b.markAsTouched();
        await invalid(true);
      });

      if (!kind.inField) return;

      it('moves its form field to the new control: status and error description', async () => {
        const [a, b] = [invalidControl(), invalidControl()];
        const current = signal(a);
        const { container, target } = await setup(
          `<volt-form-field>
            <volt-label>Name</volt-label>
            ${kind.markup('[formControl]="current()"')}
            <volt-error>Wrong</volt-error>
          </volt-form-field>`,
          { current }
        );
        const field = container.querySelector('volt-form-field')!;
        const describes = (value: boolean) =>
          waitFor(() => {
            const ids = (target().getAttribute('aria-describedby') ?? '').split(/\s+/);
            const texts = ids.map(id => document.getElementById(id)?.textContent?.trim());
            expect(texts.includes('Wrong')).toBe(value);
          });
        a.markAsTouched();
        await waitFor(() => expect(field).toHaveAttribute('data-touched'));
        await describes(true);

        current.set(b);
        await waitFor(() => expect(field).not.toHaveAttribute('data-touched'));
        a.clearValidators();
        a.updateValueAndValidity();
        a.markAsUntouched();
        b.markAsTouched();
        await waitFor(() => expect(field).toHaveAttribute('data-touched'));
        expect(field).toHaveAttribute('data-invalid');
        await describes(true);

        b.clearValidators();
        b.updateValueAndValidity();
        await waitFor(() => expect(field).not.toHaveAttribute('data-invalid'));
        await describes(false);
      });
    });
  }
}
