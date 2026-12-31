import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SettingsScreen } from './settings-screen';

describe('the landing page settings screen', () => {
  it('starts with a field to fix, and saves once it is fixed', async () => {
    const user = userEvent.setup();
    await render(SettingsScreen);
    const email = screen.getByRole('textbox', { name: 'Contact email' });
    expect(screen.getByText(/Finish the address/)).toBeInTheDocument();
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'));

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(email).toHaveFocus();
    expect(screen.queryByText('Changes saved')).toBeNull();

    await user.type(email, '.com');
    expect(screen.queryByText(/Finish the address/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(screen.getByText('ana@example.com · Europe')).toBeInTheDocument();
  });

  it('asks before deleting, with the safe answer focused', async () => {
    const user = userEvent.setup();
    await render(SettingsScreen);

    await user.click(screen.getByRole('button', { name: 'Delete project' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this project?' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Delete project' }));
    expect(await screen.findByText('Project deleted')).toBeInTheDocument();
  });
});
