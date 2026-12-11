import type { HeadlessBackend } from './backend-source';
import type { DistributionMode } from './distribution';

const QUARTZ_PACKAGES = '@quartz-headless/core @quartz-headless/primitives';

/**
 * The first command of a new Volt UI project for the two independent choices a consumer makes:
 * the headless backend and how the code arrives. `components` are what the CLI copies (package
 * mode installs the whole library, so they are not part of that command).
 */
export function installCommandFor(
  backend: HeadlessBackend,
  mode: DistributionMode,
  components: readonly string[] = ['button', 'dialog', 'form-field']
): string {
  if (mode === 'copy') {
    const add = `npx @voltui/cli add ${components.join(' ')}`;
    return backend === 'quartz' ? `${add} --base=quartz` : add;
  }
  // `@angular/cdk` is a required peer of the package, and a fresh `ng new` app does not have it.
  const install = 'npm install @voltui/components @angular/cdk';
  return backend === 'quartz' ? `${install} ${QUARTZ_PACKAGES}` : install;
}
