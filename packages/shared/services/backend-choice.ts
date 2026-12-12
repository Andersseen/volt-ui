import { Injectable, signal } from '@angular/core';
import type { HeadlessBackend } from '../lib/backend-source';

export { copySourceFor, packageSourceFor, type HeadlessBackend } from '../lib/backend-source';

export const BACKEND_PARAM = 'backend';
export const BACKEND_KEY = 'volt-backend';

export const isBackend = (value: unknown): value is HeadlessBackend =>
  value === 'ng-primitives' || value === 'quartz';

/**
 * The headless backend a visitor picked, shared like the distribution mode. The server always
 * renders the default; `restore()` applies a `?backend=` link or the stored choice after hydration.
 */
@Injectable({ providedIn: 'root' })
export class BackendStore {
  private readonly current = signal<HeadlessBackend>('ng-primitives');
  readonly backend = this.current.asReadonly();

  set(backend: HeadlessBackend): void {
    this.current.set(backend);
    writeChoice(BACKEND_KEY, backend);
  }

  private restored = false;

  /**
   * Browser only (call from `afterNextRender`). Applies once: a `?…=` still in the address bar must
   * not undo a later click when another component asks again.
   */
  restore(): void {
    if (this.restored) return;
    this.restored = true;
    const value = readChoice(BACKEND_PARAM, BACKEND_KEY);
    if (isBackend(value)) this.set(value);
  }
}

/** A valid-or-not value from the URL, else from storage. Storage may be blocked: then null. */
export function readChoice(param: string, key: string): string | null {
  if (typeof window === 'undefined') return null;
  const fromUrl = new URLSearchParams(window.location.search).get(param);
  if (fromUrl) return fromUrl;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeChoice(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // A blocked storage only loses persistence.
  }
}
