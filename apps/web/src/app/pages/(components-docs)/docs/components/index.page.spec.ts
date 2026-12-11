import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { COMPONENTS } from '../../../../lib/component-metadata';
import ComponentsIndexPage from './index.page';

const renderPage = () => render(ComponentsIndexPage, { providers: [provideRouter([])] });

describe('components catalog', () => {
  it('finds a component by the word a newcomer uses, as they type', async () => {
    const user = userEvent.setup();
    await renderPage();
    const search = screen.getByRole('searchbox', { name: 'Find a component' });

    expect(screen.getByTestId('component-count')).toHaveTextContent(
      `Showing ${COMPONENTS.length} of ${COMPONENTS.length} components`
    );

    await user.type(search, 'modal');
    expect(screen.getByRole('link', { name: 'Dialog' })).toHaveAttribute(
      'href',
      '/docs/components/dialog'
    );
    expect(screen.queryByRole('link', { name: 'Button' })).not.toBeInTheDocument();
    expect(screen.getByTestId('component-count')).toHaveTextContent(
      `Showing 1 of ${COMPONENTS.length} components`
    );
  });

  it('says so when nothing matches, and clears back to everything', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.type(screen.getByRole('searchbox', { name: 'Find a component' }), 'zzzz');
    expect(screen.getByText('No component matches “zzzz”')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Clear search' })[0]);
    expect(screen.getByRole('link', { name: 'Button' })).toBeInTheDocument();
  });

  it('sends whole sections to Recipes and isolated states to Storybook, below the grid', async () => {
    await renderPage();

    expect(screen.getByRole('link', { name: /Browse Recipes/ })).toHaveAttribute(
      'href',
      'https://recipes.voltui.dev/'
    );
    expect(screen.getByRole('link', { name: /Open Storybook/ })).toBeInTheDocument();
  });
});
