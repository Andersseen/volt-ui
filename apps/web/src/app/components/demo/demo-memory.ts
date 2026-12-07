import { DestroyRef, Injectable, inject, signal, type WritableSignal } from '@angular/core';

/**
 * Values a demo keeps while its host is swapped for the other backend's. Provided by
 * `app-backend-demo`, which outlives both hosts; without it (a demo rendered on its own, a unit
 * test) `preserved()` is a plain signal.
 */
@Injectable()
export class DemoMemory {
  private readonly values = new Map<string, unknown>();

  has(key: string): boolean {
    return this.values.has(key);
  }

  get<T>(key: string): T {
    return this.values.get(key) as T;
  }

  set(key: string, value: unknown): void {
    this.values.set(key, value);
  }

  /** Explicit reset: the next host starts from its own initial values. */
  clear(): void {
    this.values.clear();
  }
}

/**
 * A signal whose last value survives a backend switch. Use it for plain data a visitor entered
 * (a checked box, a slider value, the selected tab). Never for the open state of an overlay: an
 * overlay must close with the engine that opened it, and reopening it in the other one would move
 * focus without a user action.
 */
export function preserved<T>(key: string, initial: T): WritableSignal<T> {
  const memory = inject(DemoMemory, { optional: true });
  const value = signal<T>(memory?.has(key) ? memory.get<T>(key) : initial);
  if (memory) inject(DestroyRef).onDestroy(() => memory.set(key, value()));
  return value;
}
