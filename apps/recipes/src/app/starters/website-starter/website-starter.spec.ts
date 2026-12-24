import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { WebsiteStarter, WEBSITE_LINKS } from './website-starter';

describe('website starter', () => {
  it('is one page under one brand, with every section its navigation points at', async () => {
    const { container } = await render(WebsiteStarter);
    expect(screen.getAllByText('Harbor Roasters').length).toBeGreaterThan(0);
    for (const link of WEBSITE_LINKS) {
      expect(container.querySelector(link.href)).not.toBeNull();
    }
    expect(container.querySelector('#start')).not.toBeNull();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});
