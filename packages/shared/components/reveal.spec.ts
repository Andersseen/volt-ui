import { Component } from '@angular/core';
import { render } from '@testing-library/angular';
import { MoveAnimator, provideMovement } from 'angular-movement';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Reveal } from './reveal';

@Component({
  imports: [Reveal],
  template: `<p appReveal>Revealed content</p>`,
})
class Host {}

type ObserverCallback = (entries: Partial<IntersectionObserverEntry>[]) => void;
const defaultIntersectionObserver = globalThis.IntersectionObserver;

describe('Reveal', () => {
  let observe: ReturnType<typeof vi.fn>;
  let lastCallback: ObserverCallback;

  beforeEach(() => {
    observe = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = observe;
        disconnect = vi.fn();
        unobserve = vi.fn();
        constructor(callback: ObserverCallback) {
          lastCallback = callback;
        }
      }
    );
  });

  afterEach(() => {
    // Keep test-setup's fetch stub intact; unstubAllGlobals also removes it and lets Etyma
    // reach Glossa during later specs.
    vi.stubGlobal('IntersectionObserver', defaultIntersectionObserver);
    vi.restoreAllMocks();
  });

  const stubViewport = (options: { reducedMotion: boolean; rect: Partial<DOMRect> }) => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: options.reducedMotion,
    } as MediaQueryList);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(options.rect as DOMRect);
  };

  const renderHost = () => render(Host, { providers: [provideMovement()] });

  it('arms elements that start below the fold', async () => {
    stubViewport({ reducedMotion: false, rect: { top: 5000, bottom: 5200 } });

    const { container } = await renderHost();
    const target = container.querySelector('p')!;

    expect(target.style.opacity).toBe('0');
    expect(observe).toHaveBeenCalledWith(target);
  });

  it('leaves content already in view untouched, so hydration cannot flash', async () => {
    stubViewport({ reducedMotion: false, rect: { top: 10, bottom: 200 } });

    const { container } = await renderHost();

    expect(container.querySelector('p')!.style.opacity).toBe('');
    expect(observe).not.toHaveBeenCalled();
  });

  it('reveals content the visitor scrolled straight past', async () => {
    stubViewport({ reducedMotion: false, rect: { top: 5000, bottom: 5200 } });

    const { container } = await renderHost();
    const target = container.querySelector('p')!;

    // Jumping to an anchor can move an element above the fold between callbacks, so
    // it reports as not intersecting. Without this it would stay invisible forever.
    lastCallback([{ isIntersecting: false, boundingClientRect: { bottom: -320 } as DOMRect }]);

    // The hidden start state is handed back to the animation, which owns opacity from
    // here on — leaving the inline value in place would override it.
    expect(target.style.opacity).toBe('');
  });

  it('plays a bare attribute with no stagger instead of an invalid delay', async () => {
    stubViewport({ reducedMotion: false, rect: { top: 5000, bottom: 5200 } });
    // A NaN delay is what the browser's Web Animations API rejects ("non-finite"); jsdom has none.
    const animate = vi.spyOn(MoveAnimator.prototype, 'animate').mockReturnValue(undefined as never);

    await renderHost();
    lastCallback([{ isIntersecting: true, boundingClientRect: { bottom: 5200 } as DOMRect }]);

    expect(animate).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.anything(),
      expect.objectContaining({ delay: 0 })
    );
  });

  it('does nothing when the visitor asks for reduced motion', async () => {
    stubViewport({ reducedMotion: true, rect: { top: 5000, bottom: 5200 } });

    const { container } = await renderHost();

    expect(container.querySelector('p')!.style.opacity).toBe('');
    expect(observe).not.toHaveBeenCalled();
  });

  it('cancels a reveal still running when its host is destroyed (VOLT-AUD-014)', async () => {
    stubViewport({ reducedMotion: false, rect: { top: 5000, bottom: 5200 } });
    const cancel = vi.fn();
    let finish!: () => void;
    const finished = new Promise<void>(resolve => (finish = resolve));
    vi.spyOn(MoveAnimator.prototype, 'animate').mockReturnValue({
      play: vi.fn(),
      pause: vi.fn(),
      cancel: vi.fn(() => {
        cancel();
        finish();
      }),
      currentTime: 0,
      finished,
    });

    const { fixture } = await renderHost();
    lastCallback([{ isIntersecting: true, boundingClientRect: { bottom: 5200 } as DOMRect }]);
    fixture.destroy();

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('does not cancel a reveal that already finished, nor play after destruction', async () => {
    stubViewport({ reducedMotion: false, rect: { top: 5000, bottom: 5200 } });
    const cancel = vi.fn();
    const animate = vi.spyOn(MoveAnimator.prototype, 'animate').mockReturnValue({
      play: vi.fn(),
      pause: vi.fn(),
      cancel,
      currentTime: 0,
      finished: Promise.resolve(),
    });

    const { fixture } = await renderHost();
    const callback = lastCallback;
    callback([{ isIntersecting: true, boundingClientRect: { bottom: 5200 } as DOMRect }]);
    await Promise.resolve();
    await Promise.resolve();
    fixture.destroy();
    expect(cancel).not.toHaveBeenCalled();

    // A stale observer callback after destruction starts nothing.
    callback([{ isIntersecting: true, boundingClientRect: { bottom: 5200 } as DOMRect }]);
    expect(animate).toHaveBeenCalledTimes(1);
  });
});
