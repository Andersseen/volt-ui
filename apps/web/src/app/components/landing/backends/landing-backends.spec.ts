import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { BACKEND_ANGULAR, BACKEND_COVERAGE } from '@shared/lib/backend-support.generated';
import { BackendStore } from '@shared/services/backend-choice';
import { LandingBackends } from './landing-backends';

describe('landing backends', () => {
  it('states the coverage and the Angular versions from the generated classification', async () => {
    await render(LandingBackends);
    const { families, quartzImplementations, shared } = BACKEND_COVERAGE;

    expect(
      screen.getByRole('heading', {
        name: 'One design system. Two headless backends. Your choice.',
      })
    ).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`All ${families} component families`))).toBeInTheDocument();
    const quartz = screen.getByText(
      new RegExp(
        `${quartzImplementations + shared} of ${families} families: ${quartzImplementations} with`
      )
    );
    expect(quartz).toHaveTextContent(`${shared} that use no engine at all`);
    for (const version of BACKEND_ANGULAR.quartz.legacyPeerDeps) {
      expect(quartz).toHaveTextContent(`Angular ${version} needs --legacy-peer-deps`);
    }
  });

  it('shows the install command of the two choices, and marks them', async () => {
    const user = userEvent.setup();
    const { container } = await render(LandingBackends);
    const command = () => screen.getByTestId('backends-command');
    const selected = () =>
      [...container.querySelectorAll('app-choice-card[data-selected] volt-card-title')].map(title =>
        title.textContent?.trim()
      );

    expect(command()).toHaveTextContent('npm install @voltui/components @angular/cdk');
    expect(selected()).toEqual(['ng-primitives', 'Package']);

    await user.click(screen.getByRole('radio', { name: /^Quartz/ }));
    expect(command()).toHaveTextContent(
      'npm install @voltui/components @angular/cdk @quartz-headless/core @quartz-headless/primitives'
    );
    expect(TestBed.inject(BackendStore).backend()).toBe('quartz');

    await user.click(screen.getByRole('radio', { name: /copy/i }));
    expect(command()).toHaveTextContent(
      'npx @voltui/cli add button dialog form-field --base=quartz'
    );
    expect(selected()).toEqual(['Quartz Headless', 'Copy & own']);
  });
});
