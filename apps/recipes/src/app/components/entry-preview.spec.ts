import { DeferBlockBehavior } from '@angular/core/testing';
import { render, type RenderComponentOptions, waitFor } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CATALOG } from '../lib/catalog';
import { EntryPreview } from './entry-preview';

/** The entries are `@defer`red; here they load as they do in a browser, not when a test says so. */
const renderPreview = (inputs: RenderComponentOptions<EntryPreview>['inputs']) =>
  render(EntryPreview, { inputs, deferBlockBehavior: DeferBlockBehavior.Playthrough });

/** Replaces the observer with one the test drives: `scroll(true)` brings the preview near the screen. */
const driveViewport = () => {
  const callbacks: IntersectionObserverCallback[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback);
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );
  return (isIntersecting: boolean) =>
    // The preview's own observer is the first: the entry inside it may create others later.
    callbacks[0]([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
};

describe('EntryPreview', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(CATALOG.map(entry => entry.id))('renders the real %s', async id => {
    const { fixture } = await renderPreview({ id, eager: true });
    const host = fixture.nativeElement as HTMLElement;

    // An id without a case would leave an empty stage: a card with no picture.
    await waitFor(() => expect(host.querySelector('.stage')?.textContent?.trim()).toBeTruthy());
  });

  it('takes the whole preview out of the tab order and the accessibility tree', async () => {
    const { fixture } = await renderPreview({ id: 'blocks/pricing', eager: true });
    const host = fixture.nativeElement as HTMLElement;

    // A card is one link. Without `inert`, the buttons inside every preview would each be a
    // separate tab stop inside it.
    expect(host).toHaveAttribute('inert');
    expect(host).toHaveAttribute('aria-hidden', 'true');
    await waitFor(() => expect(host.querySelectorAll('button').length).toBeGreaterThan(0));
  });

  it('mounts the entry only while it is near the screen', async () => {
    const scroll = driveViewport();
    const { fixture } = await renderPreview({ id: 'blocks/cta' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.stage')).toBeNull();

    scroll(true);
    await waitFor(() => expect(host.querySelector('section')).not.toBeNull());

    scroll(false);
    await waitFor(() => expect(host.querySelector('.stage')).toBeNull());
  });

  it('lays the entry out at the width its metadata asks for', async () => {
    const { fixture } = await renderPreview({
      id: 'blocks/cta',
      eager: true,
      frame: { fit: 'center', width: 900 },
    });
    const host = fixture.nativeElement as HTMLElement;

    expect(host).toHaveAttribute('data-fit', 'center');
    expect(host.querySelector<HTMLElement>('.stage')!.style.getPropertyValue('--stage-width')).toBe(
      '900px'
    );
  });
});
