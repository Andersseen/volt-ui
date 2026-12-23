import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { COMPOSITIONS } from '@shared/lib/compositions.generated';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { CompositionCliInstall } from './composition-cli-install';

/** The backend and the flags are folded: opens them, as a visitor who needs them does. */
const openOptions = () => userEvent.click(screen.getByRole('button', { name: 'Advanced options' }));

describe('CompositionCliInstall', () => {
  // The mode and backend are remembered between visits; each test is a first visit.
  beforeEach(() => localStorage.clear());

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

  it('shows one selector and one command, with everything else folded', async () => {
    const { fixture } = await render(CompositionCliInstall, { inputs: { id: 'blocks/hero' } });

    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Copy command' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Advanced options' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );

    await userEvent.click(screen.getByRole('radio', { name: 'CLI copy' }));
    await fixture.whenStable();
    expect(
      screen.getByText('npx @voltui/cli composition add blocks/hero --mode=copy')
    ).toBeInTheDocument();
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
    await openOptions();
    expect(screen.getByRole('radio', { name: 'ng-primitives (default)' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Quartz (experimental)' }));
    await fixture.whenStable();
    expect(
      screen.getByText('npx @voltui/cli starter add admin --mode=package --base=quartz')
    ).toBeInTheDocument();
    expect(screen.getByText("import … from '@voltui/components/quartz';")).toBeInTheDocument();
    // The preview is not switched by this choice, and the panel says so.
    expect(screen.getByTestId('preview-engine-note')).toHaveTextContent(
      'The live preview on this page always runs on ng-primitives.'
    );
  });

  it('does not show the preview-engine note for the default backend', async () => {
    await render(CompositionCliInstall, { inputs: { id: 'starters/admin' } });
    expect(screen.queryByTestId('preview-engine-note')).toBeNull();
  });

  it.each(['recipes/async-search', 'layouts/top-nav', 'blocks/contact'])(
    'offers Quartz for %s, which the later Quartz families unblocked',
    async id => {
      const { fixture } = await render(CompositionCliInstall, { inputs: { id } });
      await openOptions();
      await userEvent.click(screen.getByRole('radio', { name: 'Quartz (experimental)' }));
      await fixture.whenStable();
      expect(
        screen.getByText(`npx @voltui/cli composition add ${id} --mode=package --base=quartz`)
      ).toBeInTheDocument();
    }
  );

  it('never offers Quartz for an unsupported entry and names what blocks it', async () => {
    // Every catalog entry supports Quartz today: mark one the way the generator marks an entry
    // whose closure reaches an ng-primitives-only family.
    const entry = COMPOSITIONS.find(c => c.id === 'recipes/async-search') as unknown as {
      backends: readonly string[];
      unsupported: object;
    };
    const saved = { backends: entry.backends, unsupported: entry.unsupported };
    entry.backends = ['ng-primitives'];
    entry.unsupported = { quartz: [{ component: 'toast', reason: 'imports ng-primitives/toast' }] };
    try {
      await render(CompositionCliInstall, { inputs: { id: 'recipes/async-search' } });
      await openOptions();
      expect(screen.queryByRole('radio', { name: 'Quartz (experimental)' })).toBeNull();
      expect(screen.getByText('toast')).toBeInTheDocument();
      expect(
        screen.getByText('npx @voltui/cli composition add recipes/async-search --mode=package')
      ).toBeInTheDocument();
    } finally {
      Object.assign(entry, saved);
    }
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
