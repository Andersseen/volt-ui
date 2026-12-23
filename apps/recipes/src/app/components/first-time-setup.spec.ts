import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FirstTimeSetup } from './first-time-setup';

describe('FirstTimeSetup', () => {
  it('folds the setup until someone needs it', async () => {
    await render(FirstTimeSetup, { providers: [provideRouter([])] });
    expect(screen.getByRole('button', { name: 'First time with Volt?' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('gives Tailwind and the theme of the distribution mode in use', async () => {
    const { fixture } = await render(FirstTimeSetup, { providers: [provideRouter([])] });
    await userEvent.click(screen.getByRole('button', { name: 'First time with Volt?' }));

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('npm install -D tailwindcss @tailwindcss/postcss')).toBeInTheDocument();
    expect(screen.getByText(/@voltui\/components\/themes\.css/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /whole path/ })).toHaveAttribute(
      'href',
      '/docs/copying-a-recipe'
    );

    TestBed.inject(DistributionModeStore).set('copy');
    await fixture.whenStable();
    expect(screen.getByText('npx @voltui/cli theme add volt-sharp')).toBeInTheDocument();
    expect(screen.getByText(/styles\/volt\/presets\/volt-sharp\.css/)).toBeInTheDocument();
    expect(screen.queryByText(/@voltui\/components\/themes\.css/)).toBeNull();
    TestBed.inject(DistributionModeStore).set('package');
  });
});
