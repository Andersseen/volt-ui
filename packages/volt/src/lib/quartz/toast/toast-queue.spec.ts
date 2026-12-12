import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ToastService } from '@quartz-headless/primitives';
import { waitFor } from '@testing-library/angular';
import { afterEach, describe, expect, it } from 'vitest';
import { VoltToastService } from './toast-service';

/*
 * The queue past `maxToasts` on the Quartz entry, to the ng-primitives contract: the newest
 * `maxToasts` of a placement show, the older ones wait hidden (`data-visible="false"`) with their
 * timers running, and show again when newer ones leave. Quartz itself would evict them; Volt gives
 * it no limit and hides them. Observed through the DOM, plus Quartz's own list for the timers.
 */
interface Inspectable {
  container: {
    instance: {
      resources(): {
        rendered: number;
        injectors: number;
        exits: number;
        swipes: number;
        paused: number;
      };
    };
  } | null;
  messages: Map<string, unknown>;
  contents: Map<string, unknown>;
}

const settle = async () => {
  await TestBed.inject(ApplicationRef).whenStable();
  await new Promise(r => setTimeout(r, 0));
  await TestBed.inject(ApplicationRef).whenStable();
};

/** Titles of the notifications a visitor can see, oldest first, and of the hidden ones. */
function onScreen(): { visible: string[]; hidden: string[] } {
  const visible: string[] = [];
  const hidden: string[] = [];
  for (const wrapper of document.querySelectorAll<HTMLElement>('[data-volt-toast]')) {
    const title = wrapper.querySelector('volt-toast-title')?.textContent?.trim() ?? '';
    if (wrapper.getAttribute('data-visible') === 'false') {
      expect(wrapper.style.display).toBe('none');
      hidden.push(title);
    } else {
      visible.push(title);
    }
  }
  return { visible, hidden };
}

describe('Quartz toast queue past maxToasts', () => {
  afterEach(async () => {
    await TestBed.inject(VoltToastService).dismissAll();
    await settle();
  });

  it('keeps the older notifications hidden instead of evicting them', async () => {
    const service = TestBed.inject(VoltToastService);
    const refs = [1, 2, 3, 4, 5].map(n => service.show({ title: `Toast ${n}`, duration: 60_000 }));
    await settle();

    expect(TestBed.inject(ToastService).queue()).toHaveLength(5);
    expect(onScreen()).toEqual({
      visible: ['Toast 3', 'Toast 4', 'Toast 5'],
      hidden: ['Toast 1', 'Toast 2'],
    });

    // A visible one leaves: the newest hidden one is promoted, in order.
    await refs[4].dismiss();
    await settle();
    expect(onScreen()).toEqual({
      visible: ['Toast 2', 'Toast 3', 'Toast 4'],
      hidden: ['Toast 1'],
    });
  });

  it("leaves the queue to Quartz, and only for the placements Volt's service uses", async () => {
    const service = TestBed.inject(VoltToastService);
    const quartz = TestBed.inject(ToastService);
    for (const n of [1, 2, 3, 4]) service.show({ title: `Toast ${n}`, duration: 60_000 });
    // The application's own Quartz toasts at another position keep Quartz's default behaviour.
    for (const n of [1, 2, 3, 4, 5, 6, 7]) {
      quartz.show({ message: `Own ${n}`, position: 'bottom-left', maxVisible: 2 });
    }
    await settle();

    const states = (position: string) =>
      quartz
        .queue()
        .filter(entry => entry.toast.position === position)
        .map(entry => entry.state);
    expect(states('top-right')).toEqual(['hidden', 'visible', 'visible', 'visible']);
    expect(states('bottom-left')).toEqual(['visible', 'visible']);
    quartz.dismissAll();
  });

  it('dismisses a hidden notification, which is never shown later', async () => {
    const service = TestBed.inject(VoltToastService);
    const inspect = service as unknown as Inspectable;
    const refs = [1, 2, 3, 4].map(n => service.show({ title: `Toast ${n}`, duration: 60_000 }));
    await settle();
    expect(onScreen().hidden).toEqual(['Toast 1']);

    await refs[0].dismiss();
    await refs[0].dismiss();
    await settle();
    expect(onScreen()).toEqual({ visible: ['Toast 2', 'Toast 3', 'Toast 4'], hidden: [] });

    await refs[3].dismiss();
    await refs[2].dismiss();
    await settle();
    expect(onScreen()).toEqual({ visible: ['Toast 2'], hidden: [] });
    expect(inspect.messages.size).toBe(1);
  });

  it('lets a hidden notification expire on its own duration', async () => {
    const service = TestBed.inject(VoltToastService);
    service.show({ title: 'Brief', duration: 150 });
    for (const n of [2, 3, 4]) service.show({ title: `Toast ${n}`, duration: 60_000 });
    await settle();
    expect(onScreen().hidden).toEqual(['Brief']);

    await waitFor(() => expect(onScreen().hidden).toEqual([]), { timeout: 2000 });
    expect(onScreen().visible).toEqual(['Toast 2', 'Toast 3', 'Toast 4']);
  });

  it('applies the limit per placement', async () => {
    const service = TestBed.inject(VoltToastService);
    for (const n of [1, 2, 3, 4]) service.show({ title: `Top ${n}`, duration: 60_000 });
    service.show({ title: 'Bottom', placement: 'bottom-start', duration: 60_000 });
    await settle();
    expect(onScreen().hidden).toEqual(['Top 1']);
    expect(onScreen().visible).toContain('Bottom');
  });

  it('pauses every notification of a placement under the pointer, hidden ones included', async () => {
    const service = TestBed.inject(VoltToastService);
    const quartz = TestBed.inject(ToastService);
    for (const n of [1, 2, 3, 4]) service.show({ title: `Toast ${n}`, duration: 60_000 });
    service.show({ title: 'Elsewhere', placement: 'bottom-start', duration: 60_000 });
    await settle();
    const paused = () => quartz.queue().filter(entry => entry.toast.isPaused).length;

    const visible = document.querySelector<HTMLElement>('[data-volt-toast][data-visible="true"]')!;
    visible.dispatchEvent(new MouseEvent('mouseenter'));
    expect(paused()).toBe(4);

    // A notification added while the pointer is there waits too.
    service.show({ title: 'Toast 5', duration: 60_000 });
    await settle();
    expect(paused()).toBe(5);

    visible.dispatchEvent(new MouseEvent('mouseleave'));
    expect(paused()).toBe(0);
  });

  it('keeps a focused notification paused when the pointer leaves', async () => {
    const service = TestBed.inject(VoltToastService);
    const quartz = TestBed.inject(ToastService);
    service.show({ title: 'Focused', duration: 60_000 });
    await settle();
    const wrapper = document.querySelector<HTMLElement>('[data-volt-toast]')!;
    wrapper.dispatchEvent(new MouseEvent('mouseenter'));
    wrapper.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    wrapper.dispatchEvent(new MouseEvent('mouseleave'));
    expect(quartz.toasts()[0].isPaused).toBe(true);
    wrapper.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(quartz.toasts()[0].isPaused).toBe(false);
  });

  it('releases everything after repeated queue, promotion and dismissal cycles', async () => {
    const service = TestBed.inject(VoltToastService);
    const inspect = service as unknown as Inspectable;
    for (let round = 0; round < 10; round++) {
      const refs = [0, 1, 2, 3, 4, 5].map(n =>
        service.show({ title: `R${round} ${n}`, duration: 60_000, placement: 'top-center' })
      );
      await settle();
      // One hidden, one visible, then the rest at once.
      await refs[0].dismiss();
      await refs[5].dismiss();
      await settle();
      expect(onScreen().hidden).toHaveLength(1);
      await service.dismissAll();
      await settle();
      expect(onScreen()).toEqual({ visible: [], hidden: [] });
    }
    await waitFor(() => {
      expect(inspect.container?.instance.resources()).toEqual({
        rendered: 0,
        injectors: 0,
        exits: 0,
        swipes: 0,
        paused: 0,
      });
    });
    expect(inspect.messages.size).toBe(0);
    expect(inspect.contents.size).toBe(0);
    expect(TestBed.inject(ToastService).toasts()).toHaveLength(0);
  });

  it('removes its layer and queued notifications when the application is destroyed', async () => {
    const service = TestBed.inject(VoltToastService);
    const inspect = service as unknown as Inspectable;
    for (const n of [1, 2, 3, 4, 5]) service.show({ title: `Toast ${n}`, duration: 60_000 });
    await settle();
    expect(document.querySelectorAll('[data-volt-toast]')).toHaveLength(5);

    TestBed.resetTestingModule();
    expect(document.querySelector('volt-toast-container')).toBeNull();
    expect(inspect.messages.size).toBe(0);
    expect(inspect.contents.size).toBe(0);
  });
});
