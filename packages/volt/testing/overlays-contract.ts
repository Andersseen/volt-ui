import { ApplicationRef, Component, inject, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

/*
 * The observable Volt contract of the overlay families Plan 12 added to the Quartz entry — Drawer,
 * Popover, Toast — written once and run against both headless backends
 * (`lib/quartz/ngp-and-quartz-overlays.spec.ts`). Roles, names, keyboard, focus and emitted values;
 * never which primitive produced them.
 */

export type Imports = readonly Type<unknown>[];

// ── Drawer ───────────────────────────────────────────────────────────────────────────────────────

export function describeDrawerContract(label: string, imports: Imports): void {
  describe(`${label} drawer — Volt contract`, () => {
    const tpl = `
      <button type="button" [voltDrawer]="drawer">Open drawer</button>
      <ng-template #drawer>
        <div voltDrawerOverlay></div>
        <div voltDrawerContent side="right">
          <h2 voltDrawerTitle>Filters</h2>
          <p voltDrawerDescription>Narrow the list.</p>
          <input aria-label="Name" />
          <volt-drawer-close />
        </div>
      </ng-template>`;

    /** A test has no bootstrapped root component; both engines render into the first one. */
    const mount = async (template: string) => {
      const result = await render(template, { imports });
      TestBed.inject(ApplicationRef).components.push(result.fixture.componentRef);
      return result;
    };

    it('opens a named, described modal dialog and focuses inside it', async () => {
      const user = userEvent.setup();
      await mount(tpl);
      await user.click(screen.getByRole('button', { name: 'Open drawer' }));
      const dialog = await screen.findByRole('dialog', { name: 'Filters' });
      expect(dialog).toHaveAccessibleDescription('Narrow the list.');
      await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    });

    it('closes with the close button and returns focus to the trigger', async () => {
      const user = userEvent.setup();
      await mount(tpl);
      const trigger = screen.getByRole('button', { name: 'Open drawer' });
      await user.click(trigger);
      await screen.findByRole('dialog');
      await user.click(screen.getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('closes on Escape', async () => {
      const user = userEvent.setup();
      await mount(tpl);
      await user.click(screen.getByRole('button', { name: 'Open drawer' }));
      await screen.findByRole('dialog');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    // Plan 21: the panel scrolls when its form is taller than the screen. A control that the
    // keyboard reaches while only partly visible is not scrolled by the browser (Quartz's focus trap
    // left a textarea clipped on CI's Linux fonts), so the content brings it into view itself.
    it('brings a control that receives focus into the visible part of the panel', async () => {
      const scrollIntoView = vi.fn();
      const original = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = scrollIntoView;
      try {
        const user = userEvent.setup();
        await mount(tpl);
        await user.click(screen.getByRole('button', { name: 'Open drawer' }));
        const dialog = await screen.findByRole('dialog');
        scrollIntoView.mockClear();
        within(dialog)
          .getByRole('textbox', { name: 'Name' })
          .dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      } finally {
        Element.prototype.scrollIntoView = original;
      }
    });

    it('the close control is named and takes a translated label', async () => {
      const user = userEvent.setup();
      await mount(tpl.replace('<volt-drawer-close />', '<volt-drawer-close label="Cerrar" />'));
      await user.click(screen.getByRole('button', { name: 'Open drawer' }));
      await screen.findByRole('dialog');
      expect(screen.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument();
    });
  });
}

// ── Popover ──────────────────────────────────────────────────────────────────────────────────────

export function describePopoverContract(label: string, imports: Imports): void {
  describe(`${label} popover — Volt contract`, () => {
    @Component({
      selector: 'volt-popover-contract-host',
      imports: [...imports],
      template: `
        <button
          type="button"
          [voltPopover]="tip"
          [disabled]="disabled"
          (openChange)="opens.push($event)"
        >
          Open popover
        </button>
        <button type="button">Elsewhere</button>
        <ng-template #tip>
          <volt-popover-content>Popover body</volt-popover-content>
        </ng-template>
      `,
    })
    class PopoverHost {
      opens: boolean[] = [];
      disabled = false;
    }

    it('opens on click, exposes aria-expanded and renders its content', async () => {
      const user = userEvent.setup();
      await render(PopoverHost);
      const trigger = screen.getByRole('button', { name: 'Open popover' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await user.click(trigger);
      expect(await screen.findByText('Popover body')).toBeInTheDocument();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes on Escape and on an outside click, reporting openChange', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(PopoverHost);
      const trigger = screen.getByRole('button', { name: 'Open popover' });
      await user.click(trigger);
      await screen.findByText('Popover body');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByText('Popover body')).toBeNull());
      await user.click(trigger);
      await screen.findByText('Popover body');
      await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
      await waitFor(() => expect(screen.queryByText('Popover body')).toBeNull());
      expect(fixture.componentInstance.opens).toEqual([true, false, true, false]);
    });

    it('a disabled trigger never opens', async () => {
      const user = userEvent.setup();
      await render(PopoverHost, { componentProperties: { disabled: true } });
      await user.click(screen.getByRole('button', { name: 'Open popover' }));
      await new Promise(r => setTimeout(r, 50));
      expect(screen.queryByText('Popover body')).toBeNull();
    });
  });
}

// ── Toast ────────────────────────────────────────────────────────────────────────────────────────

export function describeToastContract(
  label: string,
  imports: Imports,
  service: Type<{
    success: (title: string, options?: object) => unknown;
    error: (title: string, options?: object) => unknown;
    show: (options: object) => unknown;
    dismissAll: () => Promise<unknown>;
  }>,
  provide: (config: object) => unknown[]
): void {
  @Component({
    selector: 'volt-toast-contract-host',
    imports: [...imports],
    template: `
      <button (click)="toast.success('Changes saved', { description: 'Workspace updated.' })">
        Save
      </button>
      <button (click)="toast.error('Could not save')">Fail</button>
      <button (click)="toast.show({ title: 'Quiet', dismissible: false })">Show quiet</button>
      <button (click)="toast.show({ title: 'Brief', duration: 80 })">Show brief</button>
    `,
  })
  class ToastHost {
    readonly toast = inject(service);
  }

  async function renderHost(config: object = { duration: 60_000 }) {
    const result = await render(ToastHost, { providers: provide(config) as never[] });
    // A test has no bootstrapped root component to render into.
    TestBed.inject(ApplicationRef).components.push(result.fixture.componentRef);
    return result;
  }

  describe(`${label} toast — Volt contract`, () => {
    afterEach(async () => {
      await TestBed.inject(service).dismissAll();
    });

    it('shows a titled, described toast with a close control', async () => {
      await renderHost();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Save' }));
      const title = await screen.findByText('Changes saved');
      const toast = title.closest('volt-toast') as HTMLElement;
      expect(toast).toHaveTextContent('Workspace updated.');
      expect(toast).toHaveClass('bg-background', 'from-success/10');
      expect(within(toast).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    });

    it('has a polite live region for each of the six placements before the first toast', async () => {
      await renderHost();
      await waitFor(() =>
        expect(
          document.querySelectorAll('[role="status"][aria-live="polite"]').length
        ).toBeGreaterThanOrEqual(6)
      );
      expect(screen.queryByRole('alert')).toBeNull();
      expect(document.querySelector('volt-toast')).toBeNull();
    });

    it('announces errors assertively', async () => {
      await renderHost();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Fail' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
    });

    it('the close control dismisses the toast', async () => {
      const user = userEvent.setup();
      await renderHost();
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await screen.findByText('Changes saved');
      await user.click(screen.getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByText('Changes saved')).toBeNull());
    });

    it('a non-dismissible toast has no close control', async () => {
      await renderHost();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Show quiet' }));
      await screen.findByText('Quiet');
      expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    });

    it('stacked notifications each keep their own close control and leave independently', async () => {
      const user = userEvent.setup();
      await renderHost();
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await screen.findByText('Changes saved');
      await user.click(screen.getByRole('button', { name: 'Fail' }));
      await screen.findByText('Could not save');
      expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2);
      // The failure is assertive; the success stays in the polite live region.
      expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
      expect(screen.getByRole('alert')).not.toHaveTextContent('Changes saved');
      const failure = screen.getByText('Could not save').closest('volt-toast') as HTMLElement;
      await user.click(within(failure).getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByText('Could not save')).toBeNull());
      expect(screen.getByText('Changes saved')).toBeInTheDocument();
    });

    it('a notification that holds keyboard focus does not expire under the reader', async () => {
      const user = userEvent.setup();
      await renderHost();
      await user.click(screen.getByRole('button', { name: 'Show brief' }));
      const toast = (await screen.findByText('Brief')).closest('volt-toast') as HTMLElement;
      within(toast).getByRole('button', { name: 'Close' }).focus();
      await new Promise(resolve => setTimeout(resolve, 400));
      expect(screen.queryByText('Brief')).not.toBeNull();
      // Leaving it lets the timer run again.
      await user.click(document.body);
      (document.activeElement as HTMLElement | null)?.blur();
      await waitFor(() => expect(screen.queryByText('Brief')).toBeNull(), { timeout: 3000 });
    });

    it('expires after its duration', async () => {
      await renderHost();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Show brief' }));
      await screen.findByText('Brief');
      await waitFor(() => expect(screen.queryByText('Brief')).toBeNull(), { timeout: 3000 });
    });
  });
}
