import { signal, type Type } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

/*
 * The observable Form Field contract of Radio Group, Slider, Range Slider and Combobox, run against
 * both headless backends (`lib/quartz/ngp-and-quartz-form-field.spec.ts`): the element that is the
 * control (the radiogroup, each thumb, the input) carries the name and descriptions, a label click
 * focuses it without changing anything, and Forms state is read from the DOM.
 */

export interface FormFieldCompositeSpec {
  readonly field: Type<unknown>;
  readonly label: Type<unknown>;
  readonly hint: Type<unknown>;
  readonly error: Type<unknown>;
  readonly radioGroup: Type<unknown>;
  readonly radioItem: Type<unknown>;
  readonly slider: Type<unknown>;
  readonly rangeSlider: Type<unknown>;
  readonly combobox: Type<unknown>;
}

const tokens = (element: Element, attribute: string) =>
  (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);

function describedBy(element: Element): string[] {
  return tokens(element, 'aria-describedby').map(id => {
    const target = element.ownerDocument.getElementById(id);
    expect(target, `aria-describedby points at missing #${id}`).not.toBeNull();
    return target!.textContent!.trim();
  });
}

const expectDescriptions = (element: Element, texts: string[]) =>
  waitFor(() => expect(describedBy(element).sort()).toEqual([...texts].sort()));

interface Kind {
  readonly name: string;
  readonly markup: (attrs: string) => string;
  /** The elements that are the control, in tab order; the first is the label's target. */
  readonly controls: () => HTMLElement[];
  readonly empty: unknown;
  readonly props: Record<string, unknown>;
  /** What a label click must focus. */
  readonly focused: () => HTMLElement;
  /** One user change of the value, and what Forms must then hold. */
  readonly change: (user: ReturnType<typeof userEvent.setup>) => Promise<void>;
  readonly changed: unknown;
}

const KINDS: readonly Kind[] = [
  {
    name: 'radio group',
    markup: attrs => `
      <volt-radio-group ${attrs}>
        <volt-radio-item value="a">Option A</volt-radio-item>
        <volt-radio-item value="b">Option B</volt-radio-item>
      </volt-radio-group>`,
    controls: () => [screen.getByRole('radiogroup', { name: 'Volume' })],
    focused: () => screen.getByRole('radio', { name: 'Option A' }),
    empty: null,
    change: user => user.click(screen.getByRole('radio', { name: 'Option B' })),
    changed: 'b',
    props: {},
  },
  {
    name: 'slider',
    markup: attrs => `<volt-slider ${attrs} />`,
    controls: () => [screen.getByRole('slider', { name: 'Volume' })],
    focused: () => screen.getByRole('slider', { name: 'Volume' }),
    empty: 10,
    change: async user => {
      screen.getByRole('slider', { name: 'Volume' }).focus();
      await user.keyboard('{ArrowRight}');
    },
    changed: 11,
    props: {},
  },
  {
    name: 'range slider',
    markup: attrs => `<volt-range-slider ${attrs} />`,
    controls: () => [
      screen.getByRole('slider', { name: 'Volume Minimum' }),
      screen.getByRole('slider', { name: 'Volume Maximum' }),
    ],
    focused: () => screen.getByRole('slider', { name: 'Volume Minimum' }),
    empty: [10, 90],
    change: async user => {
      screen.getByRole('slider', { name: 'Volume Minimum' }).focus();
      await user.keyboard('{ArrowRight}');
    },
    changed: [11, 90],
    props: {},
  },
  {
    name: 'combobox',
    markup: attrs => `<volt-combobox [items]="['Apple', 'Pear']" ${attrs} />`,
    controls: () => [screen.getByRole('combobox', { name: 'Volume' })],
    focused: () => screen.getByRole('combobox', { name: 'Volume' }),
    empty: null,
    change: async user => {
      await user.click(screen.getByRole('combobox', { name: 'Volume' }));
      await user.click(await screen.findByRole('option', { name: 'Pear' }));
    },
    changed: 'Pear',
    props: {},
  },
];

export function describeFormFieldCompositeContract(
  backend: string,
  spec: FormFieldCompositeSpec
): void {
  const imports = [...Object.values(spec), ReactiveFormsModule, FormsModule];

  for (const kind of KINDS) {
    const wrap = (attrs: string, extra = '') => `
      <volt-form-field>
        <volt-label>Volume</volt-label>
        ${kind.markup(attrs)}
        ${extra}
      </volt-form-field>`;

    describe(`${backend} ${kind.name} in a form field — Volt contract`, () => {
      it('names the control itself by the visible label', async () => {
        await render(wrap(''), { imports });
        await waitFor(() => expect(kind.controls().length).toBeGreaterThan(0));
        const label = screen.getByText('Volume').closest('label')!;
        for (const control of kind.controls())
          expect(tokens(control, 'aria-labelledby')).toContain(label.id);
        const target = label.getAttribute('for')!;
        expect(document.getElementById(target)).toBe(kind.controls()[0]);
      });

      it('focuses on a label click without changing the value or opening anything', async () => {
        const user = userEvent.setup();
        const form = new FormControl(kind.empty);
        const changes = vi.fn();
        form.valueChanges.subscribe(changes);
        await render(wrap('[formControl]="form"'), { imports, componentProperties: { form } });
        await waitFor(() => expect(kind.controls().length).toBeGreaterThan(0));

        await user.click(screen.getByText('Volume'));
        await new Promise(resolve => setTimeout(resolve, 20));

        expect(kind.focused()).toHaveFocus();
        expect(changes).not.toHaveBeenCalled();
        expect(form.touched).toBe(false);
        expect(screen.queryByRole('option')).toBeNull();
      });

      it('describes every control with hints, errors and consumer ids as they come and go', async () => {
        const hint = signal(true);
        const own = signal<string | null>('outside');
        await render(
          `<p id="outside">Outside</p>` +
            wrap(
              '[aria-describedby]="own()"',
              `@if (hint()) { <volt-hint>Help</volt-hint> } <volt-error>Wrong</volt-error>`
            ),
          { imports, componentProperties: { hint, own } }
        );
        await waitFor(() => expect(kind.controls().length).toBeGreaterThan(0));
        for (const control of kind.controls())
          await expectDescriptions(control, ['Help', 'Wrong', 'Outside']);
        hint.set(false);
        own.set(null);
        for (const control of kind.controls()) await expectDescriptions(control, ['Wrong']);
      });

      it('reflects invalid, touched on leaving, disabled and reset from a FormControl', async () => {
        const user = userEvent.setup();
        const form = new FormControl(kind.empty, () => ({ nope: true }));
        const { container } = await render(wrap('[formControl]="form"') + '<button>Next</button>', {
          imports,
          componentProperties: { form },
        });
        const field = container.querySelector('volt-form-field')!;
        await waitFor(() => expect(field).toHaveAttribute('data-invalid'));
        expect(field).not.toHaveAttribute('data-touched');

        await user.click(screen.getByText('Volume'));
        await user.click(screen.getByRole('button', { name: 'Next' }));
        await waitFor(() => expect(form.touched).toBe(true));
        await waitFor(() => expect(field).toHaveAttribute('data-touched'));

        form.disable();
        await waitFor(() => expect(field).toHaveAttribute('data-disabled'));
        form.enable();
        form.reset(kind.empty);
        await waitFor(() => expect(field).not.toHaveAttribute('data-touched'));
        expect(field).toHaveAttribute('data-pristine');
      });

      it('writes one user change to a FormControl exactly once', async () => {
        const user = userEvent.setup();
        const form = new FormControl(kind.empty);
        const changes = vi.fn();
        form.valueChanges.subscribe(changes);
        await render(wrap('[formControl]="form"'), { imports, componentProperties: { form } });
        await waitFor(() => expect(kind.controls().length).toBeGreaterThan(0));

        await kind.change(user);
        await new Promise(resolve => setTimeout(resolve, 20));

        expect(changes.mock.calls).toEqual([[kind.changed]]);
        expect(form.dirty).toBe(true);
      });

      it('works with template-driven ngModel', async () => {
        const user = userEvent.setup();
        const changed = vi.fn();
        const { container } = await render(
          wrap('[ngModel]="value" (ngModelChange)="changed($event)"'),
          {
            imports,
            componentProperties: { value: kind.empty, changed },
          }
        );
        await waitFor(() => expect(kind.controls().length).toBeGreaterThan(0));

        await kind.change(user);

        await waitFor(() => expect(changed).toHaveBeenLastCalledWith(kind.changed));
        await waitFor(() =>
          expect(container.querySelector('volt-form-field')).toHaveAttribute('data-dirty')
        );
      });

      it('keeps ids unique across two fields', async () => {
        const { container } = await render(wrap('') + wrap(''), { imports });
        await waitFor(() =>
          expect(container.querySelectorAll('[aria-labelledby]').length).toBeGreaterThan(1)
        );
        const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
        expect(new Set(ids).size).toBe(ids.length);
      });
    });
  }

  describe(`${backend} range slider thumb names — Volt contract`, () => {
    it('uses the consumer thumb names after the field label', async () => {
      await render(
        `<volt-form-field><volt-label>Price</volt-label>
           <volt-range-slider ariaLabelLow="from" ariaLabelHigh="to" />
         </volt-form-field>`,
        { imports }
      );
      await waitFor(() => screen.getByRole('slider', { name: 'Price from' }));
      screen.getByRole('slider', { name: 'Price to' });
    });

    it('is unchanged outside a field', async () => {
      await render(`<volt-range-slider ariaLabelLow="from" ariaLabelHigh="to" />`, { imports });
      expect(screen.getByRole('slider', { name: 'from' })).not.toHaveAttribute('aria-labelledby');
    });
  });
}
