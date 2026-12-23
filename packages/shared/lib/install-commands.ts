import type { HeadlessBackend } from './backend-source';
import { BACKEND_ANGULAR } from './backend-support.generated';
import type { DistributionMode } from './distribution';

const QUARTZ_PACKAGES = '@quartz-headless/core @quartz-headless/primitives';

export interface AngularInstall {
  /** The Angular versions the command is for, as the package's peer range states them. */
  readonly angular: string;
  readonly command: string;
}

/**
 * Package mode, one command for each Angular major the package supports, newest first.
 *
 * `@angular/cdk` is a peer a fresh `ng new` application does not have, and it has to be named with
 * the application's own major: left to itself npm picks the newest CDK, whose peers exclude an older
 * Angular, and the install stops with ERESOLVE (pnpm goes on and installs a CDK that cannot run).
 * The versions come from the package's peer ranges, and `pnpm check:install-commands` runs the
 * commands in clean projects.
 */
export function packageInstalls(
  backend: HeadlessBackend,
  extra: readonly string[] = [],
  manager: 'npm install' | 'pnpm add' = 'npm install'
): AngularInstall[] {
  return [...BACKEND_ANGULAR[backend].strict].reverse().map(angular => ({
    angular,
    command: [
      `${manager} @voltui/components @angular/cdk@${parseInt(angular, 10)}`,
      ...(backend === 'quartz' ? [QUARTZ_PACKAGES] : []),
      ...extra,
    ].join(' '),
  }));
}

/** The CLI-copy command. `components` are what the CLI copies. */
export function copyCommandFor(
  backend: HeadlessBackend,
  components: readonly string[] = ['button', 'dialog', 'form-field']
): string {
  const add = `npx @voltui/cli add ${components.join(' ')}`;
  return backend === 'quartz' ? `${add} --base=quartz` : add;
}

/** The commands of a new Volt UI project for the two choices a consumer makes. */
export function installsFor(backend: HeadlessBackend, mode: DistributionMode): AngularInstall[] {
  return mode === 'copy'
    ? [{ angular: '', command: copyCommandFor(backend) }]
    : packageInstalls(backend);
}
