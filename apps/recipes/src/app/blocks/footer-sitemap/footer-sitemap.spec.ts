import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { FooterSitemap } from './footer-sitemap';

describe('FooterSitemap', () => {
  it('is a footer landmark with a named navigation inside it', async () => {
    const { fixture } = await render(FooterSitemap);

    expect((fixture.nativeElement as HTMLElement).querySelector('footer')).not.toBeNull();
    expect(screen.getByRole('navigation', { name: 'Footer' })).toBeInTheDocument();
  });

  it('groups the sitemap under headings rather than one long list', async () => {
    await render(FooterSitemap);

    for (const heading of ['Start', 'Guides', 'Command line', 'Reference', 'Help']) {
      expect(screen.getByRole('heading', { level: 3, name: heading })).toBeInTheDocument();
    }
  });

  it('says which version is being read and links to the status page', async () => {
    await render(FooterSitemap);

    expect(screen.getByText('v4.2')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All systems operational' })).toBeInTheDocument();
  });

  it('shows the current year, so the footer cannot go stale', async () => {
    await render(FooterSitemap);

    expect(screen.getByText(new RegExp(`${new Date().getFullYear()}`))).toBeInTheDocument();
  });
});
