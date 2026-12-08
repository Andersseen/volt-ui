import { describe, expect, it } from 'vitest';
import { installCommandFor } from './install-commands';

describe('installCommandFor', () => {
  it('copies with the CLI, naming the base only for Quartz', () => {
    expect(installCommandFor('ng-primitives', 'copy')).toBe(
      'npx @voltui/cli add button dialog form-field'
    );
    expect(installCommandFor('quartz', 'copy', ['switch'])).toBe(
      'npx @voltui/cli add switch --base=quartz'
    );
  });

  it('installs the package, with the Quartz engine packages when Quartz is the backend', () => {
    expect(installCommandFor('ng-primitives', 'package')).toBe('npm install @voltui/components');
    expect(installCommandFor('quartz', 'package')).toBe(
      'npm install @voltui/components @quartz-headless/core @quartz-headless/primitives'
    );
  });
});
