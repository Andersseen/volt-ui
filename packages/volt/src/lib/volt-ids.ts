import { inject, Injectable } from '@angular/core';

/*
 * Application-scoped source for the ids Volt components generate when the consumer gives none.
 *
 * A module-level counter lives as long as the JavaScript realm. On a server that is every request
 * the process ever renders, so the same page came out as `volt-checkbox-58` on one request and
 * `volt-checkbox-3` on the next, and never matched the browser's own count during hydration. This
 * service is created once per Angular application — per server request, per browser tab — so the
 * server and the client count the same components in the same order and produce the same ids.
 */
@Injectable({ providedIn: 'root' })
export class VoltIdSource {
  private readonly counts = new Map<string, number>();

  next(prefix: string): string {
    const count = (this.counts.get(prefix) ?? 0) + 1;
    this.counts.set(prefix, count);
    return `${prefix}-${count}`;
  }
}

/** A generated id unique within the current application. Call from an injection context. */
export function injectVoltId(prefix: string): string {
  return inject(VoltIdSource).next(prefix);
}

const realmCounts = new Map<string, number>();

/**
 * `prefix-0`, `prefix-1`, … counted per prefix for the lifetime of the JavaScript realm. It is the
 * exact algorithm of `uniqueId` from `ng-primitives/utils`, which `volt-table-caption` used for its
 * default id; owning it keeps that id unchanged while the table stays free of any headless engine
 * (it is shared by the ng-primitives and Quartz entry points). New code should prefer
 * `injectVoltId`, whose count is scoped to the application.
 */
export function uniqueId(prefix: string): string {
  const count = realmCounts.get(prefix) ?? 0;
  realmCounts.set(prefix, count + 1);
  return `${prefix}-${count}`;
}
