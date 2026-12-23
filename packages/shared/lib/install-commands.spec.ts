import { describe, expect, it } from 'vitest';
import { copyCommandFor, installsFor, packageInstalls } from './install-commands';

describe('install commands', () => {
  it('copies with the CLI, adding the backend flag only for Quartz', () => {
    expect(copyCommandFor('ng-primitives')).toBe('npx @voltui/cli add button dialog form-field');
    expect(copyCommandFor('quartz', ['switch'])).toBe('npx @voltui/cli add switch --base=quartz');
    expect(installsFor('quartz', 'copy')).toHaveLength(1);
  });

  it('names the CDK major of each supported Angular, newest first', () => {
    expect(packageInstalls('ng-primitives')).toEqual([
      { angular: '22', command: 'npm install @voltui/components @angular/cdk@22' },
      { angular: '21.2+', command: 'npm install @voltui/components @angular/cdk@21' },
    ]);
    expect(packageInstalls('quartz', ['lumen-icons'], 'pnpm add')[1].command).toBe(
      'pnpm add @voltui/components @angular/cdk@21 @quartz-headless/core @quartz-headless/primitives lumen-icons'
    );
  });
});
