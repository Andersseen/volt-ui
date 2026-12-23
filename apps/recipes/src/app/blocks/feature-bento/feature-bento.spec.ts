import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FeatureBento } from './feature-bento';

const stubCardBox = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 20,
    top: 10,
    width: 300,
    height: 200,
  } as DOMRect);

describe('FeatureBento', () => {
  afterEach(() => vi.restoreAllMocks());

  it('tracks the pointer on the card under it, and leaves the others alone', async () => {
    stubCardBox();
    const { fixture } = await render(FeatureBento);
    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
      '.bento-card'
    );

    cards[1].dispatchEvent(
      new MouseEvent('pointermove', { clientX: 120, clientY: 60, bubbles: true })
    );

    expect(cards[1].style.getPropertyValue('--gx')).toBe('100px');
    expect(cards[1].style.getPropertyValue('--gy')).toBe('50px');
    expect(cards[0].style.getPropertyValue('--gx')).toBe('');
  });

  it('gives every card a heading', async () => {
    await render(FeatureBento);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/roasted monday/i);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4);
  });

  it('changes the recipe with the brewing method, and always keeps one chosen', async () => {
    const user = userEvent.setup();
    await render(FeatureBento);
    expect(screen.getByText('Sea salt')).toBeInTheDocument();

    const press = screen.getByRole('radio', { name: 'French press' });
    await user.click(press);
    expect(screen.getByText('Breadcrumbs')).toBeInTheDocument();
    expect(screen.queryByText('Sea salt')).toBeNull();

    await user.click(press);
    expect(screen.getByText('Breadcrumbs')).toBeInTheDocument();
  });

  it('says which stop of the route the order is at', async () => {
    const { fixture } = await render(FeatureBento);
    const current = (fixture.nativeElement as HTMLElement).querySelectorAll('[aria-current]');

    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent('Sorting office');
  });
});
