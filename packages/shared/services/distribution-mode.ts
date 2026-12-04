import { Injectable, signal } from '@angular/core';
import type { DistributionMode } from '../lib/distribution';
import { readChoice, writeChoice } from './backend-choice';

export const MODE_PARAM = 'mode';
export const MODE_KEY = 'volt-distribution';

/**
 * The distribution mode a visitor picked (npm package or CLI copy), shared by every code panel of
 * both sites, so a choice made on one component, block or pattern page holds on the next page and
 * for a composition's supporting files.
 *
 * The server always renders package mode, so SSR output and hydration never depend on a stored
 * preference; `restore()` applies a `?mode=` link or the stored choice after hydration.
 */
@Injectable({ providedIn: 'root' })
export class DistributionModeStore {
  private readonly current = signal<DistributionMode>('package');
  readonly mode = this.current.asReadonly();

  set(mode: DistributionMode): void {
    this.current.set(mode);
    writeChoice(MODE_KEY, mode);
  }

  private restored = false;

  /**
   * Browser only (call from `afterNextRender`). Applies once: a `?…=` still in the address bar must
   * not undo a later click when another component asks again.
   */
  restore(): void {
    if (this.restored) return;
    this.restored = true;
    const value = readChoice(MODE_PARAM, MODE_KEY);
    if (value === 'package' || value === 'copy') this.set(value);
  }
}
