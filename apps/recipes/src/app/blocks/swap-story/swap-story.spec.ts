import { ErrorHandler } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SwapStory } from './swap-story';

describe('SwapStory', () => {
  afterEach(() => vi.restoreAllMocks());

  it('tells the story as chapters, each with its own described photo', async () => {
    await render(SwapStory);

    const chapters = screen.getAllByRole('article');
    expect(chapters).toHaveLength(4);
    expect(screen.getByRole('article', { name: 'See it from above' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /aerial view/i })).toBeInTheDocument();
  });

  it('alternates the side of every other chapter', async () => {
    await render(SwapStory);

    const reversed = screen.getAllByRole('article').map(row => row.classList.contains('reverse'));
    expect(reversed).toEqual([false, true, false, true]);
  });

  it('keeps the travelling photo out of the accessibility tree', async () => {
    const { fixture } = await render(SwapStory);
    const stage = (fixture.nativeElement as HTMLElement).querySelector('.stage')!;

    expect(stage).toHaveAttribute('aria-hidden', 'true');
    for (const image of stage.querySelectorAll('img')) {
      expect(image).toHaveAttribute('alt', '');
    }
  });

  it('leaves the inline photos in charge until the sticky one is ready', async () => {
    // jsdom has no layout and decodes no image, so the sticky photo never takes over.
    const { fixture } = await render(SwapStory);
    await fixture.whenStable();

    const stage = (fixture.nativeElement as HTMLElement).querySelector('.stage')!;
    expect(stage.hasAttribute('data-ready')).toBe(false);
    expect(stage.textContent).toContain('01');
    expect(stage.textContent).toContain('Walk it first');
  });

  describe('preparing the travelling photo', () => {
    type Decode = HTMLImageElement['decode'] | undefined;
    const prototype = HTMLImageElement.prototype as { decode: Decode };
    const original = Object.getOwnPropertyDescriptor(prototype, 'decode');

    afterEach(() => {
      if (original) Object.defineProperty(prototype, 'decode', original);
      else Reflect.deleteProperty(prototype, 'decode');
    });

    /** Renders on a wide section with motion allowed, where the photo takes over once decoded. */
    async function setup(decode: Decode) {
      if (decode) Object.defineProperty(prototype, 'decode', { configurable: true, value: decode });
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1400);
      const add = vi.spyOn(window, 'addEventListener');
      const remove = vi.spyOn(window, 'removeEventListener');
      const disconnected = vi.spyOn(ResizeObserver.prototype, 'disconnect');
      vi.spyOn(window, 'matchMedia').mockImplementation(
        query =>
          ({
            matches: true,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          }) as unknown as MediaQueryList
      );
      const errors: unknown[] = [];
      const view = await render(SwapStory, {
        providers: [
          { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } },
        ],
      });
      await view.fixture.whenStable();
      const stage = (view.fixture.nativeElement as HTMLElement).querySelector('.stage')!;
      const scrolls = (spy: typeof add | typeof remove) =>
        spy.mock.calls.filter(([type]) => type === 'scroll').length;
      return {
        ...view,
        errors,
        stage,
        images: Array.from(stage.querySelectorAll('img')),
        released: () => disconnected.mock.calls.length === 1 && scrolls(add) === scrolls(remove),
      };
    }

    it('takes over once every photo is decoded', async () => {
      const { stage, errors } = await setup(() => Promise.resolve());
      await waitFor(() => expect(stage).toHaveAttribute('data-ready'));
      expect(errors).toEqual([]);
    });

    it('waits for the load event where decode() does not exist', async () => {
      const { stage, images, errors } = await setup(undefined);
      expect(errors).toEqual([]);
      expect(stage).not.toHaveAttribute('data-ready');

      for (const image of images) image.dispatchEvent(new Event('load'));
      await waitFor(() => expect(stage).toHaveAttribute('data-ready'));
    });

    it('stays on the inline photos when one fails to load without decode()', async () => {
      const { stage, images, errors, fixture } = await setup(undefined);
      images.forEach((image, i) => image.dispatchEvent(new Event(i ? 'load' : 'error')));
      await fixture.whenStable();
      expect(stage).not.toHaveAttribute('data-ready');
      expect(errors).toEqual([]);
    });

    it.each([
      ['rejects', () => Promise.reject(new DOMException('broken', 'EncodingError'))],
      [
        'throws',
        () => {
          throw new Error('not allowed');
        },
      ],
    ])('stays on the inline photos and still cleans up when decode() %s', async (_, decode) => {
      const { stage, errors, fixture, released } = await setup(decode);
      await fixture.whenStable();
      expect(stage).not.toHaveAttribute('data-ready');
      expect(errors).toEqual([]);

      fixture.destroy();
      expect(released()).toBe(true);
    });

    it('does nothing when the photos arrive after it was destroyed', async () => {
      let arrive!: () => void;
      const photos = new Promise<void>(resolve => (arrive = resolve));
      const { stage, errors, fixture, released } = await setup(() => photos);

      fixture.destroy();
      expect(released()).toBe(true);
      arrive();
      await photos;
      await new Promise(resolve => setTimeout(resolve));
      expect(stage).not.toHaveAttribute('data-ready');
      expect(errors).toEqual([]);
    });
  });
});
