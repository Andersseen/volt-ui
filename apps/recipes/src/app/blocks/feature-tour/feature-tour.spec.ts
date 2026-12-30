import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FeatureTour, type TourStep } from './feature-tour';

const panel = () => screen.getByRole('tabpanel');

describe('FeatureTour', () => {
  it('opens on the first step, with its narrative and its snippet', async () => {
    await render(FeatureTour);

    expect(screen.getByRole('tab', { name: 'Add to basket' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(
      screen.getByRole('heading', { level: 3, name: 'The button answers the finger' })
    ).toBeVisible();
    expect(screen.getByText('01 · Add to basket')).toBeInTheDocument();
    expect(within(panel()).getByText('add-button.html')).toBeInTheDocument();
  });

  it('moves the narrative with the selected tab', async () => {
    await render(FeatureTour);

    await userEvent.click(screen.getByRole('tab', { name: 'Basket' }));

    expect(
      screen.getByRole('heading', { level: 3, name: 'Each bag lands where it belongs' })
    ).toBeVisible();
    expect(screen.getByText('03 · Basket')).toBeInTheDocument();
  });

  it('runs the demo in the panel, not a recording of it', async () => {
    await render(FeatureTour);

    await userEvent.click(within(panel()).getByRole('button', { name: 'Add to basket' }));
    await userEvent.click(within(panel()).getByRole('button', { name: 'Add to basket' }));
    expect(within(panel()).getByText('2 in the basket')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Subscription' }));
    await userEvent.click(within(panel()).getByRole('switch', { name: 'Weekly delivery' }));
    expect(within(panel()).getByText('every Friday')).toBeInTheDocument();
  });

  it('adds and removes rows in the presence demo', async () => {
    await render(FeatureTour);
    await userEvent.click(screen.getByRole('tab', { name: 'Basket' }));
    const rows = () =>
      within(within(panel()).getByRole('list', { name: 'Basket' })).queryAllByRole('listitem');

    expect(rows()).toHaveLength(2);
    await userEvent.click(within(panel()).getByRole('button', { name: 'Add a bag' }));
    expect(rows().map(row => row.textContent?.trim())).toEqual(['Kochere', 'Huila', 'Antigua']);

    await userEvent.click(within(panel()).getByRole('button', { name: 'Remove' }));
    expect(rows().map(row => row.textContent?.trim())).toEqual(['Huila', 'Antigua']);
  });

  it('hands the current step to its two actions', async () => {
    const guide = vi.fn();
    const playground = vi.fn();
    await render(FeatureTour, { on: { guide, playground } });

    await userEvent.click(screen.getByRole('tab', { name: 'Shelf' }));
    await userEvent.click(screen.getByRole('button', { name: 'How this one is made' }));
    await userEvent.click(screen.getByRole('button', { name: 'Try it in the shop' }));

    expect(guide).toHaveBeenCalledWith(expect.objectContaining({ id: 'stagger' }));
    expect(playground).toHaveBeenCalledWith(expect.objectContaining({ id: 'stagger' }));
  });

  it('builds its tabs from the steps it is given', async () => {
    const steps: TourStep[] = [
      {
        id: 'a',
        label: 'Alpha',
        title: 'First',
        body: 'One',
        demo: 'press',
        file: 'a.html',
        code: 'a',
      },
      {
        id: 'b',
        label: 'Beta',
        title: 'Second',
        body: 'Two',
        demo: 'state',
        file: 'b.html',
        code: 'b',
      },
    ];
    await render(FeatureTour, { inputs: { steps } });

    expect(screen.getAllByRole('tab').map(tab => tab.textContent?.trim())).toEqual([
      'Alpha',
      'Beta',
    ]);
    expect(screen.getByText('01 · Alpha')).toBeInTheDocument();
  });
});
