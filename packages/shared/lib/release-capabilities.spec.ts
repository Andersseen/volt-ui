import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  RELEASE_CAPABILITIES,
  capabilityById,
  capabilityStatus,
  compareVersions,
  type PackageName,
  type PackageRelease,
} from './release-capabilities';
import { RELEASES } from './release-availability.generated';
import { VOLT_NAMES } from './volt-names.generated';
import {
  PUBLISHED_COMMAND_EXCEPTIONS,
  PUBLISHED_COMPOSITION_EXCEPTIONS,
} from './published-exceptions';

const SOURCE: Record<PackageName, string> = {
  '@voltui/components': JSON.parse(readFileSync('packages/volt/package.json', 'utf8')).version,
  '@voltui/cli': JSON.parse(readFileSync('cli/package.json', 'utf8')).version,
  '@voltui/agent': JSON.parse(readFileSync('cli/agent/package.json', 'utf8')).version,
};

describe('release capabilities', () => {
  it('ids are unique and every one ships in the next release at the latest', () => {
    const ids = RELEASE_CAPABILITIES.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of RELEASE_CAPABILITIES) {
      // Manifests are bumped by the maintainer when releasing, so merged work can wait under the
      // current number: a capability may name the next minor at most. Anything further would
      // describe work no release in sight ships. `pnpm check:published` proves each claim.
      const [major, minor] = SOURCE[c.package].split('.').map(Number);
      expect(compareVersions(c.since, `${major}.${minor + 1}.0`), c.id).toBeLessThanOrEqual(0);
    }
  });

  it('name only real exports and component folders', () => {
    const folders = new Set(Object.values(VOLT_NAMES.exportOwners));
    for (const c of RELEASE_CAPABILITIES) {
      if (c.probe.kind === 'package-exports') {
        for (const name of c.probe.names)
          expect(VOLT_NAMES.exportOwners[name], `${c.id} ${name}`).toBeDefined();
      }
      for (const folder of c.components ?? [])
        expect(folders.has(folder), `${c.id} ${folder}`).toBe(true);
    }
  });

  it('the generated release file carries the source versions of this commit', () => {
    for (const [name, version] of Object.entries(SOURCE)) {
      expect(RELEASES[name as PackageName].source, name).toBe(version);
    }
  });

  it('status comes from the published (or installed) version, never from the source', () => {
    const diff = capabilityById('cli.diff');
    const releases = (published: string | null) =>
      ({
        '@voltui/components': { source: '9.9.9', published },
        '@voltui/cli': { source: '9.9.9', published },
        '@voltui/agent': { source: '9.9.9', published },
      }) satisfies Record<PackageName, PackageRelease>;
    expect(capabilityStatus(diff, releases('1.3.3'))).toBe('unreleased');
    expect(capabilityStatus(diff, releases('1.4.0'))).toBe('available');
    expect(capabilityStatus(diff, releases(null))).toBe('unknown');
    expect(capabilityStatus(diff, releases('1.3.3'), '1.4.2')).toBe('available');
    expect(() => capabilityById('nope')).toThrow(/Unknown release capability/);
  });

  it('published exceptions point at known capabilities', () => {
    for (const e of [...PUBLISHED_COMMAND_EXCEPTIONS, ...PUBLISHED_COMPOSITION_EXCEPTIONS]) {
      expect(() => capabilityById(e.capability)).not.toThrow();
    }
  });
});
