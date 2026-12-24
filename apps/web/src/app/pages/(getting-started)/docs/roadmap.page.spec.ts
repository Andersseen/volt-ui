import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import RoadmapPage from './roadmap.page';

describe('roadmap page', () => {
  it('separates what npm already serves from what is still open', async () => {
    await render(RoadmapPage, { providers: [provideRouter([])] });

    const delivered = within(screen.getByTestId('roadmap-delivered'));
    for (const title of [
      'See what changed upstream without losing your edits',
      'Whole screens you install with one command',
    ]) {
      expect(delivered.getByRole('heading', { name: title }).closest('li')).toHaveTextContent(
        /Shipped in @voltui\/cli \d+\.\d+\.\d+/
      );
    }
    expect(
      delivered.queryByRole('heading', { name: 'Components that compose cleanly' })
    ).not.toBeInTheDocument();
    // Still to be done by a person, and said so.
    expect(screen.getByRole('heading', { name: 'Screen-reader sessions' })).toBeInTheDocument();
    expect(delivered.queryByRole('heading', { name: 'Screen-reader sessions' })).toBeNull();
  });

  it('renders the links of its notes instead of their Markdown', async () => {
    const { container } = await render(RoadmapPage, { providers: [provideRouter([])] });

    expect(screen.getByRole('link', { name: 'Versioning & Stability' })).toHaveAttribute(
      'href',
      '/docs/versioning'
    );
    expect(screen.getByRole('link', { name: 'CHANGELOG.md' })).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\]\(/);
  });
});
