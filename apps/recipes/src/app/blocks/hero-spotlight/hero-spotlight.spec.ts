import { render } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeroSpotlight } from './hero-spotlight';

/** jsdom lays nothing out, so the handler's percentage maths needs a real box to divide by. */
const stubHostBox = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 100,
    top: 50,
    width: 800,
    height: 400,
  } as DOMRect);

const pointer = (type: string, clientX: number, clientY: number) =>
  new MouseEvent(type, { clientX, clientY, bubbles: true });

describe('HeroSpotlight', () => {
  afterEach(() => vi.restoreAllMocks());

  it('moves the spotlight to the pointer, in host-relative percentages', async () => {
    stubHostBox();
    const { fixture } = await render(HeroSpotlight);
    const host = fixture.nativeElement as HTMLElement;

    // 300px into an 800px-wide box is 37.5%; 150px into a 400px-tall one is the same.
    host.dispatchEvent(pointer('pointermove', 400, 200));

    expect(host.style.getPropertyValue('--spot-x')).toBe('37.5%');
    expect(host.style.getPropertyValue('--spot-y')).toBe('37.5%');
  });

  it('sends the light back to the product when the pointer leaves', async () => {
    stubHostBox();
    const { fixture } = await render(HeroSpotlight);
    const host = fixture.nativeElement as HTMLElement;

    host.dispatchEvent(pointer('pointermove', 900, 450));
    host.dispatchEvent(new MouseEvent('pointerleave', { bubbles: true }));

    expect(host.style.getPropertyValue('--spot-x')).toBe('');
    expect(host.style.getPropertyValue('--spot-y')).toBe('');
  });

  it('sells one thing: a single call to action, with its origin and price', async () => {
    const { getAllByRole, getByRole, getByText } = await render(HeroSpotlight);

    expect(getAllByRole('button')).toHaveLength(1);
    expect(getByRole('button', { name: 'Get this bag' })).toBeInTheDocument();
    expect(getByRole('figure')).toHaveTextContent('Ethiopia');
    expect(getByText('$15')).toBeInTheDocument();
  });

  it('hides the decorative layers from assistive technology', async () => {
    const { fixture } = await render(HeroSpotlight);
    const layers = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.hero-spotlight, .bag-fold'
    );

    expect(layers).toHaveLength(2);
    for (const layer of layers) expect(layer).toHaveAttribute('aria-hidden', 'true');
  });
});
