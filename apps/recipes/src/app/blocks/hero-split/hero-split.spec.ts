import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeroSplit } from './hero-split';

const reducedMotion = (matches: boolean) =>
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches } as MediaQueryList);

/** HeroSplit's own step cadence (`STEP_MS`). */
const STEP_MS = 2200;

/**
 * The intervals HeroSplit starts and clears, told apart from the environment's own: jsdom and the
 * framework schedule intervals of their own (a ~16.67 ms animation-frame interval was observed in
 * the audit, VOLT-AUD-016), so a spy on every `setInterval` call measures more than this block.
 */
function ownedIntervals() {
  const set = vi.spyOn(window, 'setInterval');
  const clear = vi.spyOn(window, 'clearInterval');
  return {
    started: () =>
      set.mock.calls
        .map((call, index) => ({ delay: call[1], id: set.mock.results[index]?.value as number }))
        .filter(call => call.delay === STEP_MS)
        .map(call => call.id),
    cleared: () => clear.mock.calls.map(call => call[0] as number),
  };
}

describe('HeroSplit', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('advances the deploy panel on its own', async () => {
    reducedMotion(false);
    // Only the interval is faked. Faking setTimeout too would hang render(), which awaits
    // the zoneless scheduler, and the test would time out before asserting anything.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const { fixture } = await render(HeroSplit);

    const progress = () =>
      (fixture.nativeElement as HTMLElement).querySelector('volt-progress')!.textContent!;

    expect(progress()).toContain('0%');

    vi.advanceTimersByTime(2200);
    await fixture.whenStable();
    expect(progress()).toContain('25%');

    vi.advanceTimersByTime(2200 * 3);
    await fixture.whenStable();
    expect(progress()).toContain('100%');
  });

  it('starts finished, and never starts its step timer, when reduced motion is asked for', async () => {
    reducedMotion(true);
    const intervals = ownedIntervals();
    const { fixture } = await render(HeroSplit);
    await fixture.whenStable();

    expect(intervals.started()).toEqual([]);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('volt-progress')!.textContent
    ).toContain('100%');
  });

  it('starts exactly one step timer with motion, and clears that one when destroyed', async () => {
    reducedMotion(false);
    const intervals = ownedIntervals();
    const { fixture } = await render(HeroSplit);

    expect(intervals.started()).toHaveLength(1);
    fixture.destroy();
    expect(intervals.cleared()).toContain(intervals.started()[0]);
  });

  it('leaves no step timer behind after repeated mounting and unmounting', async () => {
    reducedMotion(false);
    const intervals = ownedIntervals();
    @Component({
      imports: [HeroSplit],
      template: `@if (shown()) {
        <app-hero-split />
      }`,
    })
    class Host {
      readonly shown = signal(true);
    }
    const { fixture } = await render(Host);
    for (let i = 0; i < 4; i++) {
      fixture.componentInstance.shown.set(false);
      await fixture.whenStable();
      fixture.componentInstance.shown.set(true);
      await fixture.whenStable();
    }
    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();

    const started = intervals.started();
    expect(started).toHaveLength(5);
    expect(started.filter(id => !intervals.cleared().includes(id))).toEqual([]);
  });

  it('straightens the panel while the pointer is over the section', async () => {
    reducedMotion(false);
    const { fixture } = await render(HeroSplit);
    const host = fixture.nativeElement as HTMLElement;
    const stage = host.querySelector('.panel-stage')!;

    host.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
    expect(stage.classList.contains('is-near')).toBe(true);

    host.dispatchEvent(new MouseEvent('pointerleave', { bubbles: true }));
    expect(stage.classList.contains('is-near')).toBe(false);
  });

  it('announces the deploy steps as they change', async () => {
    reducedMotion(true);
    await render(HeroSplit);

    // aria-live, or four list items would swap icons in silence.
    expect(screen.getByRole('list')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
