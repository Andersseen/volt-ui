import { Injectable } from '@angular/core';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

/**
 * Demonstration data for the admin starter, and the one service the pages read it through.
 *
 * Everything here is deterministic placeholder data: fixed figures, fictional workspace members
 * with initials instead of photographs, and no network. Replace `AdminDataSource` with your own
 * implementation (an HTTP client, a store, a resolver) — the pages only call `loadOverview()`.
 */
export interface Kpi {
  readonly label: string;
  readonly value: string;
  readonly change: string;
  readonly trend: 'up' | 'down';
}

export interface Activity {
  readonly id: string;
  readonly who: string;
  readonly initials: string;
  readonly what: string;
  readonly when: string;
}

export interface Overview {
  readonly kpis: readonly Kpi[];
  readonly activity: readonly Activity[];
}

/** `ok` returns data, `empty` a workspace with no activity yet, `error` a failed request. */
export type DemoScenario = 'ok' | 'empty' | 'error';

export const DEMO_OVERVIEW: Overview = {
  kpis: [
    { label: 'Revenue', value: '$48,210', change: '+12.4% this month', trend: 'up' },
    { label: 'Active projects', value: '36', change: '+3 this month', trend: 'up' },
    { label: 'Open invoices', value: '14', change: '−2 this month', trend: 'down' },
    { label: 'Response time', value: '1.8 h', change: '−0.4 h this month', trend: 'up' },
  ],
  activity: [
    { id: 'a1', who: 'Mara Quinn', initials: 'MQ', what: 'paid invoice INV-1043', when: '2 h ago' },
    { id: 'a2', who: 'Theo Park', initials: 'TP', what: 'created project Atlas', when: '5 h ago' },
    {
      id: 'a3',
      who: 'Ines Duarte',
      initials: 'ID',
      what: 'invited two teammates',
      when: 'Yesterday',
    },
    {
      id: 'a4',
      who: 'Ravi Shah',
      initials: 'RS',
      what: 'changed the billing email',
      when: 'Monday',
    },
  ],
};

/**
 * Connect your backend here. The starter ships a fake that resolves after a short delay so the
 * loading state is visible; `scenario` lets the dashboard show its empty and error states.
 */
@Injectable({ providedIn: 'root' })
export class AdminDataSource {
  loadOverview(scenario: DemoScenario = 'ok', delayMs = 400): Promise<Overview> {
    return new Promise((resolve, reject) =>
      setTimeout(() => {
        if (scenario === 'error') reject(new Error('The overview could not be loaded.'));
        else resolve(scenario === 'empty' ? { ...DEMO_OVERVIEW, activity: [] } : DEMO_OVERVIEW);
      }, delayMs)
    );
  }
}
