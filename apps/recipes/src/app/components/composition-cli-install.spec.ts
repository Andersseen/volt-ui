import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { CompositionCliInstall } from './composition-cli-install';

describe('CompositionCliInstall', () => {
  it('shows the stable id and the command for the mode the visitor picked', async () => {
    const { fixture } = await render(CompositionCliInstall, {
      inputs: { id: 'recipes/settings-form' },
    });
    expect(screen.getByText('recipes/settings-form')).toBeInTheDocument();
    expect(
      screen.getByText('npx @voltui/cli composition add recipes/settings-form --mode=package')
    ).toBeInTheDocument();

    fixture.debugElement.injector.get(DistributionModeStore).set('copy');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(
      screen.getByText('npx @voltui/cli composition add recipes/settings-form --mode=copy')
    ).toBeInTheDocument();
    expect(screen.getByText('volt composition diff recipes/settings-form')).toBeInTheDocument();
  });

  it('uses the starter command for a starter', async () => {
    await render(CompositionCliInstall, { inputs: { id: 'starters/admin' } });
    expect(
      screen.getByText('npx @voltui/cli starter add admin --mode=package')
    ).toBeInTheDocument();
    expect(screen.getByText('volt starter diff admin')).toBeInTheDocument();
  });

  it('offers Quartz only for an entry whose closure supports it, and adds --base=quartz', async () => {
    const { fixture } = await render(CompositionCliInstall, { inputs: { id: 'starters/admin' } });
    expect(screen.getByRole('radio', { name: 'ng-primitives (default)' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Quartz (experimental)' }));
    await fixture.whenStable();
    expect(
      screen.getByText('npx @voltui/cli starter add admin --mode=package --base=quartz')
    ).toBeInTheDocument();
    expect(screen.getAllByText('@voltui/components/quartz').length).toBeGreaterThan(0);
  });

  it('never offers Quartz for an unsupported entry and names what blocks it', async () => {
    await render(CompositionCliInstall, { inputs: { id: 'recipes/async-search' } });
    expect(screen.queryByRole('radio', { name: 'Quartz (experimental)' })).toBeNull();
    expect(screen.getByText('combobox')).toBeInTheDocument();
    expect(
      screen.getByText('npx @voltui/cli composition add recipes/async-search --mode=package')
    ).toBeInTheDocument();
  });

  it('is copyable and names the capability it needs', async () => {
    const { container } = await render(CompositionCliInstall, { inputs: { id: 'blocks/hero' } });
    expect(screen.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Install with the CLI' })).toBeInTheDocument();
    // The notice renders only while npm's latest lacks the command (release-availability).
    const note = container.querySelector('[data-availability]');
    if (note) expect(note.textContent).toMatch(/@voltui\/cli/);
  });
});
