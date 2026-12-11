import { Injectable, InjectionToken, inject, type Type } from '@angular/core';
import { QUARTZ_DEMOS } from '../../demos/quartz/index.generated';

export type QuartzHostImport = () => Promise<Type<unknown>>;
export type QuartzDemoRegistry = Readonly<Record<string, QuartzHostImport | undefined>>;

/** The lazy Quartz host of every demo. A token so a test can supply imports that fail or wait. */
export const QUARTZ_DEMO_REGISTRY = new InjectionToken<QuartzDemoRegistry>('QUARTZ_DEMO_REGISTRY', {
  providedIn: 'root',
  factory: () => QUARTZ_DEMOS,
});

/** How long the one automatic retry waits after a failed request. A token so a test need not wait. */
export const QUARTZ_RETRY_DELAY_MS = new InjectionToken<number>('QUARTZ_RETRY_DELAY_MS', {
  providedIn: 'root',
  factory: () => 1500,
});

/**
 * Loads each demo's Quartz host at most once at a time. Demos of the same name on one page share
 * the request in flight and, once it has resolved, the host. A failed request is forgotten so a
 * later `load()` starts a new one; whether that fetches the chunk again is the browser's call (a
 * browser may keep a failed module import failed until the page reloads), which is why the demo
 * also offers a reload.
 */
@Injectable({ providedIn: 'root' })
export class QuartzHostLoader {
  private readonly registry = inject(QUARTZ_DEMO_REGISTRY);
  private readonly hosts = new Map<string, Type<unknown>>();
  private readonly pending = new Map<string, Promise<Type<unknown>>>();

  /** Whether the demo has a Quartz twin at all (an engine-free demo has none). */
  has(name: string): boolean {
    return typeof this.registry[name] === 'function';
  }

  /** The host, if it has already loaded. */
  loaded(name: string): Type<unknown> | undefined {
    return this.hosts.get(name);
  }

  load(name: string): Promise<Type<unknown>> {
    const host = this.hosts.get(name);
    if (host) return Promise.resolve(host);
    const inFlight = this.pending.get(name);
    if (inFlight) return inFlight;
    const importHost = this.registry[name];
    if (!importHost) return Promise.reject(new Error(`No Quartz host for the "${name}" demo.`));
    const request = importHost().then(
      loaded => {
        this.pending.delete(name);
        this.hosts.set(name, loaded);
        return loaded;
      },
      (error: unknown) => {
        this.pending.delete(name);
        throw error;
      }
    );
    this.pending.set(name, request);
    return request;
  }
}
