import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { StatsBand } from './stats-band';

describe('StatsBand', () => {
  it('puts each figure next to the period it covers', async () => {
    const { fixture } = await render(StatsBand);
    const host = fixture.nativeElement as HTMLElement;

    // What a screen reader gets: the sentence without the animated copies.
    const sentence = host.querySelector('p')!.cloneNode(true) as HTMLElement;
    for (const copy of sentence.querySelectorAll('[aria-hidden="true"]')) copy.remove();

    expect(sentence.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'Last year 48,200 people came through the gate. Since January, 126 of them have made ' +
        'something in a workshop, and this week 9 have a key to the building.'
    );
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
  });

  it('renders the final values, and gives screen readers only those', async () => {
    const { fixture } = await render(StatsBand);
    const host = fixture.nativeElement as HTMLElement;
    const text = (selector: string) =>
      Array.from(host.querySelectorAll(selector), node => node.textContent?.trim());

    expect(text('.figure .sr-only')).toEqual(['48,200', '126', '9']);
    // The copy that holds the width, so the sentence does not reflow while it counts.
    expect(text('.figure .invisible')).toEqual(['48,200', '126', '9']);
    for (const node of host.querySelectorAll('.figure > :not(.sr-only)')) {
      expect(node).toHaveAttribute('aria-hidden', 'true');
    }
  });
});
