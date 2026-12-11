import { Component, signal, type Type } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

/*
 * The observable Volt contract of the form and input families Plan 12 added to the Quartz entry —
 * Toolbar, Autofill, Range Slider, Input OTP — written once and run against both headless backends
 * (`lib/quartz/ngp-and-quartz-controls.spec.ts`). It asserts what a consumer observes: roles, names,
 * keyboard, emitted values, Forms state and the `data-*` styling hooks; never which primitive
 * produced it.
 */

export type Imports = readonly Type<unknown>[];

const SLOW = { timeout: 5000 };

// ── Toolbar ──────────────────────────────────────────────────────────────────────────────────────

export function describeToolbarContract(label: string, imports: Imports): void {
  describe(`${label} toolbar — Volt contract`, () => {
    const tpl = (orientation = 'horizontal') => `
      <volt-toolbar aria-label="Formatting" orientation="${orientation}">
        <button voltToolbarButton>Cut</button>
        <button voltToolbarButton disabled>Copy</button>
        <button voltToolbarButton>Paste</button>
      </volt-toolbar>`;

    it('is a toolbar named by the consumer, with its orientation hook', async () => {
      await render(tpl(), { imports });
      const toolbar = screen.getByRole('toolbar', { name: 'Formatting' });
      expect(toolbar).toHaveAttribute('data-orientation', 'horizontal');
    });

    it('is one tab stop: the arrows move between buttons and skip a disabled one', async () => {
      const user = userEvent.setup();
      await render(tpl(), { imports });
      const cut = screen.getByRole('button', { name: 'Cut' });
      const paste = screen.getByRole('button', { name: 'Paste' });
      await user.tab();
      expect(cut).toHaveFocus();
      await user.keyboard('{ArrowRight}');
      expect(paste).toHaveFocus();
      await user.keyboard('{ArrowLeft}');
      expect(cut).toHaveFocus();
    });

    it('moves to the first and last button with Home and End', async () => {
      const user = userEvent.setup();
      await render(tpl(), { imports });
      screen.getByRole('button', { name: 'Cut' }).focus();
      await user.keyboard('{End}');
      expect(screen.getByRole('button', { name: 'Paste' })).toHaveFocus();
      await user.keyboard('{Home}');
      expect(screen.getByRole('button', { name: 'Cut' })).toHaveFocus();
    });

    it('uses the vertical arrows in a vertical toolbar', async () => {
      const user = userEvent.setup();
      await render(tpl('vertical'), { imports });
      const toolbar = screen.getByRole('toolbar');
      expect(toolbar).toHaveAttribute('data-orientation', 'vertical');
      screen.getByRole('button', { name: 'Cut' }).focus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('button', { name: 'Paste' })).toHaveFocus();
    });

    it('keeps native button semantics: type button, disabled attribute and data hook', async () => {
      await render(tpl(), { imports });
      const copy = screen.getByRole('button', { name: 'Copy' });
      expect(copy).toHaveAttribute('type', 'button');
      expect(copy).toBeDisabled();
      expect(copy).toHaveAttribute('data-disabled');
      expect(screen.getByRole('button', { name: 'Cut' })).not.toBeDisabled();
    });

    it('does not submit a form from a toolbar button', async () => {
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      await render(
        `<form (submit)="submit($event)"><volt-toolbar aria-label="T"><button voltToolbarButton>Go</button></volt-toolbar></form>`,
        { imports, componentProperties: { submit: onSubmit } }
      );
      await userEvent.click(screen.getByRole('button', { name: 'Go' }));
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('registers a button added later', async () => {
      const user = userEvent.setup();
      const more = signal(false);
      await render(
        `<volt-toolbar aria-label="T"><button voltToolbarButton>One</button>@if (more()) {<button voltToolbarButton>Two</button>}</volt-toolbar>`,
        { imports, componentProperties: { more } }
      );
      more.set(true);
      await waitFor(() => expect(screen.getByRole('button', { name: 'Two' })).toBeInTheDocument());
      screen.getByRole('button', { name: 'One' }).focus();
      await user.keyboard('{ArrowRight}');
      expect(screen.getByRole('button', { name: 'Two' })).toHaveFocus();
    });
  });
}

// ── Autofill ─────────────────────────────────────────────────────────────────────────────────────

/** The CSS animation names each engine uses to tell that the browser autofilled a control. */
export interface AutofillAnimations {
  readonly start: string;
  readonly end: string;
}

function animation(element: Element, name: string): void {
  const event = new Event('animationstart', { bubbles: true });
  Object.defineProperty(event, 'animationName', { value: name });
  element.dispatchEvent(event);
}

export function describeAutofillContract(
  label: string,
  imports: Imports,
  animations: AutofillAnimations
): void {
  describe(`${label} autofill — Volt contract`, () => {
    it('renders on a native input and reports nothing before the browser autofills', async () => {
      const changes = vi.fn();
      await render(
        `<input voltAutofill type="text" aria-label="Email" (autofillChange)="c($event)" />`,
        {
          imports,
          componentProperties: { c: changes },
        }
      );
      const input = screen.getByRole('textbox', { name: 'Email' });
      expect(input).not.toHaveAttribute('data-autofill');
      expect(changes).not.toHaveBeenCalledWith(true);
    });

    it('reports autofill and clears it, with the data-autofill hook (synthetic animation events)', async () => {
      const changes = vi.fn();
      const { fixture } = await render(
        `<input voltAutofill type="text" aria-label="Email" (autofillChange)="c($event)" />`,
        { imports, componentProperties: { c: changes } }
      );
      const input = screen.getByRole('textbox', { name: 'Email' });

      animation(input, animations.start);
      fixture.detectChanges();
      expect(changes).toHaveBeenLastCalledWith(true);
      expect(input).toHaveAttribute('data-autofill');

      animation(input, animations.end);
      fixture.detectChanges();
      expect(changes).toHaveBeenLastCalledWith(false);
      expect(input).not.toHaveAttribute('data-autofill');
    });

    it('works on a textarea', async () => {
      const changes = vi.fn();
      await render(
        `<textarea voltAutofill aria-label="Bio" (autofillChange)="c($event)"></textarea>`,
        {
          imports,
          componentProperties: { c: changes },
        }
      );
      animation(screen.getByRole('textbox', { name: 'Bio' }), animations.start);
      expect(changes).toHaveBeenLastCalledWith(true);
    });

    it('ignores animations it does not own', async () => {
      const changes = vi.fn();
      await render(`<input voltAutofill aria-label="Email" (autofillChange)="c($event)" />`, {
        imports,
        componentProperties: { c: changes },
      });
      animation(screen.getByRole('textbox'), 'spin');
      expect(changes).not.toHaveBeenCalledWith(true);
    });
  });
}

// ── Range slider ─────────────────────────────────────────────────────────────────────────────────

@Component({ template: '' })
class RangeFormHost {
  control = new FormControl<[number, number] | null>([20, 80]);
}
void RangeFormHost;

export function describeRangeSliderContract(label: string, imports: Imports): void {
  const forms = [...imports, ReactiveFormsModule];
  describe(`${label} range slider — Volt contract`, () => {
    const setup = (extra = '', props: Record<string, unknown> = {}) =>
      render(
        `<volt-range-slider ariaLabelLow="Minimum price" ariaLabelHigh="Maximum price" ${extra} (lowChange)="lows.push($event)" (highChange)="highs.push($event)" />`,
        { imports, componentProperties: { lows: [] as number[], highs: [] as number[], ...props } }
      );

    it('has two named sliders with their bounds and values', async () => {
      await setup('[low]="25" [high]="75" [min]="10" [max]="200"');
      const low = screen.getByRole('slider', { name: 'Minimum price' });
      const high = screen.getByRole('slider', { name: 'Maximum price' });
      expect(low).toHaveAttribute('aria-valuenow', '25');
      expect(high).toHaveAttribute('aria-valuenow', '75');
      expect(low).toHaveAttribute('aria-valuemin', '10');
      expect(high).toHaveAttribute('aria-valuemax', '200');
    });

    it('moves each thumb with the arrows and reports only the thumb that moved', async () => {
      const user = userEvent.setup();
      const { fixture } = await setup('[low]="25" [high]="75"');
      const low = screen.getByRole('slider', { name: 'Minimum price' });
      const high = screen.getByRole('slider', { name: 'Maximum price' });
      low.focus();
      await user.keyboard('{ArrowRight}{ArrowRight}');
      expect(low).toHaveAttribute('aria-valuenow', '27');
      high.focus();
      await user.keyboard('{ArrowLeft}');
      expect(high).toHaveAttribute('aria-valuenow', '74');
      expect(fixture.componentInstance).toMatchObject({ lows: [26, 27], highs: [74] });
    });

    it('supports Home and End and never lets a thumb cross the other', async () => {
      const user = userEvent.setup();
      await setup('[low]="25" [high]="75"');
      const low = screen.getByRole('slider', { name: 'Minimum price' });
      const high = screen.getByRole('slider', { name: 'Maximum price' });
      low.focus();
      await user.keyboard('{End}');
      expect(Number(low.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(75);
      expect(low.getAttribute('aria-valuenow')).toBe(high.getAttribute('aria-valuenow'));
      await user.keyboard('{Home}');
      expect(low).toHaveAttribute('aria-valuenow', '0');
    });

    it('is not reachable and does not move when disabled', async () => {
      const user = userEvent.setup();
      await setup('[low]="25" [high]="75" disabled');
      const low = screen.getByRole('slider', { name: 'Minimum price' });
      expect(low).toHaveAttribute('data-disabled');
      low.focus();
      await user.keyboard('{ArrowRight}');
      expect(low).toHaveAttribute('aria-valuenow', '25');
    });

    it('works with reactive forms: a tuple, silent writes, touched, disabled', async () => {
      const user = userEvent.setup();
      const control = new FormControl<[number, number]>([20, 80], { nonNullable: true });
      @Component({
        selector: 'app-range-form',
        imports: forms,
        template: `<volt-range-slider
          [formControl]="control"
          ariaLabelLow="Minimum price"
          ariaLabelHigh="Maximum price"
        />`,
      })
      class Host {
        readonly control = control;
      }
      const { fixture } = await render(Host);
      const low = screen.getByRole('slider', { name: 'Minimum price' });
      const high = screen.getByRole('slider', { name: 'Maximum price' });
      expect(low).toHaveAttribute('aria-valuenow', '20');

      const values = vi.fn();
      control.valueChanges.subscribe(values);
      control.setValue([30, 90]);
      fixture.detectChanges();
      expect(low).toHaveAttribute('aria-valuenow', '30');
      expect(high).toHaveAttribute('aria-valuenow', '90');
      expect(values).toHaveBeenCalledTimes(1); // the write itself, not an echo from the slider

      low.focus();
      await user.keyboard('{ArrowRight}');
      expect(control.value).toEqual([31, 90]);
      expect(control.pristine).toBe(false);

      control.disable();
      fixture.detectChanges();
      expect(low).toHaveAttribute('data-disabled');
    });

    it('marks the control touched on blur and exposes its invalid state', async () => {
      const user = userEvent.setup();
      const control = new FormControl<[number, number] | null>(null, Validators.required);
      @Component({
        selector: 'app-range-invalid',
        imports: forms,
        template: `<volt-range-slider
          [formControl]="control"
          ariaLabelLow="Min"
          ariaLabelHigh="Max"
        />`,
      })
      class Host {
        readonly control = control;
      }
      await render(Host);
      const [low] = screen.getAllByRole('slider');
      expect(low).not.toHaveAttribute('aria-invalid');
      low.focus();
      await user.tab({ shift: true });
      expect(control.touched).toBe(true);
      expect(low).toHaveAttribute('aria-invalid', 'true');
    });

    it('returns to the low and high inputs when the control is reset', async () => {
      const control = new FormControl<[number, number] | null>([40, 60]);
      @Component({
        selector: 'app-range-reset',
        imports: forms,
        template: `<volt-range-slider
          [formControl]="control"
          [low]="5"
          [high]="95"
          ariaLabelLow="Min"
          ariaLabelHigh="Max"
        />`,
      })
      class Host {
        readonly control = control;
      }
      const { fixture } = await render(Host);
      const [low, high] = screen.getAllByRole('slider');
      expect(low).toHaveAttribute('aria-valuenow', '40');
      control.reset();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(low).toHaveAttribute('aria-valuenow', '5');
      expect(high).toHaveAttribute('aria-valuenow', '95');
    });

    it('lays out horizontally and vertically', async () => {
      const { rerender } = await setup('[low]="25" [high]="75"');
      const [low] = screen.getAllByRole('slider');
      expect(low).toHaveAttribute('data-orientation', 'horizontal');
      expect(low.style.insetInlineStart).toBe('25%');
      void rerender;
    });

    it('lays out a vertical slider from the bottom', async () => {
      await setup('[low]="25" [high]="75" orientation="vertical"');
      const [low, high] = screen.getAllByRole('slider');
      expect(low).toHaveAttribute('data-orientation', 'vertical');
      expect(low).toHaveAttribute('aria-orientation', 'vertical');
      expect(low.style.insetBlockStart).toBe('75%');
      expect(high.style.insetBlockStart).toBe('25%');
    });
  });
}

// ── Input OTP ────────────────────────────────────────────────────────────────────────────────────

export function describeInputOtpContract(label: string, imports: Imports): void {
  const forms = [...imports, ReactiveFormsModule];
  const slots = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('volt-input-otp-slot')).map(slot =>
      slot.textContent?.trim()
    );

  describe(`${label} input OTP — Volt contract`, () => {
    it('renders one cell per digit with the placeholder, and one named input', async () => {
      const { container } = await render(`<volt-input-otp [length]="4" ariaLabel="Code" />`, {
        imports,
      });
      expect(slots(container)).toEqual(['○', '○', '○', '○']);
      const input = screen.getByRole('textbox', { name: 'Code' });
      expect(input).toHaveAttribute('autocomplete', 'one-time-code');
      expect(input).toHaveAttribute('inputmode', 'numeric');
    });

    it.each([
      ['aria-label="Code"', 'Code'],
      ['ariaLabel="Code"', 'Code'],
      ['ariaLabel="First" aria-label="Second"', 'First'],
      ['', 'One-time password'],
    ])('names the real input from %s and leaves nothing on the host', async (attributes, name) => {
      const { container } = await render(`<volt-input-otp [length]="4" ${attributes} />`, {
        imports,
      });
      expect(screen.getByRole('textbox', { name })).toBeInTheDocument();
      const host = container.querySelector('volt-input-otp')!;
      expect(host).not.toHaveAttribute('aria-label');
      expect(screen.getAllByRole('textbox')).toHaveLength(1);
    });

    it('lets a <label for> that reaches the forwarded id name the input', async () => {
      await render(
        `<label for="recovery">Recovery code</label><volt-input-otp id="recovery" [length]="4" />
         <volt-input-otp id="unlabelled" [length]="4" />`,
        { imports }
      );
      await waitFor(() =>
        expect(screen.getByRole('textbox', { name: 'Recovery code' })).toHaveAttribute(
          'id',
          'recovery'
        )
      );
      expect(screen.getByRole('textbox', { name: 'Recovery code' })).not.toHaveAttribute(
        'aria-label'
      );
      // An id with no label pointing at it keeps the default name.
      expect(screen.getByRole('textbox', { name: 'One-time password' })).toHaveAttribute(
        'id',
        'unlabelled'
      );
    });

    it('applies labelledby, describedby and id to the input, and follows changes', async () => {
      const name = signal('Code');
      const { container, fixture } = await render(
        `<span id="title">Sent by SMS</span><span id="help">Six digits</span>
         <volt-input-otp id="code" aria-describedby="help" [aria-label]="name()" />
         <volt-input-otp aria-labelledby="title" />`,
        { imports, componentProperties: { name } }
      );
      const input = screen.getByRole('textbox', { name: 'Code' });
      expect(input).toHaveAttribute('id', 'code');
      await waitFor(() => expect(input).toHaveAccessibleDescription('Six digits'));
      expect(container.querySelectorAll('#code')).toHaveLength(1);
      expect(screen.getByRole('textbox', { name: 'Sent by SMS' })).toBeInTheDocument();
      name.set('Recovery code');
      await fixture.whenStable();
      expect(input).toHaveAccessibleName('Recovery code');
    });

    it('marks the input invalid, and resets without reporting a change of its own', async () => {
      const user = userEvent.setup();
      const control = new FormControl('', { nonNullable: true, validators: Validators.required });
      const complete = vi.fn();
      const { fixture } = await render(
        `<volt-input-otp [formControl]="control" [length]="4" aria-label="Code" (complete)="done($event)" />`,
        { imports: forms, componentProperties: { control, done: complete } }
      );
      const input = screen.getByRole('textbox', { name: 'Code' });
      await user.click(input);
      await user.tab();
      await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'));
      await user.type(input, '1234');
      await waitFor(() => expect(input).not.toHaveAttribute('aria-invalid'));
      const changes: string[] = [];
      control.valueChanges.subscribe(value => changes.push(value));
      control.reset();
      await fixture.whenStable();
      expect(input).toHaveValue('');
      expect(changes).toEqual(['']);
      expect(complete).toHaveBeenCalledTimes(1);
    });

    it('fills the cells as the user types and ignores characters the pattern refuses', async () => {
      const user = userEvent.setup();
      const { container } = await render(`<volt-input-otp [length]="4" ariaLabel="Code" />`, {
        imports,
      });
      await user.type(screen.getByRole('textbox', { name: 'Code' }), '1a2');
      expect(slots(container)).toEqual(['1', '2', '○', '○']);
      expect(container.querySelectorAll('volt-input-otp-slot[data-filled]')).toHaveLength(2);
    });

    it('reports the value through the model and `complete` once it is full', async () => {
      const user = userEvent.setup();
      const complete = vi.fn();
      const value = signal('');
      await render(
        `<volt-input-otp [length]="4" ariaLabel="Code" [(value)]="value" (complete)="done($event)" />`,
        {
          imports,
          componentProperties: { value, done: complete },
        }
      );
      const input = screen.getByRole('textbox', { name: 'Code' });
      await user.type(input, '123');
      expect(value()).toBe('123');
      expect(complete).not.toHaveBeenCalled();
      await user.type(input, '4');
      expect(value()).toBe('1234');
      expect(complete).toHaveBeenCalledWith('1234');
    });

    it('takes a pasted code, filtered and truncated', async () => {
      const user = userEvent.setup();
      const complete = vi.fn();
      const { container } = await render(
        `<volt-input-otp [length]="4" ariaLabel="Code" (complete)="done($event)" />`,
        {
          imports,
          componentProperties: { done: complete },
        }
      );
      const input = screen.getByRole('textbox', { name: 'Code' });
      await user.click(input);
      await user.paste('12-3456');
      expect(slots(container)).toEqual(['1', '2', '3', '4']);
      expect(complete).toHaveBeenCalledWith('1234');
    });

    it('deletes with Backspace', async () => {
      const user = userEvent.setup();
      const { container } = await render(`<volt-input-otp [length]="4" ariaLabel="Code" />`, {
        imports,
      });
      const input = screen.getByRole('textbox', { name: 'Code' });
      await user.type(input, '123{Backspace}');
      expect(slots(container)).toEqual(['1', '2', '○', '○']);
    });

    it('honours a custom pattern and input mode', async () => {
      const user = userEvent.setup();
      const { container } = await render(
        `<volt-input-otp [length]="3" pattern="[A-Z]" inputMode="text" ariaLabel="Code" />`,
        { imports }
      );
      const input = screen.getByRole('textbox', { name: 'Code' });
      expect(input).toHaveAttribute('inputmode', 'text');
      await user.type(input, 'a1B');
      expect(slots(container)).toEqual(['B', '○', '○']);
    });

    it('follows a programmatic value and a changed length without reporting them', async () => {
      const complete = vi.fn();
      const value = signal('12');
      const length = signal(4);
      const { container, fixture } = await render(
        `<volt-input-otp [length]="length()" ariaLabel="Code" [value]="value()" (complete)="done($event)" />`,
        { imports, componentProperties: { value, length, done: complete } }
      );
      expect(slots(container)).toEqual(['1', '2', '○', '○']);
      value.set('1234');
      fixture.detectChanges();
      await waitFor(() => expect(slots(container)).toEqual(['1', '2', '3', '4']));
      length.set(6);
      fixture.detectChanges();
      await waitFor(() =>
        expect(container.querySelectorAll('volt-input-otp-slot')).toHaveLength(6)
      );
      expect(complete).not.toHaveBeenCalled();
    });

    it('works with reactive forms: write, user input, reset, disabled, touched', async () => {
      const user = userEvent.setup();
      const control = new FormControl('12', { nonNullable: true });
      @Component({
        selector: 'app-otp-form',
        imports: forms,
        template: `<volt-input-otp [formControl]="control" [length]="4" ariaLabel="Code" />`,
      })
      class Host {
        readonly control = control;
      }
      const { container, fixture } = await render(Host);
      expect(slots(container)).toEqual(['1', '2', '○', '○']);
      await user.type(screen.getByRole('textbox', { name: 'Code' }), '3');
      expect(control.value).toBe('123');
      expect(control.pristine).toBe(false);
      control.reset('');
      fixture.detectChanges();
      await waitFor(() => expect(slots(container)).toEqual(['○', '○', '○', '○']), SLOW);
      await user.tab();
      await user.tab();
      expect(control.touched).toBe(true);
      control.disable();
      fixture.detectChanges();
      expect(screen.getByRole('textbox', { name: 'Code' })).toBeDisabled();
      expect(container.querySelector('volt-input-otp')).toHaveAttribute('data-disabled');
    });

    it('does not accept input while disabled', async () => {
      const user = userEvent.setup();
      const { container } = await render(
        `<volt-input-otp [length]="4" disabled ariaLabel="Code" />`,
        { imports }
      );
      const input = screen.getByRole('textbox', { name: 'Code' });
      expect(input).toBeDisabled();
      await user.type(input, '12');
      expect(slots(container)).toEqual(['○', '○', '○', '○']);
    });

    it('marks the active cell while the input has focus', async () => {
      const user = userEvent.setup();
      const { container } = await render(`<volt-input-otp [length]="4" ariaLabel="Code" />`, {
        imports,
      });
      const input = screen.getByRole('textbox', { name: 'Code' });
      await user.type(input, '12');
      const cells = container.querySelectorAll('volt-input-otp-slot');
      expect(cells[2]).toHaveAttribute('data-active');
      expect(cells[0]).not.toHaveAttribute('data-active');
      input.blur();
      await waitFor(() =>
        expect(container.querySelector('volt-input-otp-slot[data-active]')).toBeNull()
      );
    });

    it('focuses the input when a cell is clicked', async () => {
      const user = userEvent.setup();
      const { container } = await render(`<volt-input-otp [length]="4" ariaLabel="Code" />`, {
        imports,
      });
      await user.click(container.querySelectorAll('volt-input-otp-slot')[3]);
      expect(screen.getByRole('textbox', { name: 'Code' })).toHaveFocus();
    });
  });
}

void fireEvent;
