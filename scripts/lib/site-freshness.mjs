/**
 * Does the deployed site still say what npm serves? A release run that only reconciles an
 * already-published version publishes nothing, so "did this run publish?" cannot answer that.
 */
export const PACKAGES = ['@voltui/components', '@voltui/cli', '@voltui/agent'];

/** Packages whose npm `latest` differs from what the deployed MCP server says is published. */
export function stalePackages(latest, advertised) {
  return PACKAGES.filter(name => latest[name] && advertised[name] !== latest[name]).map(name => ({
    name,
    latest: latest[name],
    advertised: advertised[name] ?? null,
  }));
}

/**
 * Whether to rebuild and redeploy. `triggeringEvent` is the event of the CI run that started this
 * Release run (empty for a manual Release). A CI run that was itself dispatched is already a
 * rebuild: dispatching again from it would loop for as long as the site stayed stale.
 */
export function shouldRefresh({ published, stale, triggeringEvent }) {
  if (published) return { refresh: true, reason: 'this run published a package' };
  if (!stale.length) return { refresh: false, reason: 'the site already says what npm serves' };
  const list = stale.map(s => `${s.name} ${s.advertised ?? 'unknown'} → ${s.latest}`).join(', ');
  if (triggeringEvent === 'workflow_dispatch') {
    return {
      refresh: false,
      reason: `still stale after a dispatched rebuild (${list}); not dispatching again`,
    };
  }
  return { refresh: true, reason: `the site is stale: ${list}` };
}
