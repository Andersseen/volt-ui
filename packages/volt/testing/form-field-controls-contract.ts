import { signal, type Type } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
  type ValidatorFn,
} from '@angular/forms';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

/*
 * The observable Form Field contract of Checkbox, Switch and Select, written once and run against
 * both headless backends (`lib/quartz/ngp-and-quartz-form-field.spec.ts`): names, descriptions,
 * label clicks and Forms status as a consumer reads them from the DOM. Engine attributes are not
 * asserted.
 */

export interface FormFieldControlsSpec {
  readonly field: Type<unknown>;
  readonly label: Type<unknown>;
  readonly hint: Type<unknown>;
  readonly error: Type<unknown>;
  readonly checkbox: Type<unknown>;
  readonly switch: Type<unknown>;
  readonly select: Type<unknown>;
  readonly selectContent: Type<unknown>;
  readonly selectItem: Type<unknown>;
}

interface Kind {
  readonly name: 'checkbox' | 'switch' | 'select';
  readonly role: 'checkbox' | 'switch' | 'combobox';
  readonly empty: boolean | null;
  readonly filled: boolean | string;
  readonly required: ValidatorFn;
  readonly markup: (attrs: string) => string;
}

const KINDS: readonly Kind[] = [
  {
    name: 'checkbox',
    role: 'checkbox',
    empty: false,
    filled: true,
    required: Validators.requiredTrue,
    markup: attrs => `<volt-checkbox ${attrs} />`,
  },
  {
    name: 'switch',
    role: 'switch',
    empty: false,
    filled: true,
    required: Validators.requiredTrue,
    markup: attrs => `<volt-switch ${attrs} />`,
  },
  {
    name: 'select',
    role: 'combobox',
    empty: null,
    filled: 'a',
    required: Validators.required,
    markup: attrs => `
      <volt-select ${attrs}>
        <volt-select-content>
          <volt-select-item value="a">Option A</volt-select-item>
          <volt-select-item value="b">Option B</volt-select-item>
        </volt-select-content>
      </volt-select>`,
  },
];

const tokens = (element: Element, attribute: string) =>
  (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);

/** The texts of the elements an id-list attribute points at; fails on a dangling id. */
function referenced(element: Element, attribute: string): string[] {
  return tokens(element, attribute).map(id => {
    const target = element.ownerDocument.getElementById(id);
    expect(target, `${attribute} points at missing #${id}`).not.toBeNull();
    return target!.textContent!.trim();
  });
}

const expectDescriptions = (element: Element, texts: string[]) =>
  waitFor(() => expect(referenced(element, 'aria-describedby').sort()).toEqual([...texts].sort()));

export function describeFormFieldControlsContract(
  backend: string,
  spec: FormFieldControlsSpec
): void {
  const imports = [...Object.values(spec), ReactiveFormsModule, FormsModule];

  for (const kind of KINDS) {
    const wrap = (attrs: string, extra = '') => `
      <volt-form-field>
        <volt-label>Terms</volt-label>
        ${kind.markup(attrs)}
        ${extra}
      </volt-form-field>`;
    const control = (name: string | RegExp = 'Terms') => screen.getByRole(kind.role, { name });

    async function activate(user: ReturnType<typeof userEvent.setup>) {
      await user.click(control());
      if (kind.name === 'select') {
        await user.click(await screen.findByRole('option', { name: 'Option A' }));
      }
    }

    describe(`${backend} ${kind.name} in a form field — Volt contract`, () => {
      it('is named by the label, whose `for` and id resolve to the control', async () => {
        await render(wrap(''), { imports });
        await waitFor(() => expect(referenced(control(), 'aria-labelledby')).toEqual(['Terms']));
        const label = screen.getByText('Terms').closest('label')!;
        expect(label.getAttribute('for')).toBe(control().id);
        expect(tokens(control(), 'aria-labelledby')).toEqual([label.id]);
      });

      it('keeps a consumer `id` as the label target', async () => {
        await render(wrap(kind.name === 'select' ? '' : 'id="own"'), { imports });
        await waitFor(() => {
          const target = screen.getByText('Terms').closest('label')!.getAttribute('for');
          expect(target).toBe(control().id);
          if (kind.name !== 'select') expect(target).toBe('own');
        });
      });

      it('keeps `aria-label` on the control while the visible label names it', async () => {
        await render(wrap('aria-label="Other name"'), { imports });
        await waitFor(() => expect(referenced(control(), 'aria-labelledby')).toEqual(['Terms']));
        expect(control()).toHaveAttribute('aria-label', 'Other name');
      });

      it('on a label click focuses the control and changes it exactly as a click should', async () => {
        const user = userEvent.setup();
        const form = new FormControl(kind.empty);
        const changes = vi.fn();
        form.valueChanges.subscribe(changes);
        await render(wrap('[formControl]="form"'), { imports, componentProperties: { form } });
        await waitFor(() => expect(control()).toHaveAttribute('aria-labelledby'));

        await user.click(screen.getByText('Terms'));

        expect(control()).toHaveFocus();
        expect(form.touched).toBe(false);
        if (kind.name === 'select') {
          expect(control()).toHaveAttribute('aria-expanded', 'false');
          expect(screen.queryByRole('option')).toBeNull();
          expect(changes).not.toHaveBeenCalled();
        } else {
          expect(changes).toHaveBeenCalledTimes(1);
          expect(form.value).toBe(true);
          expect(control()).toHaveAttribute('aria-checked', 'true');
        }
      });

      it('ignores a label click while disabled', async () => {
        const user = userEvent.setup();
        const form = new FormControl({ value: kind.empty, disabled: true });
        const changes = vi.fn();
        form.valueChanges.subscribe(changes);
        await render(wrap('[formControl]="form"'), { imports, componentProperties: { form } });
        await waitFor(() => expect(control()).toHaveAttribute('data-disabled'));

        await user.click(screen.getByText('Terms'));

        expect(changes).not.toHaveBeenCalled();
        expect(control()).toBeDisabled();
        expect(control()).not.toHaveFocus();
      });

      it('merges hints, a failing error and consumer ids, and drops each when it goes', async () => {
        const form = new FormControl(kind.empty, kind.required);
        const first = signal(true);
        const second = signal(false);
        const error = signal(true);
        const own = signal<string | null>('outside');
        await render(
          `<p id="outside">Outside</p>` +
            wrap(
              '[formControl]="form" [aria-describedby]="own()"',
              `@if (first()) { <volt-hint>First</volt-hint> }
               @if (second()) { <volt-hint>Second</volt-hint> }
               @if (error()) { <volt-error>Wrong</volt-error> }`
            ),
          { imports, componentProperties: { form, first, second, error, own } }
        );
        await expectDescriptions(control(), ['First', 'Wrong', 'Outside']);

        second.set(true);
        await expectDescriptions(control(), ['First', 'Second', 'Wrong', 'Outside']);
        first.set(false);
        await expectDescriptions(control(), ['Second', 'Wrong', 'Outside']);

        // The validator passes while the message is still rendered, then the message goes.
        form.setValue(kind.filled);
        await expectDescriptions(control(), ['Second', 'Outside']);
        error.set(false);
        await expectDescriptions(control(), ['Second', 'Outside']);

        form.setValue(kind.empty);
        error.set(true);
        await expectDescriptions(control(), ['Second', 'Wrong', 'Outside']);
        error.set(false);
        await expectDescriptions(control(), ['Second', 'Outside']);

        own.set(null);
        await expectDescriptions(control(), ['Second']);
      });

      it('outside a field puts a consumer `aria-describedby` on the control only', async () => {
        const { container } = await render(
          `<p id="outside">Outside</p>${kind.markup('aria-label="Alone" aria-describedby="outside"')}`,
          { imports }
        );
        await expectDescriptions(control('Alone'), ['Outside']);
        const carriers = container.querySelectorAll('[aria-describedby]');
        expect([...carriers]).toEqual([control('Alone')]);
      });

      it('reflects touched, dirty, validity, disabled and reset from a FormControl', async () => {
        const form = new FormControl(kind.empty, kind.required);
        const changes = vi.fn();
        form.valueChanges.subscribe(changes);
        await render(wrap('[formControl]="form" required'), {
          imports,
          componentProperties: { form },
        });
        await waitFor(() => expect(control()).toHaveAttribute('data-invalid'));
        expect(control()).toHaveAttribute('data-pristine');
        expect(control()).not.toHaveAttribute('data-touched');
        expect(control()).not.toHaveAttribute('aria-invalid');
        if (kind.name !== 'switch') expect(control()).toHaveAttribute('aria-required', 'true');

        form.markAsTouched();
        await waitFor(() => expect(control()).toHaveAttribute('aria-invalid', 'true'));
        expect(control()).toHaveAttribute('data-touched');

        form.setValue(kind.filled);
        await waitFor(() => expect(control()).toHaveAttribute('data-valid'));
        expect(control()).not.toHaveAttribute('data-invalid');
        expect(control()).not.toHaveAttribute('aria-invalid');
        expect(control()).toHaveAttribute('data-pristine');
        // Exactly the programmatic write: the control never echoes it back as a user change.
        expect(changes).toHaveBeenCalledTimes(1);

        form.markAsDirty();
        await waitFor(() => expect(control()).toHaveAttribute('data-dirty'));

        form.disable();
        await waitFor(() => expect(control()).toHaveAttribute('data-disabled'));
        expect(control()).toBeDisabled();
        form.enable();
        await waitFor(() => expect(control()).not.toHaveAttribute('data-disabled'));

        form.reset();
        await waitFor(() => expect(control()).toHaveAttribute('data-pristine'));
        expect(control()).not.toHaveAttribute('data-touched');
        expect(control()).not.toHaveAttribute('data-dirty');
        expect(control()).not.toHaveAttribute('aria-invalid');
        expect(control()).toHaveAttribute('data-invalid');
      });

      it('reflects a pending validator', async () => {
        const form = new FormControl(kind.empty, {
          asyncValidators: () => new Promise<null>(() => {}),
        });
        await render(wrap('[formControl]="form"'), { imports, componentProperties: { form } });
        await waitFor(() => expect(control()).toHaveAttribute('data-pending'));
      });

      it('marks dirty on a user change and touched only once the reader leaves', async () => {
        const user = userEvent.setup();
        const group = new FormGroup({ answer: new FormControl(kind.empty, kind.required) });
        const answer = group.controls.answer;
        await render(
          `<form [formGroup]="group">${wrap('formControlName="answer"')}</form><button>Next</button>`,
          { imports, componentProperties: { group } }
        );
        await waitFor(() => expect(control()).toHaveAttribute('aria-labelledby'));

        await user.click(control());
        if (kind.name === 'select') {
          await screen.findByRole('option', { name: 'Option A' });
          expect(answer.touched).toBe(false);
          expect(control()).not.toHaveAttribute('aria-invalid');
          await user.click(screen.getByRole('option', { name: 'Option A' }));
          await waitFor(() => expect(control()).toHaveFocus());
        }
        expect(answer.value).toBe(kind.filled);
        await waitFor(() => expect(control()).toHaveAttribute('data-dirty'));

        await user.click(screen.getByRole('button', { name: 'Next' }));
        await waitFor(() => expect(control()).toHaveAttribute('data-touched'));
      });

      it('works with ngModel in both directions without echoing a write', async () => {
        const user = userEvent.setup();
        const model = signal<boolean | string | null>(kind.empty);
        const changed = vi.fn((value: boolean | string) => model.set(value));
        const attr = kind.name === 'select' ? 'value' : 'aria-checked';
        await render(wrap('[ngModel]="model()" (ngModelChange)="changed($event)"'), {
          imports,
          componentProperties: { model, changed },
        });
        await waitFor(() => expect(control()).toHaveAttribute('data-pristine'));

        model.set(kind.filled);
        await waitFor(() => {
          if (attr === 'aria-checked') expect(control()).toHaveAttribute(attr, 'true');
          else expect(control()).toHaveTextContent('a');
        });
        expect(changed).not.toHaveBeenCalled();

        model.set(kind.empty);
        await waitFor(() => {
          if (attr === 'aria-checked') expect(control()).toHaveAttribute(attr, 'false');
          else expect(control()).not.toHaveTextContent(/^a$/);
        });
        await activate(user);
        expect(changed).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(control()).toHaveAttribute('data-dirty'));
      });

      it('keeps two fields in one component apart', async () => {
        const one = new FormControl(kind.empty, kind.required);
        const two = new FormControl(kind.filled);
        const field = (name: string, form: string, extra = '') => `
          <volt-form-field>
            <volt-label>${name}</volt-label>
            ${kind.markup(`[formControl]="${form}"`)}
            <volt-hint>${name} hint</volt-hint>
            ${extra}
          </volt-form-field>`;
        const { container } = await render(
          field('One', 'one', '<volt-error>One error</volt-error>') + field('Two', 'two'),
          { imports, componentProperties: { one, two } }
        );
        await expectDescriptions(control('One'), ['One hint', 'One error']);
        await expectDescriptions(control('Two'), ['Two hint']);
        expect(referenced(control('One'), 'aria-labelledby')).toEqual(['One']);
        expect(referenced(control('Two'), 'aria-labelledby')).toEqual(['Two']);
        expect(control('One')).toHaveAttribute('data-invalid');
        expect(control('Two')).toHaveAttribute('data-valid');
        const ids = [...container.querySelectorAll('[id]')].map(element => element.id);
        expect(new Set(ids).size).toBe(ids.length);
      });
    });
  }

  describe(`${backend} mixed checkbox in a form field — Volt contract`, () => {
    it('resolves to checked, once, from a label click', async () => {
      const user = userEvent.setup();
      const form = new FormControl(false);
      const changes = vi.fn();
      form.valueChanges.subscribe(changes);
      await render(
        `<volt-form-field>
           <volt-label>All</volt-label>
           <volt-checkbox [indeterminate]="true" [formControl]="form" />
         </volt-form-field>`,
        { imports, componentProperties: { form } }
      );
      const box = screen.getByRole('checkbox', { name: 'All' });
      await waitFor(() => expect(box).toHaveAttribute('aria-labelledby'));
      expect(box).toHaveAttribute('aria-checked', 'mixed');

      await user.click(screen.getByText('All'));

      expect(box).toHaveAttribute('aria-checked', 'true');
      expect(box).not.toHaveAttribute('data-indeterminate');
      expect(changes).toHaveBeenCalledTimes(1);
    });
  });
}
