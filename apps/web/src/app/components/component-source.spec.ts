import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import { beforeEach, describe, expect, it } from 'vitest';
import { BackendStore, packageSourceFor } from '@shared/services/backend-choice';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { ComponentSourceViewer } from './component-source';
import { componentSource } from '../../../../../scripts/lib/component-source.mjs';

const view = (name: string) => render(ComponentSourceViewer, { inputs: { name } });
const commands = () =>
  screen.getAllByTestId('install-command').map(element => element.textContent?.trim());
const files = () => screen.queryAllByRole('radio').map(el => el.textContent?.trim());

describe('component source', () => {
  beforeEach(() => localStorage.clear());

  it('shows the library files in package mode and the whole copied closure in copy mode', async () => {
    await view('dialog');
    await waitFor(() => expect(files()).toContain('dialog/dialog.ts'));
    expect(files().every(file => file?.startsWith('dialog/'))).toBe(true);
    expect(commands()).toEqual([
      'pnpm add @voltui/components @angular/cdk@22',
      'pnpm add @voltui/components @angular/cdk@21',
    ]);

    TestBed.inject(DistributionModeStore).set('copy');
    await waitFor(() => expect(files()).toContain('utils.ts'));
    expect(commands()).toEqual(['npx @voltui/cli add dialog']);
  });

  it('follows the selected backend', async () => {
    await view('dialog');
    TestBed.inject(DistributionModeStore).set('copy');
    TestBed.inject(BackendStore).set('quartz');
    await waitFor(() => expect(commands()).toEqual(['npx @voltui/cli add dialog --base=quartz']));
  });

  it('transforms with the CLI itself, per backend', async () => {
    const source = await componentSource('dialog');
    const copy = (base: 'ng-primitives' | 'quartz') =>
      source.backends[base].files.map((file: { copy: string }) => file.copy).join('\n');
    expect(copy('ng-primitives')).toContain("from 'ng-primitives/dialog'");
    expect(copy('quartz')).toContain('@quartz-headless/');
    expect(copy('quartz')).not.toContain("from 'ng-primitives");
    expect(copy('quartz')).not.toMatch(/selector: '[^']*volt/);
    expect(source.shared).toBe(false);
    expect((await componentSource('badge')).shared).toBe(true);
  });

  it('rewrites package imports for Quartz only', () => {
    const code = "import { VoltButton } from '@voltui/components';";
    expect(packageSourceFor(code, 'ng-primitives')).toBe(code);
    expect(packageSourceFor(code, 'quartz')).toContain("'@voltui/components/quartz'");
  });
});
