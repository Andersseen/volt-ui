import { TestBed } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component as NgComponent } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { signal, type Type } from '@angular/core';
import { BackendStore } from '@shared/services/backend-choice';
import { BadgeDemo } from '../../demos/badge.demo';
import { SwitchDemo } from '../../demos/switch.demo';
// Loaded with this file, so the lazy `import()` under test resolves from the module cache: what the
// first test measures is the swap, not how long this machine takes to transform the Quartz entry.
import '../../demos/quartz/switch.demo';
import { BackendDemo } from './backend-demo';
import {
  QUARTZ_DEMO_REGISTRY,
  QUARTZ_RETRY_DELAY_MS,
  type QuartzDemoRegistry,
} from './quartz-host-loader';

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
    await waitFor(() => {
      fixture.detectChanges();
      expect(demo(container)).toHaveAttribute('data-demo-engine', 'quartz');
    });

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
  });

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

/* ---- Loading the Quartz host: failures, retries and stale requests (Plan 20, workstream A) ---- */

@NgComponent({
  selector: 'app-fake-quartz-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Quartz host</p>`,
})
class FakeQuartzHost {}

@NgComponent({
  selector: 'app-other-quartz-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Other Quartz host</p>`,
})
class OtherQuartzHost {}

@NgComponent({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  template: `
    @if (shown()) {
      <app-backend-demo [name]="name()" [host]="host()" />
    }
    @if (twice()) {
      <app-backend-demo [name]="name()" [host]="host()" />
    }
  `,
})
class LoadingPage {
  readonly shown = signal(true);
  readonly twice = signal(false);
  readonly name = signal('switch');
  readonly host = signal<Type<unknown>>(SwitchDemo);
}

interface Deferred {
  readonly promise: Promise<Type<unknown>>;
  resolve(host: Type<unknown>): void;
  reject(error: unknown): void;
}

function deferred(): Deferred {
  let resolve!: (host: Type<unknown>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<Type<unknown>>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** A registry whose imports the test settles by hand, counting every request per demo. */
function controlled(names: readonly string[]) {
  const calls: Record<string, Deferred[]> = Object.fromEntries(names.map(name => [name, []]));
  const registry: QuartzDemoRegistry = Object.fromEntries(
    names.map(name => [
      name,
      () => {
        const next = deferred();
        calls[name].push(next);
        return next.promise;
      },
    ])
  );
  return { calls, registry };
}

const chunkError = () => new TypeError('Failed to fetch dynamically imported module: /x.js');
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

async function renderLoading(names: readonly string[] = ['switch', 'other']) {
  const { calls, registry } = controlled(names);
  const result = await render(LoadingPage, {
    providers: [
      { provide: QUARTZ_DEMO_REGISTRY, useValue: registry },
      { provide: QUARTZ_RETRY_DELAY_MS, useValue: 0 },
    ],
  });
  const settle = async () => {
    await flush();
    await flush();
    result.fixture.detectChanges();
    await result.fixture.whenStable();
  };
  return { ...result, calls, settle };
}

describe('app-backend-demo: loading the Quartz host', () => {
  it('names the transition: loading, then the real Quartz host once it arrives', async () => {
    const { container, calls, settle } = await renderLoading();
    expect(demo(container)).toHaveAttribute('data-demo-load', 'idle');

    TestBed.inject(BackendStore).set('quartz');
    await settle();
    expect(demo(container)).toHaveAttribute('data-demo-requested', 'quartz');
    expect(demo(container)).toHaveAttribute('data-demo-load', 'loading');
    // Not Quartz yet: the label says the preview is ng-primitives meanwhile.
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    expect(screen.getByTestId('demo-engine')).toHaveTextContent('Loading Quartz Headless');

    calls['switch'][0].resolve(FakeQuartzHost);
    await settle();
    expect(demo(container)).toHaveAttribute('data-demo-load', 'ready');
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'quartz');
    expect(screen.getByText('Quartz host')).toBeInTheDocument();
    expect(container.querySelector('app-switch-live-demo')).toBeNull();
  });

  it('retries once by itself, then shows the failure with the fallback named', async () => {
    const { container, calls, settle } = await renderLoading();
    TestBed.inject(BackendStore).set('quartz');
    await settle();

    calls['switch'][0].reject(chunkError());
    await settle();
    // The one automatic retry, never more.
    expect(calls['switch']).toHaveLength(2);
    expect(demo(container)).toHaveAttribute('data-demo-load', 'loading');

    calls['switch'][1].reject(chunkError());
    await settle();
    await settle();
    expect(calls['switch']).toHaveLength(2);
    expect(demo(container)).toHaveAttribute('data-demo-load', 'failed');
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    expect(screen.getByTestId('demo-engine')).toHaveTextContent(
      'Running on ng-primitives (Quartz Headless did not load)'
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Quartz Headless could not be loaded');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
    // The fallback is the real ng-primitives host, still working.
    expect(container.querySelector('app-switch-live-demo')).not.toBeNull();
  });

  it('recovers on Try again, and a repeated failure asks only once more', async () => {
    const user = userEvent.setup();
    const { container, calls, settle } = await renderLoading();
    TestBed.inject(BackendStore).set('quartz');
    await settle();
    calls['switch'][0].reject(chunkError());
    await settle();
    calls['switch'][1].reject(chunkError());
    await settle();
    await settle();

    // A manual retry that fails again: back to the failure, no automatic retry after it.
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await settle();
    expect(demo(container)).toHaveAttribute('data-demo-load', 'loading');
    expect(screen.queryByRole('alert')).toBeNull();
    calls['switch'][2].reject(chunkError());
    await settle();
    await settle();
    expect(calls['switch']).toHaveLength(3);
    expect(demo(container)).toHaveAttribute('data-demo-load', 'failed');

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await settle();
    calls['switch'][3].resolve(FakeQuartzHost);
    await settle();
    expect(demo(container)).toHaveAttribute('data-demo-load', 'ready');
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'quartz');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getAllByText('Quartz host')).toHaveLength(1);
  });

  it('ignores a host that arrives after the visitor went back to ng-primitives', async () => {
    const { container, calls, settle } = await renderLoading();
    const store = TestBed.inject(BackendStore);
    store.set('quartz');
    await settle();
    store.set('ng-primitives');
    await settle();

    calls['switch'][0].resolve(FakeQuartzHost);
    await settle();
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    expect(demo(container)).toHaveAttribute('data-demo-load', 'idle');
    expect(screen.queryByText('Quartz host')).toBeNull();

    // Loaded all the same: choosing Quartz again needs no second request.
    store.set('quartz');
    await settle();
    expect(calls['switch']).toHaveLength(1);
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'quartz');
  });

  it('ignores a failure that arrives after the visitor went back to ng-primitives', async () => {
    const { container, calls, settle } = await renderLoading();
    const store = TestBed.inject(BackendStore);
    store.set('quartz');
    await settle();
    store.set('ng-primitives');
    await settle();

    calls['switch'][0].reject(chunkError());
    await settle();
    await settle();
    // No retry for a request nobody wants any more, and no failure shown.
    expect(calls['switch']).toHaveLength(1);
    expect(demo(container)).toHaveAttribute('data-demo-load', 'idle');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('never lets the previous demo’s request replace the current one', async () => {
    const { container, calls, settle, fixture } = await renderLoading();
    TestBed.inject(BackendStore).set('quartz');
    await settle();

    fixture.componentInstance.name.set('other');
    fixture.componentInstance.host.set(BadgeDemo);
    await settle();
    calls['other'][0].resolve(OtherQuartzHost);
    await settle();
    expect(demo(container)).toHaveAttribute('data-demo', 'other');
    expect(screen.getByText('Other Quartz host')).toBeInTheDocument();

    // The first demo's request settles late, either way: nothing changes.
    calls['switch'][0].resolve(FakeQuartzHost);
    await settle();
    expect(screen.queryByText('Quartz host')).toBeNull();
    expect(screen.getByText('Other Quartz host')).toBeInTheDocument();
    expect(demo(container)).toHaveAttribute('data-demo-load', 'ready');
  });

  it('does nothing once destroyed: no update and no retry', async () => {
    const { container, calls, settle, fixture } = await renderLoading();
    TestBed.inject(BackendStore).set('quartz');
    await settle();

    fixture.componentInstance.shown.set(false);
    await settle();
    expect(demo(container)).toBeNull();

    calls['switch'][0].reject(chunkError());
    await settle();
    await settle();
    expect(calls['switch']).toHaveLength(1);
  });

  it('shares one request between demos of the same name', async () => {
    const { container, calls, settle, fixture } = await renderLoading();
    fixture.componentInstance.twice.set(true);
    await settle();
    TestBed.inject(BackendStore).set('quartz');
    await settle();
    expect(calls['switch']).toHaveLength(1);

    calls['switch'][0].resolve(FakeQuartzHost);
    await settle();
    const demos = container.querySelectorAll('app-backend-demo');
    expect(demos).toHaveLength(2);
    for (const element of demos) expect(element).toHaveAttribute('data-demo-engine', 'quartz');
    expect(screen.getAllByText('Quartz host')).toHaveLength(2);
  });

  it('never requests a host for a shared demo', async () => {
    const { container, calls, settle, fixture } = await renderLoading();
    fixture.componentInstance.name.set('badge');
    fixture.componentInstance.host.set(BadgeDemo);
    await settle();
    TestBed.inject(BackendStore).set('quartz');
    await settle();
    expect(calls['switch']).toHaveLength(0);
    expect(demo(container)).toHaveAttribute('data-demo-engine', 'shared');
    expect(demo(container)).toHaveAttribute('data-demo-requested', 'shared');
    expect(demo(container)).toHaveAttribute('data-demo-load', 'idle');
  });
});
