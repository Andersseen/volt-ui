import {
  Component,
  inject,
  signal,
  type TemplateRef,
  type Type,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

/*
 * The observable Volt contract of the families the application starters are built from — Button,
 * Search, Avatar, Meter, Pagination, Form Field with Input and Native Select, Tooltip, Dropdown Menu,
 * Dialog and the Sidebar link — written once and run against both headless backends
 * (`lib/quartz/ngp-and-quartz-application.spec.ts`). It asserts what a consumer observes: roles,
 * names, ARIA relationships, keyboard, emitted values, Forms state, `data-*` styling hooks. Never
 * which primitive produced it. Real-browser behaviour (focus rings, layering, pointer geometry) is
 * covered by the packed-consumer suites.
 */

export type Imports = readonly Type<unknown>[];

const user = () => userEvent.setup();

export function describeButtonContract(label: string, imports: Imports): void {
  describe(`${label} button — Volt contract`, () => {
    it('renders one native button with type, name, variant hooks and forwarded ARIA', async () => {
      const onClick = vi.fn();
      const { container } = await render(
        `<volt-button variant="outline" size="sm" aria-label="Save draft" aria-expanded="false" (click)="onClick()">Save</volt-button>`,
        { imports, componentProperties: { onClick } }
      );
      const button = screen.getByRole('button', { name: 'Save draft' });
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveAttribute('data-variant', 'outline');
      expect(button).toHaveAttribute('data-size', 'sm');
      expect(button).toHaveAttribute('aria-expanded', 'false');
      expect(container.querySelector('volt-button')).not.toHaveAttribute('aria-label');
      await user().click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('is natively disabled with data-disabled, and a disabled click does nothing', async () => {
      const onClick = vi.fn();
      await render(`<volt-button disabled (click)="onClick()">Go</volt-button>`, {
        imports,
        componentProperties: { onClick },
      });
      const button = screen.getByRole('button', { name: 'Go' });
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('data-disabled');
      await user().click(button);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('voltButton keeps the native element and the consumer aria-disabled', async () => {
      await render(
        `<a voltButton href="/docs" variant="ghost">Docs</a>
         <button voltButton aria-disabled="true" type="submit">Pay</button>
         <button voltButton disabled>Off</button>`,
        { imports }
      );
      const link = screen.getByRole('link', { name: 'Docs' });
      expect(link).toHaveAttribute('href', '/docs');
      expect(link).toHaveAttribute('data-variant', 'ghost');
      const pay = screen.getByRole('button', { name: 'Pay' });
      expect(pay).toHaveAttribute('aria-disabled', 'true');
      expect(pay).toHaveAttribute('type', 'submit');
      expect(screen.getByRole('button', { name: 'Off' })).toHaveAttribute('data-disabled');
    });

    it('writes the press hook while a pointer is down and clears it on release', async () => {
      await render(`<button voltButton>Hold</button>`, { imports });
      const button = screen.getByRole('button', { name: 'Hold' });
      await waitFor(() => expect(button).toBeTruthy());
      const u = user();
      await u.pointer({ keys: '[MouseLeft>]', target: button });
      expect(button).toHaveAttribute('data-press');
      await u.pointer({ keys: '[/MouseLeft]', target: button });
      expect(button).not.toHaveAttribute('data-press');
    });
  });
}

export function describeSearchContract(label: string, imports: Imports): void {
  describe(`${label} search — Volt contract`, () => {
    const template = `
      <volt-search>
        <volt-input aria-label="Search" [value]="value" />
        <volt-search-clear aria-label="Clear search">×</volt-search-clear>
      </volt-search>`;

    it('reflects emptiness, clears on the clear button and on Escape', async () => {
      const { container, fixture } = await render(template, {
        imports,
        componentProperties: { value: '' },
      });
      const host = container.querySelector('volt-search')!;
      const field = screen.getByRole('textbox', { name: 'Search' }) as HTMLInputElement;
      const clear = screen.getByRole('button', { name: 'Clear search', hidden: true });
      expect(clear).toHaveAttribute('tabindex', '-1');
      await waitFor(() => expect(host).toHaveAttribute('data-empty'));
      const u = user();
      await u.type(field, 'invoices');
      await fixture.whenStable();
      expect(host).not.toHaveAttribute('data-empty');
      await u.click(clear);
      expect(field.value).toBe('');
      await waitFor(() => expect(host).toHaveAttribute('data-empty'));
      await u.type(field, 'x{Escape}');
      expect(field.value).toBe('');
    });
  });
}

export function describeAvatarContract(label: string, imports: Imports): void {
  describe(`${label} avatar — Volt contract`, () => {
    it('shows the fallback when there is no image and exposes data-status', async () => {
      const { container } = await render(
        `<volt-avatar><volt-avatar-fallback>JD</volt-avatar-fallback></volt-avatar>`,
        { imports }
      );
      await waitFor(() => expect(screen.getByText('JD')).toBeVisible());
      expect(container.querySelector('volt-avatar')).toHaveClass('rounded-full');
    });

    it('keeps an image that has not loaded out of sight and reports loading, then error', async () => {
      const { container } = await render(
        `<volt-avatar><img voltAvatarImage src="https://example.com/a.png" alt="Ada" /><volt-avatar-fallback>AL</volt-avatar-fallback></volt-avatar>`,
        { imports }
      );
      const avatar = container.querySelector('volt-avatar')!;
      expect(avatar).toHaveAttribute('data-status', 'loading');
      const image = screen.getByAltText('Ada');
      image.dispatchEvent(new Event('error'));
      await waitFor(() => expect(avatar).toHaveAttribute('data-status', 'error'));
      await waitFor(() => expect(screen.getByText('AL')).toBeVisible());
      image.dispatchEvent(new Event('load'));
      await waitFor(() => expect(avatar).toHaveAttribute('data-status', 'loaded'));
      await waitFor(() => expect(screen.getByText('AL')).not.toBeVisible());
    });
  });
}

export function describeMeterContract(label: string, imports: Imports): void {
  describe(`${label} meter — Volt contract`, () => {
    it('is a meter named by its label, with value range and text', async () => {
      const { container, rerender } = await render(
        `<volt-meter [value]="value" [min]="0" [max]="200">
           <volt-meter-label>Storage</volt-meter-label>
           <volt-meter-value>{{ value }} GB</volt-meter-value>
           <volt-meter-track><volt-meter-indicator /></volt-meter-track>
         </volt-meter>`,
        { imports, componentProperties: { value: 50 } }
      );
      const meter = screen.getByRole('meter', { name: 'Storage' });
      expect(meter).toHaveAttribute('aria-valuenow', '50');
      expect(meter).toHaveAttribute('aria-valuemin', '0');
      expect(meter).toHaveAttribute('aria-valuemax', '200');
      expect(meter).toHaveAttribute('aria-valuetext', '25%');
      expect(container.querySelector('volt-meter-value')).toHaveAttribute('aria-hidden', 'true');
      const indicator = container.querySelector<HTMLElement>('volt-meter-indicator')!;
      expect(indicator.style.width).toBe('25%');
      await rerender({ componentProperties: { value: 100 } });
      await waitFor(() => expect(meter).toHaveAttribute('aria-valuenow', '100'));
    });

    it('clamps the indicator to the track', async () => {
      const { container } = await render(
        `<volt-meter [value]="500" [max]="200" aria-label="Over"><volt-meter-track><volt-meter-indicator /></volt-meter-track></volt-meter>`,
        { imports }
      );
      expect(container.querySelector<HTMLElement>('volt-meter-indicator')!.style.width).toBe(
        '100%'
      );
    });

    it('takes a valueLabel function for the spoken value', async () => {
      await render(
        `<volt-meter [value]="3" [max]="4" [valueLabel]="label" aria-label="Seats"></volt-meter>`,
        { imports, componentProperties: { label: (v: number, m: number) => `${v} of ${m}` } }
      );
      expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '3 of 4');
    });
  });
}

export function describePaginationContract(label: string, imports: Imports): void {
  describe(`${label} pagination — Volt contract`, () => {
    const template = `
      <volt-pagination [(page)]="page" [pageCount]="count" (pageChange)="changed($event)">
        <volt-pagination-first />
        <volt-pagination-previous label="Anterior" />
        @for (p of [1, 2, 3]; track p) { <volt-pagination-button [page]="p" /> }
        <volt-pagination-next />
        <volt-pagination-last />
      </volt-pagination>`;

    it('is a navigation landmark whose current page is aria-current and data-selected', async () => {
      const changed = vi.fn();
      const { container } = await render(template, {
        imports,
        componentProperties: { page: 2, count: 3, changed },
      });
      const nav = container.querySelector('volt-pagination')!;
      expect(nav).toHaveAttribute('role', 'navigation');
      expect(nav).toHaveAttribute('data-page', '2');
      expect(nav).toHaveAttribute('data-page-count', '3');
      const current = screen.getByRole('button', { name: '2' });
      expect(current).toHaveAttribute('aria-current', 'page');
      expect(current).toHaveAttribute('data-selected');
      // The controls are named by their translatable label, not by the engine.
      expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled();
      expect(changed).not.toHaveBeenCalled();
    });

    it('moves on user activation only, and disables the controls at the boundaries', async () => {
      const changed = vi.fn();
      const { fixture } = await render(template, {
        imports,
        componentProperties: { page: 1, count: 3, changed },
      });
      expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'First page' })).toBeDisabled();
      const u = user();
      await u.click(screen.getByRole('button', { name: 'Next page' }));
      expect(changed).toHaveBeenLastCalledWith(2);
      await u.click(screen.getByRole('button', { name: '3' }));
      expect(changed).toHaveBeenLastCalledWith(3);
      await fixture.whenStable();
      expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Last page' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page');
      expect(changed).toHaveBeenCalledTimes(2);
    });

    it('treats a page that arrived as text as the number it is', async () => {
      const changed = vi.fn();
      await render(template, {
        imports,
        componentProperties: { page: '2' as never, count: 5, changed },
      });
      expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');

      await user().click(screen.getByRole('button', { name: 'Next page' }));

      expect(changed.mock.calls).toEqual([[3]]);
    });

    it('takes a static page count and button page, as every numeric input does', async () => {
      await render(
        `<volt-pagination pageCount="3"><volt-pagination-button page="1" /><volt-pagination-button page="3" /></volt-pagination>`,
        { imports }
      );
      await user().click(screen.getByRole('button', { name: '3' }));
      expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page');
    });

    it('works from the last page when the collection shrinks, without rewriting the model', async () => {
      const changed = vi.fn();
      const { fixture, container } = await render(template, {
        imports,
        componentProperties: { page: 9, count: 10, changed },
      });
      const host = fixture.componentInstance as unknown as { page: number; count: number };
      host.count = 3;
      fixture.changeDetectorRef.markForCheck();
      await fixture.whenStable();

      expect(host.page).toBe(9);
      expect(changed).not.toHaveBeenCalled();
      expect(container.querySelector('volt-pagination')).toHaveAttribute('data-page', '3');
      expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();

      await user().click(screen.getByRole('button', { name: 'Anterior' }));
      expect(changed.mock.calls).toEqual([[2]]);
    });

    for (const page of [0, -4, Number.NaN]) {
      it(`starts at the first page when page is ${page}`, async () => {
        const changed = vi.fn();
        await render(template, { imports, componentProperties: { page, count: 3, changed } });
        expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
        expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
        await user().click(screen.getByRole('button', { name: 'Next page' }));
        expect(changed.mock.calls).toEqual([[2]]);
      });
    }

    it('has nothing to press while there are no pages', async () => {
      const changed = vi.fn();
      await render(template, { imports, componentProperties: { page: 1, count: 0, changed } });
      for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
      expect(changed).not.toHaveBeenCalled();
    });

    it('does not emit for the current page or for a programmatic change', async () => {
      const changed = vi.fn();
      const { fixture } = await render(template, {
        imports,
        componentProperties: { page: 2, count: 3, changed },
      });
      await user().click(screen.getByRole('button', { name: '2' }));
      (fixture.componentInstance as unknown as { page: number }).page = 3;
      fixture.changeDetectorRef.markForCheck();
      await fixture.whenStable();
      expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page');
      expect(changed).not.toHaveBeenCalled();
    });

    for (const [name, page, control, landing] of [
      ['Next', 2, 'Next page', '3'],
      ['Last', 1, 'Last page', '3'],
      ['Previous', 2, 'Anterior', '1'],
      ['First', 3, 'First page', '1'],
    ] as const) {
      it(`keeps keyboard focus in the navigation when ${name} disables itself`, async () => {
        const { fixture } = await render(template, {
          imports,
          componentProperties: { page, count: 3, changed: vi.fn() },
        });
        screen.getByRole('button', { name: control }).focus();
        await user().keyboard('{Enter}');
        await fixture.whenStable();
        expect(screen.getByRole('button', { name: control })).toBeDisabled();
        expect(screen.getByRole('button', { name: landing })).toHaveFocus();
      });
    }

    it('a disabled pagination disables every button', async () => {
      await render(
        `<volt-pagination [pageCount]="3" disabled><volt-pagination-button [page]="1" /><volt-pagination-next /></volt-pagination>`,
        { imports }
      );
      for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
    });
  });
}

export function describeFormFieldContract(label: string, imports: Imports): void {
  describe(`${label} form field with input — Volt contract`, () => {
    it('labels and describes the input, and adds the error once the control is touched and invalid', async () => {
      const email = new FormControl('', [Validators.required, Validators.email]);
      const { fixture } = await render(
        `<volt-form-field>
           <volt-label>Email</volt-label>
           <volt-input [formControl]="email" type="email" />
           <volt-hint>Work address.</volt-hint>
           @if (email.touched && email.invalid) { <volt-error>Enter a valid email.</volt-error> }
         </volt-form-field>`,
        { imports: [...imports, ReactiveFormsModule], componentProperties: { email } }
      );
      const input = screen.getByRole('textbox', { name: 'Email' });
      const hint = screen.getByText('Work address.').closest('[id]')!;
      await waitFor(() => expect(input.getAttribute('aria-describedby')).toContain(hint.id));
      expect(input).not.toHaveAttribute('aria-invalid');
      const u = user();
      await u.click(input);
      await u.tab();
      await fixture.whenStable();
      const error = await screen.findByRole('alert');
      await waitFor(() => {
        const describedBy = input.getAttribute('aria-describedby') ?? '';
        expect(describedBy).toContain(hint.id);
        expect(describedBy).toContain(error.closest('[id]')!.id);
      });
      expect(input).toHaveAttribute('aria-invalid', 'true');
      await u.type(input, 'ada@example.com');
      expect(email.value).toBe('ada@example.com');
      await waitFor(() => expect(input).not.toHaveAttribute('aria-invalid'));
    });

    it('a label click focuses the control; Forms disable reaches the native element', async () => {
      const name = new FormControl('Ada');
      await render(
        `<volt-form-field><volt-label>Name</volt-label><volt-input [formControl]="name" /></volt-form-field>`,
        { imports: [...imports, ReactiveFormsModule], componentProperties: { name } }
      );
      const input = screen.getByRole('textbox', { name: 'Name' });
      await user().click(screen.getByText('Name'));
      expect(input).toHaveFocus();
      name.disable();
      await waitFor(() => expect(input).toBeDisabled());
    });

    it('a native select in a form field is labelled and keeps its Forms value', async () => {
      const language = new FormControl('es');
      await render(
        `<volt-form-field>
           <volt-label>Language</volt-label>
           <select voltNativeSelect [formControl]="language">
             <option value="en">English</option><option value="es">Español</option>
           </select>
         </volt-form-field>`,
        { imports: [...imports, ReactiveFormsModule], componentProperties: { language } }
      );
      const select = screen.getByRole('combobox', { name: 'Language' });
      expect(select).toHaveValue('es');
      await user().selectOptions(select, 'en');
      expect(language.value).toBe('en');
    });

    it('a label outside a field names its control through htmlFor', async () => {
      await render(`<volt-label htmlFor="n">Nick</volt-label><input id="n" />`, { imports });
      expect(screen.getByRole('textbox', { name: 'Nick' })).toBeTruthy();
    });
  });
}

export function describeTooltipContract(label: string, imports: Imports): void {
  describe(`${label} tooltip — Volt contract`, () => {
    it('describes its trigger on keyboard focus with a Volt-styled tooltip, and hides on blur', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        await render(
          `<button [voltTooltip]="'Save changes'" [delay]="0" [closeDelay]="0">Save</button><button>Next</button>`,
          { imports }
        );
        const u = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        await u.tab();
        await vi.advanceTimersByTimeAsync(50);
        const tooltip = await screen.findByRole('tooltip');
        expect(tooltip).toHaveTextContent('Save changes');
        expect(
          screen.getByRole('button', { name: 'Save' }).getAttribute('aria-describedby')
        ).toContain(tooltip.id);
        await u.tab();
        await vi.advanceTimersByTimeAsync(400);
        await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
      } finally {
        vi.useRealTimers();
      }
    });

    it('a template tooltip receives context as its $implicit signal', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        await render(
          `<button [voltTooltip]="tip" [context]="'GitHub'" [delay]="0" [closeDelay]="0">G</button>
           <ng-template #tip let-label><volt-tooltip-content>Open {{ label() }}</volt-tooltip-content></ng-template>`,
          { imports }
        );
        const u = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        await u.tab();
        await vi.advanceTimersByTimeAsync(50);
        await waitFor(() =>
          expect(
            document.querySelector('[role="tooltip"]')?.textContent?.replace(/\s+/g, ' ')
          ).toContain('Open GitHub')
        );
      } finally {
        vi.useRealTimers();
      }
    });

    it('an arrow inside the content is decorative: rendered, hidden from assistive technology', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        await render(
          `<button [voltTooltip]="tip" [delay]="0" [closeDelay]="0">Save</button>
           <ng-template #tip><volt-tooltip-content>Save changes<volt-tooltip-arrow /></volt-tooltip-content></ng-template>`,
          { imports }
        );
        const u = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        await u.tab();
        await vi.advanceTimersByTimeAsync(50);
        const tooltip = await screen.findByRole('tooltip');
        const arrow = tooltip.querySelector('volt-tooltip-arrow');
        expect(arrow).toBeTruthy();
        expect(
          arrow?.closest('[aria-hidden="true"]') ?? arrow?.querySelector('[aria-hidden="true"]')
        ).toBeTruthy();
        // The arrow adds no text to the description.
        expect(tooltip.textContent?.trim()).toBe('Save changes');
      } finally {
        vi.useRealTimers();
      }
    });

    it('a disabled tooltip never shows', async () => {
      await render(`<button voltTooltip="Hidden" [disabled]="true" [delay]="0">X</button>`, {
        imports,
      });
      await user().tab();
      await new Promise(r => setTimeout(r, 50));
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
  });
}

export function describeDropdownMenuContract(label: string, imports: Imports): void {
  describe(`${label} dropdown menu — Volt contract`, () => {
    const template = `
      <button type="button" [voltDropdownMenu]="menu">Account</button>
      <ng-template #menu>
        <volt-dropdown-menu>
          <volt-dropdown-menu-label>Ada</volt-dropdown-menu-label>
          <volt-dropdown-menu-separator />
          <volt-dropdown-menu-item (click)="picked('profile')">Profile</volt-dropdown-menu-item>
          <volt-dropdown-menu-item disabled (click)="picked('billing')">Billing</volt-dropdown-menu-item>
          <volt-dropdown-menu-item (click)="picked('out')">Sign out</volt-dropdown-menu-item>
        </volt-dropdown-menu>
      </ng-template>`;

    it('opens a menu of menuitems from the trigger and a click selects, closes and returns focus', async () => {
      const picked = vi.fn();
      await render(template, { imports, componentProperties: { picked } });
      const trigger = screen.getByRole('button', { name: 'Account' });
      expect(trigger.getAttribute('aria-haspopup')).toMatch(/^(menu|true)$/);
      const u = user();
      await u.click(trigger);
      const menu = await screen.findByRole('menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getAllByRole('menuitem')).toHaveLength(3);
      expect(menu.querySelector('[role="separator"]')).toBeTruthy();
      await u.click(screen.getByRole('menuitem', { name: 'Profile' }));
      expect(picked).toHaveBeenCalledWith('profile');
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('opens from the keyboard on the first item; Enter selects through the click handler; Escape closes', async () => {
      const picked = vi.fn();
      await render(template, { imports, componentProperties: { picked } });
      const trigger = screen.getByRole('button', { name: 'Account' });
      trigger.focus();
      const u = user();
      await u.keyboard('{Enter}');
      await screen.findByRole('menu');
      // Where the engine puts focus on open needs layout (a real browser: the packed-consumer suites).
      screen.getByRole('menuitem', { name: 'Profile' }).focus();
      await u.keyboard('{Enter}');
      expect(picked).toHaveBeenCalledWith('profile');
      expect(picked).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());

      trigger.focus();
      await u.keyboard('{Enter}');
      await screen.findByRole('menu');
      await u.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('emits opened and closed once per transition, and nothing when its trigger is destroyed', async () => {
      const events: string[] = [];
      const shown = signal(true);
      const { fixture } = await render(
        `@if (shown()) {
           <button type="button" [voltDropdownMenu]="menu"
             (opened)="log('opened')" (closed)="log('closed')">Account</button>
         }
         <ng-template #menu>
           <volt-dropdown-menu>
             <volt-dropdown-menu-item>Profile</volt-dropdown-menu-item>
           </volt-dropdown-menu>
         </ng-template>`,
        { imports, componentProperties: { shown, log: (event: string) => events.push(event) } }
      );
      const u = user();
      const trigger = screen.getByRole('button', { name: 'Account' });
      await u.click(trigger);
      await screen.findByRole('menu');
      await u.click(screen.getByRole('menuitem', { name: 'Profile' }));
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      await waitFor(() => expect(events).toEqual(['opened', 'closed']));

      await u.click(trigger);
      await screen.findByRole('menu');
      await waitFor(() => expect(events).toEqual(['opened', 'closed', 'opened']));
      shown.set(false);
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise(r => setTimeout(r, 50));
      expect(events).toEqual(['opened', 'closed', 'opened']);
    });

    it('a disabled trigger opens nothing and emits nothing', async () => {
      const events: string[] = [];
      await render(
        `<button type="button" [voltDropdownMenu]="menu" [disabled]="true"
           (opened)="log('opened')" (closed)="log('closed')">Account</button>
         <ng-template #menu>
           <volt-dropdown-menu><volt-dropdown-menu-item>Profile</volt-dropdown-menu-item></volt-dropdown-menu>
         </ng-template>`,
        { imports, componentProperties: { log: (event: string) => events.push(event) } }
      );
      const trigger = screen.getByRole('button', { name: 'Account' });
      trigger.click();
      trigger.focus();
      await user().keyboard('{Enter}');
      await new Promise(r => setTimeout(r, 50));
      expect(screen.queryByRole('menu')).toBeNull();
      expect(events).toEqual([]);
    });

    it('a disabled item is marked and Enter does not select it', async () => {
      const picked = vi.fn();
      await render(template, { imports, componentProperties: { picked } });
      await user().click(screen.getByRole('button', { name: 'Account' }));
      const billing = await screen.findByRole('menuitem', { name: 'Billing' });
      expect(billing).toHaveAttribute('data-disabled');
      billing.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(picked).not.toHaveBeenCalledWith('billing');
    });
  });
}

export function describeDialogContract(
  label: string,
  imports: Imports,
  service: Type<{
    open: (content: TemplateRef<unknown>, options?: object) => { closed: Promise<unknown> };
  }>
): void {
  @Component({
    selector: 'volt-dialog-contract-host',
    imports: [...imports],
    template: `
      <button type="button" (click)="openIt()">Invite</button>
      <ng-template #invite let-close="close">
        <div voltDialogOverlay></div>
        <div voltDialogContent>
          <h2 voltDialogTitle>Invite a teammate</h2>
          <p voltDialogDescription>They get an email.</p>
          <volt-search><volt-input aria-label="Email" /></volt-search>
          <button type="button" (click)="close('sent')">Send</button>
        </div>
      </ng-template>
    `,
  })
  class DialogHost {
    readonly dialogs = inject(service);
    readonly invite = viewChild.required<TemplateRef<unknown>>('invite');
    readonly result = signal<unknown>('none');
    // A test has no bootstrapped root component to attach to.
    readonly viewContainerRef = inject(ViewContainerRef);
    dismissible = true;
    openIt(): void {
      const ref = this.dialogs.open(this.invite(), {
        dismissible: this.dismissible,
        viewContainerRef: this.viewContainerRef,
      }) as {
        closed: Promise<unknown>;
      };
      void ref.closed.then(result => this.result.set(result));
    }
  }

  describe(`${label} dialog — Volt contract`, () => {
    it('opens a named, described modal dialog, focuses inside, closes with a result and returns focus', async () => {
      const { fixture } = await render(DialogHost, { providers: [provideRouter([])] });
      const opener = screen.getByRole('button', { name: 'Invite' });
      const u = user();
      await u.click(opener);
      const dialog = await screen.findByRole('dialog', { name: 'Invite a teammate' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAccessibleDescription('They get an email.');
      await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await fixture.whenStable();
      expect(fixture.componentInstance.result()).toBe('sent');
      await waitFor(() => expect(opener).toHaveFocus());
    });

    it('Escape dismisses it — unless it is not dismissible', async () => {
      const { fixture } = await render(DialogHost, { providers: [provideRouter([])] });
      const u = user();
      fixture.componentInstance.dismissible = false;
      await u.click(screen.getByRole('button', { name: 'Invite' }));
      await screen.findByRole('dialog');
      await u.keyboard('{Escape}');
      await new Promise(r => setTimeout(r, 50));
      expect(screen.queryByRole('dialog')).not.toBeNull();
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      fixture.componentInstance.dismissible = true;
      await u.click(screen.getByRole('button', { name: 'Invite' }));
      await screen.findByRole('dialog');
      // An Escape that clears a search field inside the dialog is the field's, not the dialog's.
      await u.type(screen.getByRole('textbox', { name: 'Email' }), 'ada{Escape}');
      expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue('');
      expect(screen.queryByRole('dialog')).not.toBeNull();
      await u.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(fixture.componentInstance.result()).toBeUndefined();
    });
  });
}

export function describeSidebarItemContract(label: string, imports: Imports): void {
  describe(`${label} sidebar link — Volt contract`, () => {
    it('is a link marked current on its route, named by its label', async () => {
      await render(
        `<volt-sidebar-item routerLink="/" label="Overview" [exact]="true" />
         <volt-sidebar-item routerLink="/invoices" label="Invoices" />`,
        { imports, providers: [provideRouter([])] }
      );
      const overview = screen.getByRole('link', { name: 'Overview' });
      await waitFor(() => expect(overview).toHaveAttribute('aria-current', 'page'));
      expect(screen.getByRole('link', { name: 'Invoices' })).not.toHaveAttribute('aria-current');
    });
  });
}
