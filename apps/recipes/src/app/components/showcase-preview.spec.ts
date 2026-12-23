import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ShowcasePreview } from './showcase-preview';

@Component({
  imports: [ShowcasePreview],
  template: `
    <app-showcase-preview entryId="blocks/hero">
      <input aria-label="projected" />
    </app-showcase-preview>
  `,
})
class Host {}

describe('ShowcasePreview', () => {
  it('starts with the page’s own render, and no frame', async () => {
    const { container } = await render(Host);

    expect(screen.getByRole('textbox', { name: 'projected' })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Desktop' })).toBeChecked();
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('shows the isolated entry at a phone width, and comes back to what was there', async () => {
    const { container } = await render(Host);
    const projected = screen.getByRole('textbox', { name: 'projected' });
    await userEvent.type(projected, 'kept');

    await userEvent.click(screen.getByRole('radio', { name: 'Mobile' }));
    const frame = screen.getByTitle('Hero Spotlight · 390 px');
    expect(frame).toHaveAttribute('src', '/preview/blocks/hero');
    expect(frame).toHaveStyle({ width: '390px' });
    expect(projected).not.toBeVisible();

    await userEvent.click(screen.getByRole('radio', { name: 'Desktop' }));
    expect(container.querySelector('iframe')).toBeNull();
    expect(projected).toBeVisible();
    expect(projected).toHaveValue('kept');
  });

  it('opens the entry alone in a new tab, and says so', async () => {
    await render(Host);
    const link = screen.getByRole('link', { name: 'Open full screen (opens in a new tab)' });

    expect(link).toHaveAttribute('href', '/preview/blocks/hero');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
