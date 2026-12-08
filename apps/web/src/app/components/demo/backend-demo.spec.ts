import { TestBed } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component as NgComponent } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { BackendStore } from '@shared/services/backend-choice';
import { BadgeDemo } from '../../demos/badge.demo';
import { SwitchDemo } from '../../demos/switch.demo';
import { BackendDemo } from './backend-demo';

@NgComponent({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  template: `<app-backend-demo [name]="name" [host]="host" />`,
})
class Page {
  name = 'switch';
  host: unknown = SwitchDemo;
}

const demo = (container: Element) => container.querySelector('app-backend-demo')!;

describe('app-backend-demo', () => {
  it('mounts the ng-primitives host by default and names the engine on screen', async () => {
    const { container } = await render(Page);

    expect(demo(container)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    expect(container.querySelector('app-switch-live-demo')).not.toBeNull();
    expect(screen.getByTestId('demo-engine')).toHaveTextContent('Running on ng-primitives');
  });

  it('replaces the host with its Quartz twin once Quartz is selected, keeping the value', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(Page);
    await user.click(screen.getByRole('switch'));
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

    TestBed.inject(BackendStore).set('quartz');
    // The Quartz host is fetched with `import()` the first time: the wait is a module load, which
    // takes longer than waitFor's default second on a runner that instruments for coverage.
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(demo(container)).toHaveAttribute('data-demo-engine', 'quartz');
      },
      { timeout: 10_000 }
    );

    // One host at a time: the previous engine's is gone, with everything it owned.
    expect(container.querySelector('app-switch-live-demo')).toBeNull();
    expect(container.querySelector('app-switch-live-demo-quartz')).not.toBeNull();
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('demo-engine')).toHaveTextContent('Running on Quartz Headless');

    TestBed.inject(BackendStore).set('ng-primitives');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    expect(container.querySelector('app-switch-live-demo-quartz')).toBeNull();
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  }, 15_000);

  it('says so when a demo only uses engine-free families, whatever is selected', async () => {
    const { container, fixture } = await render(Page, {
      componentProperties: { name: 'badge', host: BadgeDemo },
    });
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'shared');

    TestBed.inject(BackendStore).set('quartz');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'shared');
    expect(container.querySelector('app-badge-live-demo')).not.toBeNull();
    expect(screen.getByTestId('demo-engine')).toHaveTextContent('Shared implementation');
  });
});
