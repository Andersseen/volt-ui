import { signal, type Type } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

/*
 * The observable Volt contract of the five families the last Recipes compositions needed —
 * Progress, Slider, Textarea, Navigation Menu and Combobox — written once and run against both
 * headless backends (`lib/quartz/ngp-and-quartz-coverage.spec.ts`). Ported from each family's own
 * spec (the behavioural reference) and widened where the plan asked for it. It asserts what a
 * consumer observes: roles, names, ARIA relationships, keyboard, emitted values, Forms state and
 * the `data-*` styling hooks. Never which primitive produced it.
 *
 * Where the engines deliberately differ (documented in docs/headless-backends.md) the assertion is
 * the part both promise: e.g. a submenu trigger reports `aria-expanded` and controls a panel that
 * holds the links, whatever role that panel has.
 */

export type Imports = readonly Type<unknown>[];

const SLOW = { timeout: 5000 };

export function describeProgressContract(label: string, imports: Imports): void {
  const bar = `<volt-progress [value]="value()" [min]="min()" [max]="max()" [valueLabel]="valueLabel()">
      <volt-progress-label>Upload</volt-progress-label><volt-progress-value>{{ value() }}</volt-progress-value>
    </volt-progress>`;
  const setup = (value: number | null, min = 0, max = 100) => {
    const props = {
      value: signal<number | null>(value),
      min: signal(min),
      max: signal(max),
      valueLabel: signal((v: number, mx: number, mn: number) =>
        mx === mn ? '0%' : `${Math.round(((v - mn) / (mx - mn)) * 100)}%`
      ),
    };
    return render(bar, { imports, componentProperties: props }).then(r => ({ ...r, props }));
  };
  const indicatorWidth = () =>
    (screen.getByRole('progressbar').querySelector('div > div') as HTMLElement).style.width;

  describe(`${label} progress — Volt contract`, () => {
    it('is a progressbar named by its projected label, with value text and a hidden value', async () => {
      const { container } = await setup(75);
      const progress = screen.getByRole('progressbar', { name: 'Upload' });
      expect(progress).toHaveAttribute('aria-valuemin', '0');
      expect(progress).toHaveAttribute('aria-valuemax', '100');
      expect(progress).toHaveAttribute('aria-valuenow', '75');
      expect(progress).toHaveAttribute('aria-valuetext', '75%');
      expect(progress).toHaveAttribute('data-progressing');
      expect(container.querySelector('volt-progress-value')).toHaveAttribute('aria-hidden', 'true');
    });

    it.each([
      [0, 0, 100, '0%'],
      [50, 0, 100, '50%'],
      [100, 0, 100, '100%'],
      [100, 50, 150, '50%'],
      [-10, -20, 0, '50%'],
    ])('value %d in [%d, %d] reads and paints %s', async (value, min, max, expected) => {
      await setup(value, min, max);
      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveAttribute('aria-valuetext', expected);
      expect(progress).toHaveAttribute('aria-valuenow', String(value));
      expect(indicatorWidth()).toBe(expected);
    });

    it('clamps a value outside the range for both the announcement and the paint', async () => {
      const { fixture, props } = await setup(140);
      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveAttribute('aria-valuenow', '100');
      expect(progress).toHaveAttribute('data-complete');
      expect(indicatorWidth()).toBe('100%');
      props.value.set(-5);
      await fixture.whenStable();
      expect(progress).toHaveAttribute('aria-valuenow', '0');
      expect(indicatorWidth()).toBe('0%');
    });

    it('is indeterminate with null: no value announced, no fill claimed', async () => {
      await setup(null);
      const progress = screen.getByRole('progressbar', { name: 'Upload' });
      expect(progress).not.toHaveAttribute('aria-valuenow');
      expect(progress).not.toHaveAttribute('aria-valuetext');
      expect(progress).toHaveAttribute('data-indeterminate');
      expect(indicatorWidth()).toBe('');
    });

    it('follows dynamic updates, determinate and back', async () => {
      const { fixture, props } = await setup(10);
      props.value.set(80);
      await fixture.whenStable();
      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveAttribute('aria-valuenow', '80');
      expect(indicatorWidth()).toBe('80%');
      props.value.set(null);
      await fixture.whenStable();
      expect(progress).toHaveAttribute('data-indeterminate');
      props.value.set(30);
      await fixture.whenStable();
      expect(progress).toHaveAttribute('aria-valuenow', '30');
      expect(progress).not.toHaveAttribute('data-indeterminate');
    });

    it('takes a custom value label and an aria-label instead of a projected label', async () => {
      await render(
        `<volt-progress [value]="3" [max]="4" aria-label="Steps" [valueLabel]="steps" />`,
        {
          imports,
          componentProperties: { steps: (v: number, max: number) => `Step ${v} of ${max}` },
        }
      );
      expect(screen.getByRole('progressbar', { name: 'Steps' })).toHaveAttribute(
        'aria-valuetext',
        'Step 3 of 4'
      );
    });
  });
}

export function describeSliderContract(label: string, imports: Imports): void {
  const user = () => userEvent.setup();

  describe(`${label} slider — Volt contract`, () => {
    it('renders a named slider thumb with its range and value', async () => {
      await render(`<volt-slider [value]="50" [min]="10" [max]="200" ariaLabel="Volume" />`, {
        imports,
      });
      const thumb = screen.getByRole('slider', { name: 'Volume' });
      expect(thumb).toHaveAttribute('aria-valuenow', '50');
      expect(thumb).toHaveAttribute('aria-valuemin', '10');
      expect(thumb).toHaveAttribute('aria-valuemax', '200');
      expect(thumb).toHaveAttribute('aria-orientation', 'horizontal');
      expect(thumb).toHaveAttribute('tabindex', '0');
    });

    it('steps with the arrow keys, Home and End, and reports each user change', async () => {
      const changes: number[] = [];
      await render(
        `<volt-slider [value]="50" ariaLabel="Volume" (valueChange)="changes.push($event)" />`,
        {
          imports,
          componentProperties: { changes },
        }
      );
      const thumb = screen.getByRole('slider');
      thumb.focus();
      await user().keyboard('{ArrowRight}{ArrowUp}');
      expect(thumb).toHaveAttribute('aria-valuenow', '52');
      await user().keyboard('{ArrowLeft}{ArrowDown}');
      expect(thumb).toHaveAttribute('aria-valuenow', '50');
      await user().keyboard('{End}');
      expect(thumb).toHaveAttribute('aria-valuenow', '100');
      await user().keyboard('{Home}');
      expect(thumb).toHaveAttribute('aria-valuenow', '0');
      expect(changes).toEqual([51, 52, 51, 50, 100, 0]);
    });

    it('is vertical on request: the hooks, ARIA and up/down keys follow', async () => {
      const { container } = await render(
        `<volt-slider orientation="vertical" [value]="5" ariaLabel="Level" />`,
        { imports }
      );
      const thumb = screen.getByRole('slider');
      expect(thumb).toHaveAttribute('aria-orientation', 'vertical');
      expect(container.querySelector('volt-slider')).toHaveAttribute(
        'data-orientation',
        'vertical'
      );
      thumb.focus();
      await user().keyboard('{ArrowUp}');
      expect(thumb).toHaveAttribute('aria-valuenow', '6');
    });

    it('is disabled: hooks, out of the tab order, keys ignored', async () => {
      await render(`<volt-slider disabled [value]="20" ariaLabel="Volume" />`, { imports });
      const thumb = screen.getByRole('slider');
      expect(thumb).toHaveAttribute('data-disabled');
      expect(thumb).toHaveAttribute('tabindex', '-1');
      thumb.focus();
      await user().keyboard('{ArrowRight}');
      expect(thumb).toHaveAttribute('aria-valuenow', '20');
    });

    it('works with Reactive Forms: write, user change, disable', async () => {
      const control = new FormControl(25, { nonNullable: true });
      const { fixture } = await render(
        `<volt-slider [formControl]="control" ariaLabel="Volume" />`,
        {
          imports: [...imports, ReactiveFormsModule],
          componentProperties: { control },
        }
      );
      const thumb = screen.getByRole('slider');
      expect(thumb).toHaveAttribute('aria-valuenow', '25');
      control.setValue(40);
      fixture.detectChanges();
      expect(thumb).toHaveAttribute('aria-valuenow', '40');
      expect(control.dirty).toBe(false);
      thumb.focus();
      await user().keyboard('{ArrowRight}');
      expect(control.value).toBe(41);
      control.disable();
      fixture.detectChanges();
      expect(thumb).toHaveAttribute('data-disabled');
      thumb.blur();
      await user().keyboard('{ArrowRight}');
      expect(control.value).toBe(41);
    });

    it('marks the control touched on blur and exposes the invalid state', async () => {
      const control = new FormControl<number | null>(null, Validators.required);
      const { fixture } = await render(
        `<volt-slider [formControl]="control" ariaLabel="Volume" />`,
        {
          imports: [...imports, ReactiveFormsModule],
          componentProperties: { control },
        }
      );
      const thumb = screen.getByRole('slider');
      expect(thumb).not.toHaveAttribute('aria-invalid');
      thumb.focus();
      await user().tab();
      fixture.detectChanges();
      expect(control.touched).toBe(true);
      expect(thumb).toHaveAttribute('aria-invalid', 'true');
    });

    it('works with template-driven forms', async () => {
      const { fixture } = await render(
        `<volt-slider [(ngModel)]="model.value" ariaLabel="Volume" />`,
        { imports: [...imports, FormsModule], componentProperties: { model: { value: 10 } } }
      );
      await fixture.whenStable();
      fixture.detectChanges();
      const thumb = screen.getByRole('slider');
      expect(thumb).toHaveAttribute('aria-valuenow', '10');
      thumb.focus();
      await user().keyboard('{ArrowRight}');
      expect(
        (fixture.componentInstance as unknown as { model: { value: number } }).model.value
      ).toBe(11);
    });

    it('returns to the template value on reset(), and writes an explicit reset value', async () => {
      const control = new FormControl<number | null>(50);
      const { fixture } = await render(
        `<volt-slider [formControl]="control" [min]="10" [value]="30" ariaLabel="Volume" />`,
        { imports: [...imports, ReactiveFormsModule], componentProperties: { control } }
      );
      const thumb = screen.getByRole('slider');
      expect(thumb).toHaveAttribute('aria-valuenow', '50');
      control.reset();
      await fixture.whenStable();
      expect(thumb).toHaveAttribute('aria-valuenow', '30');
      expect(control.value).toBeNull();
      expect(control.dirty).toBe(false);
      control.reset(70);
      await fixture.whenStable();
      expect(thumb).toHaveAttribute('aria-valuenow', '70');
    });
  });
}

export function describeTextareaContract(label: string, imports: Imports): void {
  const user = () => userEvent.setup();

  describe(`${label} textarea — Volt contract`, () => {
    it('renders a native textarea with placeholder, rows, resize and name', async () => {
      await render(
        `<volt-textarea placeholder="Type here..." rows="5" resize="none" name="bio" aria-label="Bio" />`,
        { imports }
      );
      const textarea = screen.getByRole('textbox', { name: 'Bio' });
      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea).toHaveAttribute('placeholder', 'Type here...');
      expect(textarea).toHaveAttribute('rows', '5');
      expect(textarea).toHaveAttribute('name', 'bio');
      expect(textarea.style.resize).toBe('none');
    });

    it('carries error and success states, required, readonly and disabled natively', async () => {
      const { container } = await render(
        `<volt-textarea state="error" aria-label="A" /><volt-textarea state="success" aria-label="B" />
         <volt-textarea required readonly aria-label="C" /><volt-textarea disabled aria-label="D" />`,
        { imports }
      );
      const [error, success, fixed, off] = Array.from(container.querySelectorAll('textarea'));
      expect(error).toHaveClass('border-error');
      expect(error).toHaveAttribute('aria-invalid', 'true');
      expect(success).toHaveClass('border-success');
      expect(success).not.toHaveAttribute('aria-invalid');
      expect(fixed).toBeRequired();
      expect(fixed).toHaveAttribute('readonly');
      expect(off).toBeDisabled();
    });

    it('merges class onto the native textarea and keeps the host clean; no duplicate id', async () => {
      const { container } = await render(
        `<volt-textarea class="font-mono px-2" aria-label="Notes" /><volt-textarea id="bio" aria-label="Bio" />`,
        { imports }
      );
      const native = screen.getByRole('textbox', { name: 'Notes' });
      expect(native).toHaveClass('font-mono', 'px-2');
      expect(container.querySelector('volt-textarea')).not.toHaveClass('font-mono');
      expect(container.querySelector('volt-textarea')).not.toHaveAttribute('aria-label');
      expect(container.querySelectorAll('#bio')).toHaveLength(1);
      expect(container.querySelector('#bio')!.tagName).toBe('TEXTAREA');
    });

    it('works with Reactive Forms: write, type, disable, touched and invalid', async () => {
      const control = new FormControl('initial', {
        nonNullable: true,
        validators: Validators.minLength(20),
      });
      const { fixture } = await render(
        `<volt-textarea [formControl]="control" aria-label="Message" />`,
        { imports: [...imports, ReactiveFormsModule], componentProperties: { control } }
      );
      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveValue('initial');
      control.setValue('updated');
      fixture.detectChanges();
      expect(textarea).toHaveValue('updated');
      expect(textarea).not.toHaveAttribute('aria-invalid');
      await user().clear(textarea);
      await user().type(textarea, 'typed message');
      expect(control.value).toBe('typed message');
      await user().tab();
      fixture.detectChanges();
      expect(control.touched).toBe(true);
      expect(textarea).toHaveAttribute('aria-invalid', 'true');
      control.disable();
      fixture.detectChanges();
      expect(textarea).toBeDisabled();
    });

    it('works with template-driven forms and [(value)]', async () => {
      const { fixture } = await render(
        `<volt-textarea [(ngModel)]="model.value" aria-label="A" /><volt-textarea [(value)]="model.other" aria-label="B" />`,
        {
          imports: [...imports, FormsModule],
          componentProperties: { model: { value: 'initial', other: '' } },
        }
      );
      await fixture.whenStable();
      fixture.detectChanges();
      const host = fixture.componentInstance as unknown as {
        model: { value: string; other: string };
      };
      await user().clear(screen.getByRole('textbox', { name: 'A' }));
      await user().type(screen.getByRole('textbox', { name: 'A' }), 'typed');
      await user().type(screen.getByRole('textbox', { name: 'B' }), 'bound');
      expect(host.model.value).toBe('typed');
      expect(host.model.other).toBe('bound');
    });

    it('is labelled and described by its form field, keeping a consumer aria-describedby', async () => {
      const control = new FormControl('', Validators.required);
      const { fixture } = await render(
        `<p id="extra">Markdown allowed.</p>
         <volt-form-field>
           <volt-label>Message</volt-label>
           <volt-textarea [formControl]="control" aria-describedby="extra" />
           <volt-hint>Plain text.</volt-hint>
           <volt-error validator="required">Required.</volt-error>
         </volt-form-field>`,
        { imports: [...imports, ReactiveFormsModule], componentProperties: { control } }
      );
      const textarea = screen.getByRole('textbox', { name: 'Message' });
      const described = () =>
        (textarea.getAttribute('aria-describedby') ?? '')
          .split(/\s+/)
          .map(id => document.getElementById(id)?.textContent?.trim());
      expect(described()).toEqual(expect.arrayContaining(['Markdown allowed.', 'Plain text.']));
      control.markAsTouched();
      control.updateValueAndValidity();
      fixture.detectChanges();
      await fixture.whenStable();
      await waitFor(() => expect(described()).toContain('Required.'));
    });
  });
}

const NAVIGATION = `
  <volt-navigation-menu aria-label="Primary" [variant]="variant()" [showDelay]="showDelay">
    <volt-navigation-menu-list>
      <volt-navigation-menu-item value="docs">
        <a voltNavigationMenuLink [active]="current() === 'docs'" href="/docs">Documentation</a>
      </volt-navigation-menu-item>
      <volt-navigation-menu-item value="products">
        <volt-navigation-menu-trigger [content]="productsTpl">Products</volt-navigation-menu-trigger>
      </volt-navigation-menu-item>
      <volt-navigation-menu-item value="company">
        <volt-navigation-menu-trigger [content]="companyTpl">Company</volt-navigation-menu-trigger>
      </volt-navigation-menu-item>
      <volt-navigation-menu-item>
        <a voltNavigationMenuLink current="location" [active]="current() === 'about'" href="#about">About</a>
      </volt-navigation-menu-item>
      <volt-navigation-menu-item>
        <a voltNavigationMenuLink disabled href="/beta">Beta</a>
      </volt-navigation-menu-item>
      <volt-navigation-menu-item>
        <volt-navigation-menu-trigger disabled [content]="companyTpl">Locked</volt-navigation-menu-trigger>
      </volt-navigation-menu-item>
    </volt-navigation-menu-list>
  </volt-navigation-menu>
  <ng-template #productsTpl>
    <volt-navigation-menu-content>
      <volt-navigation-menu-content-item><a href="/analytics">Analytics</a></volt-navigation-menu-content-item>
      <volt-navigation-menu-content-item><a href="/reports">Reports</a></volt-navigation-menu-content-item>
    </volt-navigation-menu-content>
  </ng-template>
  <ng-template #companyTpl>
    <volt-navigation-menu-content>
      <volt-navigation-menu-content-item><a href="/about-us">About us</a></volt-navigation-menu-content-item>
    </volt-navigation-menu-content>
  </ng-template>`;

export function describeNavigationMenuContract(label: string, imports: Imports): void {
  const setup = () => {
    // The tests click, and a click also points: past `showDelay` the hover opens the menu and the click
    // closes it, which a busy machine reaches. A delay no test lasts keeps the click the only actor.
    const props = { variant: signal('subtle'), current: signal('docs'), showDelay: 60_000 };
    return render(NAVIGATION, { imports, componentProperties: props }).then(r => ({ ...r, props }));
  };
  const trigger = (name: RegExp) => screen.getByRole('button', { name });

  describe(`${label} navigation menu — Volt contract`, () => {
    it('is a named navigation landmark of real links and disclosure buttons', async () => {
      await setup();
      const nav = screen.getByRole('navigation', { name: 'Primary' });
      expect(nav).toHaveAttribute('data-variant', 'subtle');
      expect(nav).toHaveAttribute('data-layout', 'inline');
      expect(nav).toHaveAttribute('data-orientation', 'horizontal');
      const docs = screen.getByRole('link', { name: 'Documentation' });
      expect(docs.tagName).toBe('A');
      expect(docs).toHaveAttribute('href', '/docs');
      const products = trigger(/Products/);
      expect(products.tagName).toBe('BUTTON');
      expect(products).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument();
    });

    it('marks only the current destination, page or location, and moves the mark', async () => {
      const { fixture, props } = await setup();
      const docs = screen.getByRole('link', { name: 'Documentation' });
      const about = screen.getByRole('link', { name: 'About' });
      expect(docs).toHaveAttribute('aria-current', 'page');
      expect(docs).toHaveAttribute('data-active');
      expect(about).not.toHaveAttribute('aria-current');
      props.current.set('about');
      fixture.detectChanges();
      await fixture.whenStable();
      await waitFor(() => expect(about).toHaveAttribute('aria-current', 'location'));
      expect(about).toHaveAttribute('data-active');
      expect(docs).not.toHaveAttribute('aria-current');
      expect(docs).not.toHaveAttribute('data-active');
    });

    it('opens a submenu from its trigger: expanded, controlling the panel with its links', async () => {
      const user = userEvent.setup();
      await setup();
      const products = trigger(/Products/);
      await user.click(products);
      await waitFor(() => expect(products).toHaveAttribute('aria-expanded', 'true'), SLOW);
      expect(products).toHaveAttribute('data-open');
      expect(products).not.toHaveAttribute('aria-current');
      const panel = document.getElementById(products.getAttribute('aria-controls') ?? '');
      expect(panel).not.toBeNull();
      expect(panel).toHaveAttribute('aria-labelledby', products.id);
      expect(panel).toContainElement(screen.getByRole('link', { name: 'Analytics' }));
      expect(screen.getByRole('link', { name: 'Reports' })).toBeInTheDocument();
    });

    it('swaps the open submenu when another trigger is activated', async () => {
      const user = userEvent.setup();
      await setup();
      await user.click(trigger(/Products/));
      await waitFor(
        () => expect(screen.getByRole('link', { name: 'Analytics' })).toBeInTheDocument(),
        SLOW
      );
      await user.click(trigger(/Company/));
      await waitFor(
        () => expect(screen.getByRole('link', { name: 'About us' })).toBeInTheDocument(),
        SLOW
      );
      expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument();
      await waitFor(
        () => expect(trigger(/Products/)).toHaveAttribute('aria-expanded', 'false'),
        SLOW
      );
    });

    it('closes on Escape and returns focus to the trigger', async () => {
      const user = userEvent.setup();
      await setup();
      const products = trigger(/Products/);
      await user.click(products);
      await waitFor(() => expect(products).toHaveAttribute('aria-expanded', 'true'), SLOW);
      screen.getByRole('link', { name: 'Analytics' }).focus();
      await user.keyboard('{Escape}');
      await waitFor(
        () => expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument(),
        SLOW
      );
      await waitFor(() => expect(products).toHaveAttribute('aria-expanded', 'false'), SLOW);
      expect(products).toHaveFocus();
    });

    it('a disabled link is announced as disabled and does not navigate', async () => {
      const user = userEvent.setup();
      await setup();
      const beta = screen.getByRole('link', { name: 'Beta' });
      expect(beta).toHaveAttribute('aria-disabled', 'true');
      expect(beta).toHaveAttribute('data-disabled');
      let navigated: boolean | undefined;
      beta.addEventListener('click', event => (navigated = !event.defaultPrevented));
      await user.click(beta, { pointerEventsCheck: 0 });
      expect(navigated).toBe(false);
    });

    it('a disabled trigger is announced as disabled and does not open', async () => {
      const user = userEvent.setup();
      await setup();
      const locked = trigger(/Locked/);
      expect(locked).toHaveAttribute('aria-disabled', 'true');
      expect(locked).toHaveAttribute('data-disabled');
      locked.focus();
      await user.keyboard('{Enter}');
      await user.click(locked, { pointerEventsCheck: 0 });
      expect(locked).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('link', { name: 'About us' })).not.toBeInTheDocument();
    });

    it('restyles links and triggers together when the variant changes', async () => {
      const { fixture, props } = await setup();
      const docs = screen.getByRole('link', { name: 'Documentation' });
      const products = trigger(/Products/);
      const before = { link: docs.className, trigger: products.className };
      props.variant.set('pill');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(screen.getByRole('navigation')).toHaveAttribute('data-variant', 'pill');
      expect(docs.className).not.toBe(before.link);
      expect(products.className).not.toBe(before.trigger);
    });
  });
}

interface Person {
  id: number;
  name: string;
}
const ALICE: Person = { id: 1, name: 'Alice' };
const BOB: Person = { id: 2, name: 'Bob' };

export function describeComboboxContract(label: string, imports: Imports): void {
  const status = () => screen.getByRole('status');

  describe(`${label} combobox — Volt contract`, () => {
    it('is a named combobox with a placeholder and a named toggle button', async () => {
      await render(
        `<volt-combobox label="Framework" [items]="items" placeholder="Pick" toggleLabel="Show frameworks" />`,
        { imports, componentProperties: { items: ['Angular', 'React'] } }
      );
      const input = screen.getByRole('combobox', { name: 'Framework' });
      expect(input).toHaveAttribute('placeholder', 'Pick');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('button', { name: 'Show frameworks' })).toBeInTheDocument();
    });

    it('shows the selected label, opens on focus, filters as the user types and selects', async () => {
      const value = signal<string | undefined>('Angular');
      const { fixture } = await render(
        `<volt-combobox label="Framework" [items]="items" [(value)]="value" />`,
        { imports, componentProperties: { items: ['Angular', 'React', 'Vue', 'Svelte'], value } }
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveValue('Angular');
      await userEvent.click(input);
      await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
      const listbox = screen.getByRole('listbox');
      expect(input).toHaveAttribute('aria-controls', listbox.id);
      expect(screen.getAllByRole('option')).toHaveLength(4);
      await userEvent.clear(input);
      await userEvent.type(input, 'Re');
      expect(screen.getAllByRole('option').map(o => o.textContent?.trim())).toEqual(['React']);
      await userEvent.click(screen.getByRole('option', { name: 'React' }));
      expect(value()).toBe('React');
      expect(input).toHaveValue('React');
      await fixture.whenStable();
      expect(screen.queryByRole('listbox')).toBeNull();
    });

    // Quartz 0.16 drops its selection when the text diverges and then rewrote the input from the
    // empty selection: "Angular" plus one keystroke became an empty field, and with `''` as the
    // "nothing selected" value the first character typed was lost.
    it('keeps what the user types when the text stops matching the selection', async () => {
      const value = signal<string | undefined>('Angular');
      const { fixture } = await render(
        `<volt-combobox label="Framework" [items]="items" [(value)]="value" />`,
        { imports, componentProperties: { items: ['Angular', 'React'], value } }
      );
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.type(input, 'x');
      await fixture.whenStable();
      expect(input).toHaveValue('Angularx');
      await userEvent.type(input, 'y');
      await fixture.whenStable();
      expect(input).toHaveValue('Angularxy');
    });

    it('keeps the first character typed when the value is an empty string', async () => {
      const value = signal<string | undefined>('');
      const { fixture } = await render(
        `<volt-combobox label="Framework" [items]="items" [(value)]="value" />`,
        { imports, componentProperties: { items: ['Angular', 'React'], value } }
      );
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.type(input, 'R');
      await fixture.whenStable();
      expect(input).toHaveValue('R');
      await userEvent.type(input, 'e');
      await fixture.whenStable();
      expect(input).toHaveValue('Re');
      expect(screen.getAllByRole('option').map(o => o.textContent?.trim())).toEqual(['React']);
    });

    it('clears the input when the value is reset', async () => {
      const value = signal<string | undefined>('React');
      const { fixture } = await render(
        `<volt-combobox label="Framework" [items]="items" [(value)]="value" />`,
        { imports, componentProperties: { items: ['Angular', 'React'], value } }
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveValue('React');
      value.set(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(input).toHaveValue('');
    });

    it('navigates with the keyboard through an active descendant and selects with Enter', async () => {
      const value = signal<string | undefined>(undefined);
      await render(`<volt-combobox label="Framework" [items]="items" [(value)]="value" />`, {
        imports,
        componentProperties: { items: ['Angular', 'React', 'Vue'], value },
      });
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      const active = () =>
        document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
      await waitFor(() => expect(active()).toHaveTextContent('Angular'));
      await userEvent.keyboard('{ArrowDown}');
      expect(active()).toHaveTextContent('React');
      await userEvent.keyboard('{Enter}');
      expect(value()).toBe('React');
      expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('compares object values with compareWith and labels them with itemLabel', async () => {
      const value = signal<Person | undefined>({ ...BOB });
      await render(
        `<volt-combobox label="Owner" [items]="people" [itemLabel]="name" [compareWith]="sameId" [trackByFn]="byId" [(value)]="value" />`,
        {
          imports,
          componentProperties: {
            people: [ALICE, BOB],
            value,
            name: (item: unknown) => (item as Person).name,
            sameId: (a: unknown, b: unknown) => (a as Person)?.id === (b as Person)?.id,
            byId: (_i: number, item: unknown) => (item as Person).id,
          },
        }
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveValue('Bob');
      await userEvent.click(input);
      expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('data-selected');
      expect(screen.getByRole('option', { name: 'Alice' })).not.toHaveAttribute('data-selected');
      await userEvent.click(screen.getByRole('option', { name: 'Alice' }));
      expect(value()).toBe(ALICE);
    });

    it('selects several object values, shows their labels and toggles one out', async () => {
      const value = signal<Person[]>([ALICE]);
      await render(
        `<volt-combobox label="Owners" multiple [items]="people" [itemLabel]="name" [compareWith]="sameId" [(value)]="value" />`,
        {
          imports,
          componentProperties: {
            people: [ALICE, BOB],
            value,
            name: (item: unknown) => (item as Person).name,
            sameId: (a: unknown, b: unknown) => (a as Person)?.id === (b as Person)?.id,
          },
        }
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveValue('Alice');
      await userEvent.click(input);
      expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
      await userEvent.click(screen.getByRole('option', { name: 'Bob' }));
      expect(value()).toEqual([ALICE, BOB]);
      await waitFor(() => expect(input).toHaveValue('Alice, Bob'));
      await userEvent.click(screen.getByRole('option', { name: 'Alice' }));
      expect(value()).toEqual([BOB]);
    });

    it('supports the Reactive Forms value, touched and disabled contracts', async () => {
      const control = new FormControl<string | null>('Angular');
      const { fixture } = await render(
        `<volt-combobox [formControl]="control" [items]="items" label="Framework" />`,
        {
          imports: [...imports, ReactiveFormsModule],
          componentProperties: { control, items: ['Angular', 'React', 'Vue', 'Svelte'] },
        }
      );
      const input = screen.getByRole('combobox', { name: 'Framework' });
      expect(input).toHaveValue('Angular');
      control.setValue('Svelte');
      await fixture.whenStable();
      expect(input).toHaveValue('Svelte');
      expect(control.dirty).toBe(false);
      await userEvent.click(input);
      await userEvent.clear(input);
      await userEvent.type(input, 'Vue');
      await userEvent.click(screen.getByRole('option', { name: 'Vue' }));
      expect(control.value).toBe('Vue');
      await userEvent.tab();
      expect(control.touched).toBe(true);
      control.reset();
      await fixture.whenStable();
      expect(input).toHaveValue('');
      control.disable();
      await fixture.whenStable();
      expect(input).toBeDisabled();
    });

    describe('remote results (filterMode="manual")', () => {
      const remote = async () => {
        const host = {
          results: signal<Person[]>([]),
          loading: signal(false),
          query: signal(''),
          queries: [] as string[],
          control: new FormControl<Person | null>(null),
          label: (item: unknown) => (item as Person).name,
          sameId: (a: unknown, b: unknown) => (a as Person)?.id === (b as Person)?.id,
          byId: (_i: number, item: unknown) => (item as Person).id,
          onQuery(value: string) {
            host.queries.push(value);
            host.query.set(value);
          },
        };
        const rendered = await render(
          `<volt-combobox label="Owner" filterMode="manual" [items]="results()" [loading]="loading()"
             [itemLabel]="label" [compareWith]="sameId" [trackByFn]="byId"
             [emptyText]="'No matches for ' + query()" [formControl]="control"
             (queryChange)="onQuery($event)" />`,
          { imports: [...imports, ReactiveFormsModule], componentProperties: host }
        );
        return { ...rendered, host, input: screen.getByRole('combobox', { name: 'Owner' }) };
      };

      it('renders the items exactly as supplied, without filtering them again', async () => {
        const { host, input, fixture } = await remote();
        host.results.set([ALICE, BOB]);
        await fixture.whenStable();
        await userEvent.click(input);
        await userEvent.type(input, 'zzz');
        expect(screen.getAllByRole('option').map(o => o.textContent?.trim())).toEqual([
          'Alice',
          'Bob',
        ]);
      });

      it('emits queryChange for typing only, not when a selection writes its label back', async () => {
        const { host, input, fixture } = await remote();
        await userEvent.click(input);
        await userEvent.type(input, 'al');
        expect(host.queries).toEqual(['a', 'al']);
        host.results.set([ALICE]);
        await fixture.whenStable();
        await userEvent.click(screen.getByRole('option', { name: 'Alice' }));
        expect(input).toHaveValue('Alice');
        expect(host.control.value).toEqual(ALICE);
        await userEvent.keyboard('{Escape}');
        host.control.setValue(BOB);
        await fixture.whenStable();
        expect(input).toHaveValue('Bob');
        expect(host.queries).toEqual(['a', 'al']);
      });

      it('announces loading, then the result count, through one polite live region', async () => {
        const { host, input, fixture } = await remote();
        await userEvent.click(input);
        expect(status()).toHaveTextContent('');
        expect(status()).toHaveAttribute('aria-live', 'polite');
        await userEvent.type(input, 'a');
        host.loading.set(true);
        await fixture.whenStable();
        expect(status()).toHaveTextContent('Loading…');
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
        expect(document.querySelector('[data-combobox-loading]')).toHaveAttribute(
          'aria-hidden',
          'true'
        );
        host.results.set([ALICE, BOB]);
        host.loading.set(false);
        await fixture.whenStable();
        expect(status()).toHaveTextContent('2 results available.');
        expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
        expect(document.querySelector('[data-combobox-loading]')).toBeNull();
        expect(screen.getAllByRole('status')).toHaveLength(1);
      });

      it('shows and announces the consumer-supplied empty text, never while loading', async () => {
        const { host, input, fixture } = await remote();
        await userEvent.click(input);
        await userEvent.type(input, 'xyz');
        await fixture.whenStable();
        expect(document.querySelector('[data-combobox-empty]')).toHaveTextContent(
          'No matches for xyz'
        );
        expect(status()).toHaveTextContent('No matches for xyz');
        host.loading.set(true);
        await fixture.whenStable();
        expect(document.querySelector('[data-combobox-empty]')).toBeNull();
      });

      it('keeps the selection while the user searches and restores its label on leaving', async () => {
        const { host, input, fixture } = await remote();
        host.results.set([ALICE, BOB]);
        await fixture.whenStable();
        await userEvent.click(input);
        await userEvent.click(screen.getByRole('option', { name: 'Bob' }));
        expect(host.control.value).toEqual(BOB);
        await userEvent.click(input);
        await userEvent.type(input, 'ali');
        host.results.set([ALICE]);
        await fixture.whenStable();
        expect(host.control.value).toEqual(BOB);
        await userEvent.tab();
        await waitFor(() => expect(input).toHaveValue('Bob'));
        expect(host.control.value).toEqual(BOB);
      });

      it('selects from supplied results with the keyboard and closes', async () => {
        const { host, input, fixture } = await remote();
        await userEvent.click(input);
        await userEvent.type(input, 'a');
        host.results.set([ALICE, BOB]);
        await fixture.whenStable();
        await userEvent.keyboard('{ArrowDown}{Enter}');
        expect(host.control.value).toEqual(BOB);
        expect(input).toHaveValue('Bob');
        expect(screen.queryByRole('listbox')).toBeNull();
      });

      /*
       * The engine may defer "highlight the first option" to an animation frame after typing. These
       * hold the frames back and run them at chosen moments, so the order is not left to chance.
       */
      const heldFrames = () => {
        const frames: FrameRequestCallback[] = [];
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback =>
          frames.push(callback)
        );
        return () => {
          while (frames.length) frames.shift()!(performance.now());
        };
      };
      const active = (input: HTMLElement) =>
        document
          .getElementById(input.getAttribute('aria-activedescendant') ?? '')
          ?.textContent?.trim();
      const CAROL = { id: 3, name: 'Carol' };

      it.each([
        ['second', '{ArrowDown}', BOB],
        ['third', '{ArrowDown}{ArrowDown}', CAROL],
      ])(
        'keeps the %s option highlighted when a pending frame runs, and Enter selects it',
        async (_, keys, expected) => {
          const { host, input, fixture } = await remote();
          const changes: unknown[] = [];
          host.control.valueChanges.subscribe(value => changes.push(value));
          await userEvent.click(input);
          const flush = heldFrames();
          await userEvent.type(input, 'a');
          host.results.set([ALICE, BOB, CAROL]);
          await fixture.whenStable();
          await userEvent.keyboard(keys);
          flush();
          await fixture.whenStable();
          expect(active(input)).toBe(expected.name);
          await userEvent.keyboard('{Enter}');
          flush();
          expect(host.control.value).toEqual(expected);
          expect(changes).toEqual([expected]);
          expect(host.queries).toEqual(['a']);
          vi.restoreAllMocks();
        }
      );

      it('selects what is highlighted when the user types again after navigating', async () => {
        const { host, input, fixture } = await remote();
        await userEvent.click(input);
        const flush = heldFrames();
        await userEvent.type(input, 'a');
        host.results.set([ALICE, BOB]);
        await fixture.whenStable();
        await userEvent.keyboard('{ArrowDown}');
        await userEvent.type(input, 'l');
        flush();
        await fixture.whenStable();
        const highlighted = active(input);
        await userEvent.keyboard('{Enter}');
        expect(host.control.value?.name).toBe(highlighted);
        vi.restoreAllMocks();
      });

      it('selects the highlighted option after loading, empty and replaced results, and on reopening', async () => {
        const { host, input, fixture } = await remote();
        await userEvent.click(input);
        await userEvent.type(input, 'x');
        host.loading.set(true);
        await fixture.whenStable();
        host.loading.set(false);
        await fixture.whenStable();
        expect(screen.queryAllByRole('option')).toHaveLength(0);
        host.results.set([ALICE, BOB]);
        await fixture.whenStable();
        host.results.set([BOB, CAROL]);
        await fixture.whenStable();
        await userEvent.keyboard('{ArrowDown}');
        const highlighted = active(input);
        await userEvent.keyboard('{Enter}');
        expect(host.control.value?.name).toBe(highlighted);
        const first = host.control.value;

        const flush = heldFrames();
        // Reopen with a value selected.
        await userEvent.keyboard('{ArrowDown}');
        flush();
        await fixture.whenStable();
        const reopened = active(input);
        await userEvent.keyboard('{Enter}');
        // Enter on the selected option deselects it (`allowDeselect`).
        expect(host.control.value?.name).toBe(reopened === first?.name ? undefined : reopened);
        expect(host.queries).toEqual(['x']);
        vi.restoreAllMocks();
      });
    });
  });
}
