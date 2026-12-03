/**
 * Release decision logic, with every side effect injected so it can be tested against a mocked
 * npm registry and a mocked GitHub interface (see scripts/release.spec.mjs).
 *
 * The rules, in one place:
 *   - the registry is the only source of truth for "is this version published"; a network, auth
 *     or server error is an ERROR, never "unpublished";
 *   - a published version is immutable: it is never republished, only reconciled with GitHub;
 *   - a version lower than what npm already has is refused (no downgrades);
 *   - npm is published first and VERIFIED before any GitHub Release mentions it;
 *   - the first publish failure halts the run so a partial release is never made worse.
 */

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseSemver(version) {
  const match = SEMVER.exec(version ?? '');
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };
}

/** Semver precedence: -1, 0 or 1. Throws on input that is not a version. */
export function compareSemver(a, b) {
  const x = parseSemver(a);
  const y = parseSemver(b);
  if (!x || !y) throw new Error(`Cannot compare "${a}" with "${b}": not semver`);
  for (const key of ['major', 'minor', 'patch']) {
    if (x[key] !== y[key]) return x[key] < y[key] ? -1 : 1;
  }
  if (!x.prerelease.length || !y.prerelease.length) {
    return x.prerelease.length === y.prerelease.length ? 0 : x.prerelease.length ? -1 : 1;
  }
  for (let i = 0; i < Math.max(x.prerelease.length, y.prerelease.length); i++) {
    const p = x.prerelease[i];
    const q = y.prerelease[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    if (p === q) continue;
    const pn = /^\d+$/.test(p);
    const qn = /^\d+$/.test(q);
    if (pn && qn) return Number(p) < Number(q) ? -1 : 1;
    if (pn !== qn) return pn ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}

/** A registry answer we could not trust: network failure, auth rejection, 5xx, malformed body. */
export class RegistryError extends Error {
  constructor(message, { status } = {}) {
    super(message);
    this.name = 'RegistryError';
    this.status = status;
  }
}

/**
 * Reads a package's published state from the npm registry.
 *
 * Returns `{ exists: false }` ONLY for an HTTP 404 on the package document. Everything else that
 * is not a clean 200 throws RegistryError: a 401/403/429/5xx or a dropped connection says nothing
 * about whether the version exists.
 */
export async function fetchPackument(
  name,
  {
    fetchImpl = fetch,
    registry = 'https://registry.npmjs.org',
    attempts = 3,
    sleep = ms => new Promise(r => setTimeout(r, ms)),
  } = {}
) {
  const url = `${registry.replace(/\/$/, '')}/${name.replace('/', '%2f')}`;
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    // Only transient trouble (network, 429, 5xx) is retried; a definite answer is never retried.
    let transient = false;
    try {
      const response = await fetchImpl(url, {
        headers: { accept: 'application/vnd.npm.install-v1+json' },
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 404) return { exists: false, versions: [], distTags: {} };
      if (response.status >= 500 || response.status === 429) {
        transient = true;
        throw new RegistryError(`registry answered ${response.status} for ${name}`, {
          status: response.status,
        });
      }
      if (!response.ok) {
        throw new RegistryError(`registry answered ${response.status} for ${name}`, {
          status: response.status,
        });
      }
      let body;
      try {
        body = await response.json();
      } catch {
        throw new RegistryError(`registry returned unreadable JSON for ${name}`);
      }
      if (body?.name !== name || !body.versions || typeof body.versions !== 'object') {
        throw new RegistryError(`registry document for ${name} is not the expected package`);
      }
      return {
        exists: true,
        versions: Object.keys(body.versions),
        distTags: body['dist-tags'] ?? {},
      };
    } catch (error) {
      if (error instanceof RegistryError) {
        lastError = error;
      } else {
        transient = true; // fetch rejected: DNS, reset, timeout
        lastError = new RegistryError(`registry unreachable for ${name}: ${error.message}`);
      }
      if (!transient) throw lastError;
    }
    if (attempt < attempts) await sleep(1000 * attempt);
  }
  throw lastError;
}

/** A 40-hex git commit id, or null. */
const asCommit = value =>
  typeof value === 'string' && /^[0-9a-f]{40}$/i.test(value) ? value.toLowerCase() : null;

/**
 * The source commit an SLSA provenance bundle (npm attestations) says it was built from, or null.
 * Accepts the v1 predicate (`buildDefinition.resolvedDependencies[].digest.gitCommit`) and the v0.2
 * one (`materials[].digest.sha1`).
 */
export function provenanceCommit(attestations) {
  for (const entry of attestations?.attestations ?? []) {
    if (!/slsa\.dev\/provenance/.test(entry?.predicateType ?? '')) continue;
    try {
      const payload = entry.bundle?.dsseEnvelope?.payload;
      const statement = JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));
      const predicate = statement.predicate ?? {};
      const deps = predicate.buildDefinition?.resolvedDependencies ?? predicate.materials ?? [];
      for (const dep of deps) {
        const commit = asCommit(dep?.digest?.gitCommit ?? dep?.digest?.sha1);
        if (commit) return commit;
      }
    } catch {
      // An unreadable bundle is no evidence; the caller decides what that means.
    }
  }
  return null;
}

/**
 * What the registry itself says about one published version: the commit npm recorded when it was
 * published (`gitHead`), the tarball integrity, and, when the version carries provenance, the commit
 * the signed attestation names. This is the publication evidence a missing GitHub Release is
 * reconciled with; the commit that first *introduced* a version number in the source is not, because
 * a version can stay pending while more work is merged on top of it.
 *
 * Throws RegistryError when the registry cannot answer; a version without `gitHead` or provenance
 * returns nulls rather than a guess.
 */
export async function fetchVersionEvidence(
  name,
  version,
  { fetchImpl = fetch, registry = 'https://registry.npmjs.org' } = {}
) {
  const base = registry.replace(/\/$/, '');
  const encoded = name.replace('/', '%2f');
  let response;
  try {
    response = await fetchImpl(`${base}/${encoded}/${encodeURIComponent(version)}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    throw new RegistryError(`registry unreachable for ${name}@${version}: ${error.message}`);
  }
  if (!response.ok) {
    throw new RegistryError(`registry answered ${response.status} for ${name}@${version}`, {
      status: response.status,
    });
  }
  const doc = await response.json().catch(() => null);
  if (doc?.name !== name || doc?.version !== version) {
    throw new RegistryError(`registry document for ${name}@${version} is not the expected version`);
  }
  let provenance = null;
  if (doc.dist?.attestations?.url) {
    try {
      const att = await fetchImpl(doc.dist.attestations.url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(15_000),
      });
      provenance = att.ok ? provenanceCommit(await att.json()) : null;
    } catch {
      provenance = null;
    }
  }
  return {
    gitHead: asCommit(doc.gitHead),
    provenanceCommit: provenance,
    hasProvenance: Boolean(doc.dist?.attestations?.url),
    integrity: doc.dist?.integrity ?? null,
    tarball: doc.dist?.tarball ?? null,
  };
}

/** The claims npm matches against a Trusted Publisher, from a GitHub OIDC token (never the token). */
export function oidcClaims(idToken) {
  try {
    const payload = JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url').toString('utf8'));
    const keys = [
      'repository',
      'workflow_ref',
      'job_workflow_ref',
      'event_name',
      'ref',
      'environment',
    ];
    return Object.fromEntries(keys.filter(key => payload[key]).map(key => [key, payload[key]]));
  } catch {
    return {};
  }
}

/**
 * Proves, before anything is published, that npm will accept this job as the package's Trusted
 * Publisher, by doing the same OIDC exchange `npm publish` does.
 *
 * Why: npm (11.x, lib/utils/oidc.js) never fails on a rejected exchange. It writes the reason to
 * its verbose log, carries on without a credential, and the PUT comes back as a bare
 * `E404 Not Found`. Every release from 1.4.0 on failed that way with no hint of the cause.
 *
 * Off GitHub Actions it does nothing: a local `npm publish` uses the developer's own login.
 * Throws an Error whose message says what npm answered and which identity it was shown.
 */
export async function checkTrustedPublishing(
  name,
  { env = process.env, fetchImpl = fetch, registry = 'https://registry.npmjs.org' } = {}
) {
  if (env.GITHUB_ACTIONS !== 'true') return { checked: false };
  const { ACTIONS_ID_TOKEN_REQUEST_URL: requestUrl, ACTIONS_ID_TOKEN_REQUEST_TOKEN: bearer } = env;
  if (!requestUrl || !bearer) {
    throw new Error(
      'no OIDC identity in this job: it needs `permissions: id-token: write` (npm Trusted Publishing)'
    );
  }

  const url = new URL(requestUrl);
  url.searchParams.set('audience', `npm:${new URL(registry).hostname}`);
  const idResponse = await fetchImpl(url.href, {
    headers: { accept: 'application/json', authorization: `Bearer ${bearer}` },
    signal: AbortSignal.timeout(15_000),
  });
  const idToken = idResponse.ok ? (await idResponse.json())?.value : undefined;
  if (!idToken) {
    throw new Error(`GitHub did not issue an OIDC token (HTTP ${idResponse.status})`);
  }

  const exchange = `${registry.replace(/\/$/, '')}/-/npm/v1/oidc/token/exchange/package/${name.replace('/', '%2f')}`;
  const response = await fetchImpl(exchange, {
    method: 'POST',
    headers: { accept: 'application/json', authorization: `Bearer ${idToken}` },
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.json().catch(() => null);
  if (response.ok && body?.token) return { checked: true };

  const claims = Object.entries(oidcClaims(idToken))
    .map(([key, value]) => `${key}=${value}`)
    .join(', ');
  // A 404 from the exchange means npm found no trusted publisher for this package that matches the
  // job (or one that may not publish): the repository code cannot fix that, the package owner can.
  const hint =
    response.status === 404
      ? ' npm found no usable Trusted Publisher for this package and job. Owner checks (RELEASING.md, "Trusted Publishing recovery"): ' +
        `\`npm trust list ${name}\` shows the configuration; the workflow file must be "release.yml" in Andersseen/volt-ui with no environment; ` +
        'it must allow `npm publish` (configurations created after 2026-09-03 allow only `npm stage publish` unless publish is ticked); ' +
        'and a new configuration expires if its first publish does not happen within 2 days — delete it and create it again.'
      : '';
  throw new Error(
    `npm refused this job as Trusted Publisher of ${name} (HTTP ${response.status}` +
      `${body?.message ? `: ${body.message}` : ''}). npm was shown: ${claims || 'no readable claims'}. ` +
      `Check https://www.npmjs.com/package/${name}/access → Trusted Publisher (RELEASING.md, "One-time setup").${hint}`
  );
}

/** Highest version by semver precedence (prereleases included), or null. */
export function highestVersion(versions) {
  return (
    versions
      .filter(v => parseSemver(v))
      .sort(compareSemver)
      .at(-1) ?? null
  );
}

/**
 * What should happen to one package?
 *   publish    - version absent from npm and not a downgrade
 *   reconcile  - version already on npm: never republish, only make sure GitHub agrees
 *   refuse     - cannot be released safely (downgrade, prerelease, malformed, wrong name)
 */
export function planPackage({ pkg, manifest, packument }) {
  if (manifest.name !== pkg.name) {
    return {
      action: 'refuse',
      reason: `${pkg.versionFile} is named ${manifest.name}, expected ${pkg.name}`,
    };
  }
  const version = manifest.version;
  const parsed = parseSemver(version);
  if (!parsed) return { action: 'refuse', reason: `"${version}" is not a valid semver version` };
  if (packument.versions.includes(version)) return { action: 'reconcile', version };
  if (parsed.prerelease.length) {
    return {
      action: 'refuse',
      reason: `${version} is a prerelease; npm would tag it "latest". Prereleases are not released by this script`,
    };
  }
  const highest = highestVersion(packument.versions);
  if (highest && compareSemver(version, highest) < 0) {
    return {
      action: 'refuse',
      reason: `${version} is lower than ${highest}, which npm already has: a version rollback is not allowed`,
    };
  }
  return { action: 'publish', version, previous: packument.distTags.latest ?? highest };
}

export const tagFor = (pkg, version) => `${pkg.tagPrefix}-v${version}`;

/**
 * Which commit a GitHub tag/Release for a published version must point at, from evidence only.
 *
 *   publishedNow  this run published the version from `sha`: the release goes to `sha`, unless npm
 *                 recorded a different source commit (then something else was published; refuse).
 *   otherwise     the version was published earlier. Its tag goes where the publication evidence
 *                 says — npm's `gitHead`, the provenance commit, an existing git tag — and only when
 *                 every piece of evidence agrees and the commit is in this repository's history.
 *
 * Never the commit that first introduced the version number: a version can stay unpublished while
 * more changes are merged, and the artifact npm holds was built from wherever it was published.
 * Returns `{ target, evidence: [...] }` or `{ unresolved: reason }`.
 */
export function resolveReleaseTarget({
  publishedNow,
  sha,
  evidence = {},
  tagCommit = null,
  inHistory,
}) {
  const named = [
    ['npm gitHead', evidence.gitHead],
    ['npm provenance', evidence.provenanceCommit],
    ['existing git tag', tagCommit],
  ].filter(([, commit]) => commit);
  const commits = [...new Set(named.map(([, commit]) => commit))];
  const describe = () =>
    named.map(([source, commit]) => `${source} ${commit.slice(0, 8)}`).join(', ');

  if (commits.length > 1) {
    return { unresolved: `publication evidence disagrees (${describe()}); not choosing one` };
  }
  if (publishedNow) {
    if (commits.length && commits[0] !== sha) {
      return {
        unresolved: `this run published from ${sha.slice(0, 8)} but ${describe()}; not tagging either`,
      };
    }
    return { target: sha, evidence: named.map(([source]) => source).concat('this run') };
  }
  if (!commits.length) {
    return {
      unresolved:
        'npm records no source commit for this version (no gitHead, no provenance, no tag); ' +
        'not guessing a tag target — create the release by hand from the known publishing commit',
    };
  }
  if (inHistory && !inHistory(commits[0])) {
    return {
      unresolved: `${describe()} is not in this repository's history; not tagging a commit that cannot be checked`,
    };
  }
  return { target: commits[0], evidence: named.map(([source]) => source) };
}

/** What npm says when it has accepted a tarball that the registry does not serve yet. */
export const PROCESSING = /being processed/i;

/** How long a version npm is still processing is waited for. */
export const PROCESSING_TIMEOUT_MS = 10 * 60_000;

/** Waits between those checks: 5s, 10s, 20s, 40s, then every minute, adding up to the timeout. */
export function processingDelays(timeout = PROCESSING_TIMEOUT_MS) {
  const delays = [];
  for (let next = 5_000, total = 0; total < timeout; next = Math.min(next * 2, 60_000)) {
    const delay = Math.min(next, timeout - total);
    delays.push(delay);
    total += delay;
  }
  return delays;
}

/**
 * Runs the release. Never throws for expected failures: everything lands in the returned report.
 *
 * deps:
 *   packages, readManifest(file), registry.fetchPackument(name),
 *   publisher.publish(pkg) (may resolve `{ output }` or reject with `error.output`: what npm printed),
 *   registry.hasVersion?(name, version) (`npm view`; polled while npm is still processing),
 *   publisher.preflight?(pkg) (throws when publishing cannot succeed; nothing is published then),
 *   registry.fetchVersionEvidence?(name, version) (npm gitHead / provenance / integrity),
 *   github.releaseExists(tag) / github.createRelease({tag,title,pkg,version,target}) /
 *   github.tagCommit?(tag) / github.inHistory?(commit), sha, dryRun, log, sleep
 *
 * Packages may declare `dependsOn: [name]`. A package refused before anything was attempted (an
 * invalid manifest, a rejected Trusted Publisher) blocks only the packages that depend on it, so an
 * independent package can still be released. A failure *during* a publish, or a registry error,
 * halts everything after it: the state is not known well enough to continue.
 */
export async function runRelease(deps) {
  const {
    packages,
    readManifest,
    registry,
    publisher,
    github,
    sha,
    dryRun = false,
    log = () => {},
    sleep = ms => new Promise(r => setTimeout(r, ms)),
    verifyAttempts = 5,
  } = deps;

  const results = [];
  let halted = null;
  /** Packages that did not reach npm in this run, so nothing that depends on them may go first. */
  const blocked = new Set();

  for (const pkg of packages) {
    const entry = { name: pkg.name, status: 'pending' };
    results.push(entry);

    if (halted) {
      Object.assign(entry, { status: 'not-attempted', detail: `halted after ${halted}` });
      continue;
    }
    const waitingFor = (pkg.dependsOn ?? []).filter(dep => blocked.has(dep));
    if (waitingFor.length) {
      blocked.add(pkg.name);
      Object.assign(entry, {
        status: 'not-attempted',
        detail: `depends on ${waitingFor.join(', ')}, which was not released in this run`,
      });
      continue;
    }

    let manifest;
    let packument;
    try {
      manifest = readManifest(pkg.versionFile);
      entry.version = manifest.version;
      packument = await registry.fetchPackument(pkg.name);
    } catch (error) {
      Object.assign(entry, { status: 'error', detail: error.message });
      halted = pkg.name;
      continue;
    }

    const plan = planPackage({ pkg, manifest, packument });

    if (plan.action === 'refuse') {
      Object.assign(entry, { status: 'refused', detail: plan.reason });
      blocked.add(pkg.name);
      continue;
    }

    const version = manifest.version;
    const tag = tagFor(pkg, version);
    let publishedNow = false;

    if (plan.action === 'publish') {
      log(`▲ ${pkg.name}@${version}: not on npm (latest: ${plan.previous ?? 'nothing'})`);
      if (dryRun) {
        Object.assign(entry, {
          status: 'would-publish',
          detail: `would publish, then release ${tag}`,
        });
        continue;
      }
      // A rejected Trusted Publisher is reported as such, before anything is attempted. Nothing
      // reached npm, so only the packages that depend on this one have to wait.
      if (publisher.preflight) {
        try {
          await publisher.preflight(pkg);
        } catch (error) {
          Object.assign(entry, {
            status: 'publish-failed',
            detail: `not published: ${error.message}`,
          });
          blocked.add(pkg.name);
          continue;
        }
      }

      let publishError = null;
      let output = '';
      try {
        output = (await publisher.publish(pkg, version))?.output ?? '';
      } catch (error) {
        output = error.output ?? '';
        publishError = error;
      }

      // The publish command's exit code is not the verdict: ask the registry.
      let verified = false;
      let verifyError = null;
      // npm that says it is still processing the upload gets minutes, not seconds.
      const processing = PROCESSING.test(`${output}\n${publishError?.message ?? ''}`);
      const delays = processing
        ? processingDelays()
        : Array.from({ length: verifyAttempts - 1 }, (_, i) => 2000 * (i + 1));
      if (processing) log(`  npm is still processing ${version}: waiting up to 10 minutes`);
      for (let attempt = 0; attempt <= delays.length && !verified; attempt++) {
        if (attempt > 0) await sleep(delays[attempt - 1]);
        try {
          verified =
            processing && registry.hasVersion
              ? await registry.hasVersion(pkg.name, version)
              : (await registry.fetchPackument(pkg.name)).versions.includes(version);
          verifyError = null;
        } catch (error) {
          verifyError = error;
        }
      }

      if (!verified) {
        const waited = processing ? ' (npm was still processing it after 10 minutes)' : '';
        const why = publishError
          ? `publish failed: ${publishError.message}`
          : verifyError
            ? `could not verify the publication: ${verifyError.message}`
            : 'publish reported success but the version is not on the registry';
        Object.assign(entry, { status: 'publish-failed', detail: `${why}${waited}` });
        halted = pkg.name;
        continue;
      }
      publishedNow = true;
    } else {
      log(`✓ ${pkg.name}@${version} already on npm — never republished`);
    }

    // npm is verified from here on. Only now may GitHub say anything about this version.
    let exists;
    try {
      exists = await github.releaseExists(tag);
    } catch (error) {
      if (dryRun) {
        Object.assign(entry, {
          status: 'on-npm',
          detail: `GitHub release state unknown (${error.message})`,
        });
        continue;
      }
      Object.assign(entry, {
        status: publishedNow ? 'published-release-failed' : 'release-failed',
        detail: `could not read GitHub release ${tag}: ${error.message}`,
      });
      continue;
    }

    if (exists) {
      Object.assign(entry, { status: publishedNow ? 'published' : 'up-to-date', tag });
      continue;
    }

    // Missing release. Its target comes from publication evidence (resolveReleaseTarget), never
    // from the commit that first carried the version number.
    let evidence = {};
    let tagCommit = null;
    try {
      if (registry.fetchVersionEvidence) {
        evidence = await registry.fetchVersionEvidence(pkg.name, version);
      }
      if (github.tagCommit) tagCommit = await github.tagCommit(tag);
    } catch (error) {
      Object.assign(entry, {
        status: publishedNow ? 'published-release-failed' : 'release-unresolved',
        detail: `could not read the publication evidence for ${version}: ${error.message}`,
      });
      continue;
    }
    entry.identity = {
      gitHead: evidence.gitHead ?? null,
      provenance: evidence.hasProvenance ?? false,
      integrity: evidence.integrity ?? null,
    };
    const resolved = resolveReleaseTarget({
      publishedNow,
      sha,
      evidence,
      tagCommit,
      inHistory: github.inHistory,
    });
    if (resolved.unresolved) {
      Object.assign(entry, {
        status: publishedNow ? 'published-release-failed' : 'release-unresolved',
        detail: resolved.unresolved,
      });
      continue;
    }
    const target = resolved.target;

    if (dryRun) {
      Object.assign(entry, {
        status: 'would-reconcile',
        detail: `on npm without GitHub release ${tag}; would create it at ${target.slice(0, 8)} (${resolved.evidence.join(' + ')})`,
      });
      continue;
    }

    try {
      await github.createRelease({ tag, title: `${pkg.name} v${version}`, target, pkg, version });
      Object.assign(entry, { status: publishedNow ? 'published' : 'reconciled', tag });
    } catch (error) {
      Object.assign(entry, {
        status: publishedNow ? 'published-release-failed' : 'release-failed',
        detail: `GitHub release ${tag} failed: ${error.message}`,
      });
    }
  }

  const bad = new Set([
    'error',
    'refused',
    'publish-failed',
    'release-failed',
    'release-unresolved',
    'published-release-failed',
    'not-attempted',
  ]);
  return {
    results,
    ok: !results.some(r => bad.has(r.status)),
    /** Versions this run put on npm; a website refresh is only needed when this is non-empty. */
    published: results.filter(
      r => r.status === 'published' || r.status === 'published-release-failed'
    ),
    halted,
    blocked: [...blocked],
  };
}
