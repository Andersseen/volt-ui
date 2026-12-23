import { render, screen, within } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { FooterColumns } from './footer-columns';

describe('FooterColumns', () => {
  it('is a footer with one named navigation per column', async () => {
    const { fixture } = await render(FooterColumns);

    expect((fixture.nativeElement as HTMLElement).querySelector('footer')).not.toBeNull();
    for (const name of ['Shop', 'Subscriptions', 'Help', 'Roastery']) {
      expect(screen.getByRole('navigation', { name })).toBeInTheDocument();
    }
    expect(
      within(screen.getByRole('navigation', { name: 'Subscriptions' })).getAllByRole('link')
    ).toHaveLength(5);
  });

  it('carries the same columns as an accordion for narrow containers', async () => {
    await render(FooterColumns);

    for (const name of ['Shop', 'Subscriptions', 'Help', 'Roastery']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'false');
    }
  });

  it('confirms a subscription in place, without navigating', async () => {
    const { fixture } = await render(FooterColumns);
    const submitted = new Event('submit', { bubbles: true, cancelable: true });

    expect(screen.getByLabelText('Hear about each roast on Friday')).toBeInTheDocument();
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(submitted);
    await fixture.whenStable();

    expect(submitted.defaultPrevented).toBe(true);
    expect(screen.getByRole('status')).toHaveTextContent(/check your inbox/i);
  });

  it('says what delivery costs and prints the current year', async () => {
    await render(FooterColumns);

    expect(screen.getByText('Islands')).toBeInTheDocument();
    expect(screen.getByText('$4, four days')).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(`© ${new Date().getFullYear()} Harbor Roasters`))
    ).toBeTruthy();
  });
});
