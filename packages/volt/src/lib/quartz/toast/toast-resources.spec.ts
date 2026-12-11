import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { waitFor } from '@testing-library/angular';
import { afterEach, describe, expect, it } from 'vitest';
import { VoltToastService } from './toast-service';

/*
 * What the Quartz toast layer holds per notification (its rendered entry, injector, exit, swipe, and
 * the service's message and content) is released once the notification has left, however it left.
 * Not observable through the DOM alone, so this reads the layer's internal `resources()` count.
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

describe('Quartz toast resources', () => {
  afterEach(async () => {
    await TestBed.inject(VoltToastService).dismissAll();
  });

  it('releases every notification after dismiss, dismissAll, expiry and a wait past maxToasts', async () => {
    const service = TestBed.inject(VoltToastService);
    const inspect = service as unknown as Inspectable;
    TestBed.inject(ApplicationRef).tick();

    const app = TestBed.inject(ApplicationRef);
    const settle = async () => {
      await app.whenStable();
      await new Promise(r => setTimeout(r, 0));
    };
    for (let i = 0; i < 20; i++) {
      const ref = service.show({ title: `Toast ${i}`, duration: 60_000 });
      await settle();
      await ref.dismiss();
      await settle();
    }
    for (let i = 0; i < 5; i++) service.show({ title: `Queued ${i}`, duration: 60_000 });
    service.show({ title: 'Brief', duration: 30 });
    await new Promise(r => setTimeout(r, 100));
    await settle();
    await service.dismissAll();
    await settle();

    await waitFor(() => {
      expect(inspect.container?.instance.resources()).toEqual({
        rendered: 0,
        injectors: 0,
        exits: 0,
        swipes: 0,
        paused: 0,
      });
      expect([...inspect.messages.keys()]).toEqual([]);
      expect(inspect.contents.size).toBe(0);
    });
    expect(document.querySelectorAll('volt-toast')).toHaveLength(0);
  });
});
