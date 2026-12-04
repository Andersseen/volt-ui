import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/angular';
import { VoltToastClose as NgpVoltToastClose } from '../components/toast/toast-close';
import { VoltToastClose as QuartzVoltToastClose } from './toast/toast-close';

/**
 * Closing a toast can hand focus back to the button that opened it. Unless Enter's default action
 * is cancelled, the browser then applies it to that button and the toast comes straight back.
 */
describe.each([
  ['ng-primitives', NgpVoltToastClose],
  ['quartz', QuartzVoltToastClose],
])('VoltToastClose keyboard (%s)', (_backend, VoltToastClose) => {
  it.each(['Enter', ' '])('closes on "%s" and cancels the default action', async key => {
    const closed = vi.fn();
    await render(`<volt-toast-close (closeChange)="closed()" />`, {
      imports: [VoltToastClose],
      componentProperties: { closed },
    });

    const notCancelled = fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key });

    expect(closed).toHaveBeenCalledTimes(1);
    expect(notCancelled).toBe(false);
  });
});
