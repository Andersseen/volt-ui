import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LandingRecipes } from './landing-recipes';

describe('landing signpost to Volt UI Recipes', () => {
  it('links each kind of entry to its listing on the Recipes origin', async () => {
    await render(LandingRecipes);

    expect(
      screen.getByRole('heading', { name: 'Whole screens, ready to copy.' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Blocks' })).toHaveAttribute(
      'href',
      'https://recipes.voltui.dev/blocks'
    );
    expect(screen.getByRole('link', { name: 'Layouts' })).toHaveAttribute(
      'href',
      'https://recipes.voltui.dev/layouts'
    );
    expect(screen.getByRole('link', { name: 'Patterns' })).toHaveAttribute(
      'href',
      'https://recipes.voltui.dev/patterns'
    );
    expect(screen.getByRole('link', { name: /Open Volt UI Recipes/ })).toHaveAttribute(
      'href',
      'https://recipes.voltui.dev/'
    );
  });

  it('offers a pause control outside the inert stage', async () => {
    const { fixture } = await render(LandingRecipes);
    const stage = fixture.nativeElement.querySelector('app-recipes-stage') as HTMLElement;
    const pause = screen.getByRole('button', { name: 'Pause the animation' });

    expect(stage.contains(pause)).toBe(false);
    expect(stage).not.toHaveAttribute('data-paused');

    await userEvent.click(pause);

    expect(stage).toHaveAttribute('data-paused');
    expect(screen.getByRole('button', { name: 'Resume the animation' })).toBeInTheDocument();
  });
});
