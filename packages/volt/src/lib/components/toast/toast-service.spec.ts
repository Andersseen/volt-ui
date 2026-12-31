import { ApplicationRef, Component, inject, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideToastConfig } from 'ng-primitives/toast';
import { provideVoltToast, VoltToastService } from './toast-service';

@Component({
  template: `
    <button (click)="toast.success('Changes saved', { description: 'Workspace updated.' })">
      Save
    </button>
    <button (click)="toast.error('Could not save')">Fail</button>
    <button (click)="toast.show({ title: 'Quiet', dismissible: false })">Show quiet</button>
  `,
})
class ToastHost {
  protected readonly toast = inject(VoltToastService);
}

async function renderHost() {
  const result = await render(ToastHost, { providers: [provideVoltToast({ duration: 60_000 })] });
  // NgpToastManager renders into the root component's view container.
  TestBed.inject(ApplicationRef).components.push(result.fixture.componentRef);
  return result;
}

describe('VoltToastService', () => {
  afterEach(async () => {
    await TestBed.inject(VoltToastService).dismissAll();
    document.querySelectorAll('[data-ngp-toast-container]').forEach(el => el.remove());
  });

  it('shows a success toast with title and description from an event handler', async () => {
    await renderHost();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Save' }));

    // ng-primitives >= 0.12x gives the toast container its own `role="status"` live region; the
    // toast adds no second one (it would announce twice), only an error escalates to "alert".
    const region = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('[data-ngp-toast-container]');
      expect(found).not.toBeNull();
      return found as HTMLElement;
    });
    expect(region).toHaveAttribute('role', 'status');
    expect(within(region).queryByRole('status')).toBeNull();
    const toast = region.querySelector('volt-toast') as HTMLElement;
    expect(toast).not.toHaveAttribute('role');
    expect(toast).toHaveTextContent('Changes saved');
    expect(toast).toHaveTextContent('Workspace updated.');
    expect(toast).toHaveClass('bg-background', 'from-success/10');
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('announces errors assertively', async () => {
    await renderHost();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fail' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
  });

  it('stacks multiple toasts and dismisses them all', async () => {
    await renderHost();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Fail' }));

    await waitFor(() => expect(document.querySelectorAll('volt-toast')).toHaveLength(2));
    await TestBed.inject(VoltToastService).dismissAll();
    await waitFor(() => expect(document.querySelectorAll('volt-toast')).toHaveLength(0));
  });

  it('dismisses a single toast through its ref and omits the close button when not dismissible', async () => {
    await renderHost();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Show quiet' }));

    await screen.findByText('Quiet');
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();

    const ref = TestBed.inject(VoltToastService).info('Ref toast');
    await screen.findByText('Ref toast');
    await ref.dismiss();
    await waitFor(() => expect(screen.queryByText('Ref toast')).toBeNull());
  });

  // Plan 21 (production heap): ng-primitives starts each toast's auto-dismiss timer and never stops
  // it when the toast leaves, so a dismissed toast's view stayed reachable from a pending timeout
  // until its whole duration had elapsed (+11.7 MB over 300 show-three/dismiss-all cycles with a
  // 60 s duration, production build). Every way out must clear the timer it started.
  it('clears the auto-dismiss timer of every toast that leaves', async () => {
    await renderHost();
    const started = new Set<unknown>();
    const cleared = new Set<unknown>();
    const realSet = globalThis.setTimeout;
    const realClear = globalThis.clearTimeout;
    const setSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((
      handler: () => void,
      ms?: number,
      ...rest: unknown[]
    ) => {
      const id = realSet(handler, ms, ...rest);
      if (ms === 60_000) started.add(id);
      return id;
    }) as typeof setTimeout);
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout').mockImplementation(((id?: number) => {
      cleared.add(id);
      return realClear(id);
    }) as typeof clearTimeout);
    try {
      const service = TestBed.inject(VoltToastService);
      const one = service.info('Through its ref');
      service.info('Dismissed with the rest');
      service.info('Closed by its button');
      await waitFor(() => expect(document.querySelectorAll('volt-toast')).toHaveLength(3));
      expect(started.size).toBe(3);

      await one.dismiss();
      const close = within(
        [...document.querySelectorAll<HTMLElement>('volt-toast')].find(el =>
          el.textContent?.includes('Closed by its button')
        )!
      ).getByRole('button', { name: 'Close' });
      await userEvent.setup().click(close);
      await waitFor(() => expect(document.querySelectorAll('volt-toast')).toHaveLength(1));
      await service.dismissAll();
      await waitFor(() => expect(document.querySelectorAll('volt-toast')).toHaveLength(0));

      expect([...started].filter(id => !cleared.has(id))).toEqual([]);
    } finally {
      setSpy.mockRestore();
      clearSpy.mockRestore();
    }
  });

  // Plan 28: keyboard focus holds the timer by setting `persistent`, and releasing it used to set
  // `persistent: false` unconditionally, which turned a toast that was persistent from the start
  // into an auto-dismissing one after a single focus cycle.
  describe('keyboard-focus hold', () => {
    const paused = (el: Element) => el.getAttribute('data-paused') !== null;

    async function renderWith(config: Record<string, unknown>) {
      const result = await render(ToastHost, {
        providers: [provideToastConfig({ duration: 60_000, ...config })],
      });
      TestBed.inject(ApplicationRef).components.push(result.fixture.componentRef);
      return result;
    }

    async function show(): Promise<HTMLElement> {
      TestBed.inject(VoltToastService).info('Held', { description: 'Reach the close button.' });
      await waitFor(() => expect(document.querySelector('volt-toast')).not.toBeNull());
      return document.querySelector<HTMLElement>('volt-toast')!;
    }

    it('keeps an originally persistent toast paused after focus enters and leaves it', async () => {
      await renderWith({ persistent: true });
      const toast = await show();
      expect(paused(toast)).toBe(true);

      within(toast).getByRole('button', { name: 'Close' }).focus();
      expect(paused(toast)).toBe(true);
      (document.activeElement as HTMLElement).blur();
      await waitFor(() => expect(document.activeElement).toBe(document.body));

      expect(paused(toast)).toBe(true);
    });

    it('holds while focused and resumes when focus leaves a non-persistent toast', async () => {
      await renderWith({});
      const toast = await show();
      expect(paused(toast)).toBe(false);

      within(toast).getByRole('button', { name: 'Close' }).focus();
      await waitFor(() => expect(paused(toast)).toBe(true));
      (document.activeElement as HTMLElement).blur();
      await waitFor(() => expect(paused(toast)).toBe(false));
    });

    it('stays held while the pointer is over the toast after focus leaves', async () => {
      await renderWith({});
      const toast = await show();
      const user = userEvent.setup();

      await user.hover(toast);
      await waitFor(() => expect(paused(toast)).toBe(true));
      within(toast).getByRole('button', { name: 'Close' }).focus();
      (document.activeElement as HTMLElement).blur();

      expect(paused(toast)).toBe(true);
    });
  });

  it('is a no-op on the server', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const service = TestBed.inject(VoltToastService);

    const ref = service.success('Never rendered');
    expect(document.querySelector('volt-toast')).toBeNull();
    return expect(ref.dismiss()).resolves.toBeUndefined();
  });
});
