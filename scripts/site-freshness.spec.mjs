import { describe, expect, it } from 'vitest';
import { shouldRefresh, stalePackages } from './lib/site-freshness.mjs';

const latest = { '@voltui/components': '2.0.0', '@voltui/cli': '2.0.0', '@voltui/agent': '1.0.0' };

describe('site freshness', () => {
  it('is fresh when the site says what npm serves', () => {
    const stale = stalePackages(latest, latest);
    expect(stale).toEqual([]);
    expect(shouldRefresh({ published: false, stale, triggeringEvent: 'push' }).refresh).toBe(false);
  });

  it('refreshes a reconciliation run whose version the site never picked up', () => {
    const stale = stalePackages(latest, { ...latest, '@voltui/cli': '1.9.0' });
    expect(stale).toEqual([{ name: '@voltui/cli', latest: '2.0.0', advertised: '1.9.0' }]);
    for (const triggeringEvent of ['push', 'schedule', '']) {
      expect(shouldRefresh({ published: false, stale, triggeringEvent }).refresh).toBe(true);
    }
  });

  it('never dispatches again from a dispatched rebuild, so it cannot loop', () => {
    const stale = stalePackages(latest, {});
    expect(
      shouldRefresh({ published: false, stale, triggeringEvent: 'workflow_dispatch' }).refresh
    ).toBe(false);
  });

  it('always refreshes after a publication', () => {
    expect(
      shouldRefresh({ published: true, stale: [], triggeringEvent: 'workflow_dispatch' }).refresh
    ).toBe(true);
  });
});
