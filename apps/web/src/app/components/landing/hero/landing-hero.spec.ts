import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BackendStore } from '@shared/services/backend-choice';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyCommandFor, packageInstalls } from '@shared/lib/install-commands';
import { HeroInstall } from './hero-install';
import { InstallCommand } from './install-command';
import { LandingHero } from './landing-hero';

const PACKAGE = packageInstalls('ng-primitives')[0].command;
const COPY = copyCommandFor('ng-primitives');

describe('landing hero', () => {
  afterEach(() => {
    localStorage.removeItem('volt-backend');
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('offers the npm package, and leaves the CLI copy to the install section', async () => {
    await render(LandingHero, { providers: [provideRouter([])] });

    const commands = screen.getAllByText(/^(npm|npx) /).map(code => code.textContent);
    expect(commands).toEqual([PACKAGE]);
    expect(screen.getByRole('button', { name: 'Copy the install command' })).toBeInTheDocument();
    // Without the CDK's major npm cannot resolve the install on the older Angular.
    expect(screen.getByText('@angular/cdk@21')).toBeInTheDocument();
  });

  it('copies the command it shows and exposes a temporary success label', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    const { fixture } = await render(InstallCommand, { inputs: { command: PACKAGE } });
    await fixture.componentInstance.copy();
    fixture.detectChanges();
    expect(writeText).toHaveBeenCalledWith(PACKAGE);
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();

    await vi.advanceTimersByTimeAsync(1800);
    fixture.detectChanges();
    expect(screen.getByRole('button', { name: 'Copy the install command' })).toBeInTheDocument();
  });

  it('says which backend the commands are for, and offers the recommended setup back', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(HeroInstall, { inputs: { copy: true } });
    const commands = screen.getAllByText(/^(npm|npx) /).map(code => code.textContent);
    expect(commands, 'the package first').toEqual([PACKAGE, COPY]);
    expect(screen.queryByTestId('hero-backend')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Use the recommended setup' })).toBeNull();

    // A Quartz choice persisted from an earlier visit changes both commands.
    TestBed.inject(BackendStore).set('quartz');
    await fixture.whenStable();
    expect(screen.getByText(`${COPY} --base=quartz`)).toBeInTheDocument();
    expect(screen.getByText(packageInstalls('quartz')[0].command)).toBeInTheDocument();
    expect(screen.getByTestId('hero-backend')).toHaveTextContent('Quartz Headless (experimental)');

    await user.click(screen.getByRole('button', { name: 'Use the recommended setup' }));
    expect(TestBed.inject(BackendStore).backend()).toBe('ng-primitives');
    expect(screen.getByText(COPY)).toBeInTheDocument();
  });

  it('shows the source next to the real component, and keeps them in step', async () => {
    const user = userEvent.setup();
    const { container } = await render(LandingHero, { providers: [provideRouter([])] });
    const card = container.querySelector('.hero-source')!;

    expect(card.querySelector('pre')).toHaveTextContent('<volt-button variant="solid">');
    expect(card.querySelector('.stage volt-button')).not.toBeNull();

    await user.click(screen.getByRole('radio', { name: 'outline' }));
    expect(card.querySelector('pre')).toHaveTextContent('variant="outline"');
    expect(card.querySelector('.stage volt-button button')).toHaveClass('border-input');

    await user.click(screen.getByRole('radio', { name: 'switch' }));
    expect(card.querySelector('pre')).toHaveTextContent('[checked]="true"');
    expect(card.querySelector('.stage volt-switch')).not.toBeNull();
    // The page recommends the package, so the markup and the import are the package's.
    expect(card.querySelector('pre')).toHaveTextContent('<volt-switch');
    expect(card).toHaveTextContent("import { VoltSwitch } from '@voltui/components';");
  });

  it('draws the threads behind the hero, hidden from assistive tech', async () => {
    const { container } = await render(LandingHero, { providers: [provideRouter([])] });

    expect(container.querySelector('app-volt-threads')).toHaveAttribute('aria-hidden', 'true');
  });
});
