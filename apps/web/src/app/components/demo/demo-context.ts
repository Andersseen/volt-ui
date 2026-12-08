import { InjectionToken, inject } from '@angular/core';

/**
 * The engine-free owner of a demo whose inputs and outputs are bound from outside (a Doqs
 * playground). The owner declares them once and mounts a stage through `app-backend-demo`; the
 * stage, compiled once per headless backend, reads them here instead of redeclaring them.
 */
export const DEMO_CONTEXT = new InjectionToken<unknown>('volt-docs-demo-context');

export function injectDemoContext<T>(): T {
  return inject(DEMO_CONTEXT) as T;
}
