import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Imports } from './overlays-contract';

/*
 * Activation scheduling of `[voltPopover]` and `[voltDropdownMenu]` — `showDelay`, `hideDelay`,
 * `triggers` — written once and run against both headless backends (Plan 28). Fake timers, so a
 * delay is asserted on both sides of its boundary. Hover is asserted through the DOM only: real
 * pointer geometry and focus movement belong to `e2e/contracts`.
 */

/**
 * Where the two engines deliberately differ. Each flag is asserted as written, so an engine that
 * changes behaviour fails here and `docs/headless-backends.md` has to change with it.
 */
export interface SchedulingBehaviour {
  /** Escape drops an open that is still waiting on `showDelay`. */
  escapeCancelsPendingOpen: boolean;
  /** An outside press (popover) or a selection (menu) closes without waiting for `hideDelay`. */
  dismissalIsImmediate: boolean;
  /** A menu opened by hover leaves focus where it was. */
  hoverKeepsFocus: boolean;
  /** Enter opens the menu even when `triggers` is `['hover']`. */
  keyboardAlwaysOpens: boolean;
}

export const NGP_SCHEDULING: SchedulingBehaviour = {
  escapeCancelsPendingOpen: false,
  dismissalIsImmediate: false,
  hoverKeepsFocus: false,
  keyboardAlwaysOpens: false,
};

export const QUARTZ_SCHEDULING: SchedulingBehaviour = {
  escapeCancelsPendingOpen: true,
  dismissalIsImmediate: true,
  hoverKeepsFocus: true,
  keyboardAlwaysOpens: true,
};

const popoverTemplate = `
  @if (shown) {
    <button type="button" [voltPopover]="content" [showDelay]="showDelay" [hideDelay]="hideDelay"
      [disabled]="disabled" (openChange)="changed($event)">Info</button>
  }
  <ng-template #content><volt-popover-content>Details</volt-popover-content></ng-template>
  <button type="button">Elsewhere</button>`;

const menuTemplate = `
  @if (shown) {
    <button type="button" [voltDropdownMenu]="menu" [triggers]="triggers" [showDelay]="showDelay"
      [hideDelay]="hideDelay" [disabled]="disabled" (opened)="changed(true)"
      (closed)="changed(false)">Actions</button>
  }
  <ng-template #menu>
    <volt-dropdown-menu><volt-dropdown-menu-item>Edit</volt-dropdown-menu-item><volt-dropdown-menu-item>Delete</volt-dropdown-menu-item></volt-dropdown-menu>
  </ng-template>
  <button type="button">Elsewhere</button>`;

async function mount(template: string, imports: Imports, props: Record<string, unknown>) {
  const changed = vi.fn();
  const view = await render(template, {
    imports: [...imports],
    componentProperties: {
      shown: true,
      disabled: false,
      showDelay: 0,
      hideDelay: 0,
      triggers: ['click', 'enter', 'arrowkey'],
      changed,
      ...props,
    },
  });
  TestBed.inject(ApplicationRef).components.push(view.fixture.componentRef);
  return { view, changed, events: () => changed.mock.calls.map(([value]) => value as boolean) };
}

/** Time passes, Angular renders, and the frame that follows a render (overlay focus) runs. */
const wait = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms);
  for (let frame = 0; frame < 2; frame++) {
    TestBed.inject(ApplicationRef).tick();
    await vi.advanceTimersByTimeAsync(8);
  }
};
const setup = () => userEvent.setup({ advanceTimers: ms => vi.advanceTimersByTime(ms) });

function useClock(): void {
  beforeEach(() => vi.useFakeTimers());
  afterEach(async () => {
    await vi.runOnlyPendingTimersAsync();
    vi.useRealTimers();
  });
}

export function describePopoverSchedulingContract(
  label: string,
  imports: Imports,
  behaviour: SchedulingBehaviour
): void {
  describe(`${label} popover — activation scheduling`, () => {
    useClock();
    const trigger = () => screen.getByRole('button', { name: 'Info' });
    const isOpen = () => screen.queryByText('Details') !== null;

    it('opens and closes immediately with the default delays, one openChange each', async () => {
      const user = setup();
      const { events } = await mount(popoverTemplate, imports, {});
      await user.click(trigger());
      await wait(0);
      expect(isOpen()).toBe(true);
      await user.click(trigger());
      await wait(20);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([true, false]);
    });

    it('waits showDelay to open and hideDelay to close', async () => {
      const user = setup();
      const { events } = await mount(popoverTemplate, imports, { showDelay: 300, hideDelay: 500 });
      await user.click(trigger());
      await wait(250);
      expect(isOpen()).toBe(false);
      await wait(100);
      expect(isOpen()).toBe(true);

      await user.click(trigger());
      await wait(450);
      expect(isOpen()).toBe(true);
      await wait(100);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([true, false]);
    });

    it(`Escape ${behaviour.escapeCancelsPendingOpen ? 'cancels' : 'does not cancel'} an open that is still waiting`, async () => {
      const user = setup();
      const { events } = await mount(popoverTemplate, imports, { showDelay: 300 });
      await user.click(trigger());
      await wait(100);
      await user.keyboard('{Escape}');
      await wait(500);
      expect(isOpen()).toBe(!behaviour.escapeCancelsPendingOpen);
      expect(events()).toEqual(behaviour.escapeCancelsPendingOpen ? [] : [true]);
    });

    it('Escape never waits for hideDelay; an outside press follows the backend', async () => {
      const user = setup();
      const { events } = await mount(popoverTemplate, imports, { hideDelay: 5000 });
      await user.click(trigger());
      await wait(20);
      await user.keyboard('{Escape}');
      await wait(20);
      expect(isOpen()).toBe(false);
      await user.click(trigger());
      await wait(20);
      await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
      await wait(20);
      expect(isOpen()).toBe(!behaviour.dismissalIsImmediate);
      await wait(5000);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([true, false, true, false]);
    });

    it('rapid toggling while the open is pending settles without a stray open', async () => {
      const user = setup();
      const { events } = await mount(popoverTemplate, imports, { showDelay: 300 });
      await user.click(trigger());
      await user.click(trigger());
      await wait(1000);
      expect(events()).toEqual(isOpen() ? [true] : []);
    });

    it('a disabled trigger never opens, delayed or not', async () => {
      const user = setup();
      const { events } = await mount(popoverTemplate, imports, { showDelay: 100, disabled: true });
      await user.click(trigger());
      await wait(500);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([]);
    });

    it('destroying the trigger while the open is pending opens nothing', async () => {
      const user = setup();
      const { view, events } = await mount(popoverTemplate, imports, { showDelay: 300 });
      await user.click(trigger());
      await wait(100);
      await view.rerender({ componentProperties: { shown: false }, partialUpdate: true });
      await wait(1000);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([]);
    });
  });
}

export function describeMenuSchedulingContract(
  label: string,
  imports: Imports,
  behaviour: SchedulingBehaviour
): void {
  describe(`${label} dropdown menu — activation scheduling and triggers`, () => {
    useClock();
    const trigger = () => screen.getByRole('button', { name: 'Actions' });
    const isOpen = () => screen.queryByRole('menu') !== null;
    const item = (name: string) => screen.getByRole('menuitem', { name });

    it('opens on click with the default triggers, one event per transition', async () => {
      const user = setup();
      const { events } = await mount(menuTemplate, imports, {});
      await user.click(trigger());
      await wait(50);
      expect(isOpen()).toBe(true);
      expect(trigger()).toHaveAttribute('aria-expanded', 'true');
      await user.keyboard('{Escape}');
      await wait(50);
      expect(isOpen()).toBe(false);
      expect(trigger()).toHaveFocus();
      expect(events()).toEqual([true, false]);
    });

    it.each([
      ['{Enter}', 'Edit'],
      [' ', 'Edit'],
      ['{ArrowDown}', 'Edit'],
      ['{ArrowUp}', 'Delete'],
    ])('%s opens it and focuses %s', async (key, expected) => {
      const user = setup();
      await mount(menuTemplate, imports, {});
      trigger().focus();
      await user.keyboard(key);
      await wait(50);
      expect(item(expected)).toHaveFocus();
    });

    it('waits showDelay to open on click', async () => {
      const user = setup();
      const { events } = await mount(menuTemplate, imports, { showDelay: 300 });
      await user.click(trigger());
      await wait(250);
      expect(isOpen()).toBe(false);
      await wait(100);
      expect(isOpen()).toBe(true);
      expect(events()).toEqual([true]);
    });

    it(`a selection ${behaviour.dismissalIsImmediate ? 'closes at once' : 'waits for hideDelay'}`, async () => {
      const user = setup();
      const { events } = await mount(menuTemplate, imports, { hideDelay: 5000 });
      await user.click(trigger());
      await wait(50);
      await user.click(item('Edit'));
      await wait(50);
      expect(isOpen()).toBe(!behaviour.dismissalIsImmediate);
      await wait(5000);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([true, false]);
    });

    it('destroying the trigger while the open is pending opens nothing', async () => {
      const user = setup();
      const { view, events } = await mount(menuTemplate, imports, { showDelay: 300 });
      await user.click(trigger());
      await wait(100);
      await view.rerender({ componentProperties: { shown: false }, partialUpdate: true });
      await wait(1000);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([]);
    });

    it('hover opens after showDelay and closes after the pointer leaves', async () => {
      const user = setup();
      const { events } = await mount(menuTemplate, imports, {
        triggers: ['hover'],
        showDelay: 200,
        hideDelay: 300,
      });
      await user.hover(trigger());
      await wait(150);
      expect(isOpen()).toBe(false);
      await wait(100);
      expect(isOpen()).toBe(true);
      expect(document.activeElement === document.body).toBe(behaviour.hoverKeepsFocus);
      await user.unhover(trigger());
      await wait(200);
      expect(isOpen()).toBe(true);
      await wait(200);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([true, false]);
    });

    it('leaving before showDelay cancels a hover open', async () => {
      const user = setup();
      const { events } = await mount(menuTemplate, imports, {
        triggers: ['hover'],
        showDelay: 300,
      });
      await user.hover(trigger());
      await wait(100);
      await user.unhover(trigger());
      await wait(1000);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([]);
    });

    it('focus opens it when asked to, and Escape does not reopen it', async () => {
      const user = setup();
      const { events } = await mount(menuTemplate, imports, { triggers: ['focus'] });
      await user.tab();
      await wait(50);
      expect(isOpen()).toBe(true);
      await user.keyboard('{Escape}');
      await wait(500);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([true, false]);
    });

    it('Escape on a hover-opened menu does not reopen it under the resting pointer', async () => {
      const user = setup();
      const { events } = await mount(menuTemplate, imports, { triggers: ['hover'] });
      await user.hover(trigger());
      await wait(50);
      expect(isOpen()).toBe(true);
      await user.keyboard('{Escape}');
      await wait(500);
      expect(isOpen()).toBe(false);
      expect(events()).toEqual([true, false]);
    });

    it(`${behaviour.keyboardAlwaysOpens ? 'keeps' : 'has no'} keyboard activation with only the hover trigger`, async () => {
      const user = setup();
      await mount(menuTemplate, imports, { triggers: ['hover'] });
      trigger().focus();
      await user.keyboard('{Enter}');
      await wait(50);
      expect(isOpen()).toBe(behaviour.keyboardAlwaysOpens);
    });
  });
}
