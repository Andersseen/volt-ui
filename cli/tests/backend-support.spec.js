import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const { classifyBackends, omittedInputBindings, supportFor } = require('../lib/backend-support.js');

const REPO = resolve(__dirname, '../..');

describe('backend support (the canonical classification)', () => {
  it('classifies every family from what its code imports, with no inconsistency', () => {
    const { families, problems } = classifyBackends(REPO);
    expect(problems).toEqual([]);
    const status = name => families[name].status;
    // engine-free, one source for both entry points
    for (const name of ['card', 'badge', 'alert', 'table', 'separator', 'breadcrumbs', 'theme'])
      expect(status(name)).toBe('shared');
    // their own Quartz implementation
    for (const name of ['button', 'dialog', 'dropdown-menu', 'sidebar', 'select', 'form-field'])
      expect(status(name)).toBe('separate');
    // the families the last Recipes compositions needed
    for (const name of ['progress', 'slider', 'textarea', 'navigation-menu', 'combobox'])
      expect(status(name)).toBe('separate');
    // Plan 12: the last nine families (Autofill, Date Picker, Drawer, File Upload, Input OTP, Popover,
    // Range Slider, Toast, Toolbar) have their own Quartz implementation; none is ng-primitives only.
    for (const name of [
      'autofill',
      'date-picker',
      'drawer',
      'file-upload',
      'input-otp',
      'popover',
      'range-slider',
      'toast',
      'toolbar',
    ])
      expect(status(name)).toBe('separate');
    expect(Object.values(families).filter(f => f.status === 'ng-primitives-only')).toHaveLength(0);
    // a Quartz family lists the shared default files it reuses and the families it reaches
    expect(families.sidebar.quartz.files).toContain('layouts/sidebar/sidebar.ts');
    expect(families.sidebar.quartz.dependencies).toContain('tooltip');
    expect(families.toggle.quartz.files).toContain('components/toggle/variants.ts');
  });

  it('supportFor names exactly the families that block a backend', () => {
    const { families } = classifyBackends(REPO);
    expect(supportFor(families, ['button', 'card'], 'quartz')).toEqual({
      supported: true,
      unsupported: [],
    });
    expect(supportFor(families, ['button', 'toast', 'date-picker'], 'quartz').supported).toBe(true);
    // No real family blocks Quartz any more, so the blocking path is exercised with a synthetic one.
    const withBlocker = {
      ...families,
      toast: { ...families.toast, status: 'ng-primitives-only' },
      'date-picker': { ...families['date-picker'], status: 'ng-primitives-only' },
    };
    const blocked = supportFor(withBlocker, ['button', 'toast', 'date-picker'], 'quartz');
    expect(blocked.supported).toBe(false);
    expect(blocked.unsupported.map(u => u.component)).toEqual(['toast', 'date-picker']);
    expect(supportFor(withBlocker, ['toast'], 'ng-primitives').supported).toBe(true);
  });

  it('finds bindings of inputs a Quartz implementation does not carry over', () => {
    const { exceptions } = classifyBackends(REPO);
    expect(
      omittedInputBindings(
        '<button\n  voltButton\n  [voltTooltip]="tip"\n  [cooldown]="0"\n>',
        exceptions
      )
    ).toEqual([{ family: 'tooltip', selector: 'voltTooltip', input: 'cooldown' }]);
    expect(omittedInputBindings('<volt-combobox [allOptions]="all" />', exceptions)).toEqual([
      { family: 'combobox', selector: 'volt-combobox', input: 'allOptions' },
    ]);
    // Carried-over inputs, other elements and arrow functions in bindings are not findings.
    expect(
      omittedInputBindings(
        '<button [voltTooltip]="tip" [context]="x" placement="right" (click)="a => b">',
        exceptions
      )
    ).toEqual([]);
    expect(omittedInputBindings('<div [cooldown]="0"></div>', exceptions)).toEqual([]);
  });
});

describe('backend support fails when an entry point contradicts the source', () => {
  let root;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'volt-backends-'));
    cpSync(join(REPO, 'packages/volt/src'), join(root, 'packages/volt/src'), {
      recursive: true,
      filter: src => !src.endsWith('.spec.ts'),
    });
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const api = () => join(root, 'packages/volt/src/quartz-api.ts');

  it('a family that reaches ng-primitives re-exported as shared', () => {
    writeFileSync(
      api(),
      `${readFileSync(api(), 'utf-8')}export * from './lib/components/combobox';\n`
    );
    expect(classifyBackends(root).problems.join('\n')).toMatch(
      /re-exports "combobox" from lib\/components, but it reaches ng-primitives/
    );
  });

  it('an engine-free family missing from the Quartz entry point', () => {
    writeFileSync(
      api(),
      readFileSync(api(), 'utf-8').replace("export * from './lib/components/card';\n", '')
    );
    expect(classifyBackends(root).problems.join('\n')).toMatch(/"card" has no headless engine/);
  });

  it('a Quartz file that imports ng-primitives', () => {
    const file = join(root, 'packages/volt/src/lib/quartz/meter/meter-track.ts');
    writeFileSync(file, `import 'ng-primitives/meter';\n${readFileSync(file, 'utf-8')}`);
    expect(classifyBackends(root).problems.join('\n')).toMatch(
      /lib\/quartz\/meter reaches ng-primitives/
    );
  });

  it('an export difference that is not recorded, and a stale exception', () => {
    const index = join(root, 'packages/volt/src/lib/quartz/meter/index.ts');
    writeFileSync(index, readFileSync(index, 'utf-8').replace(/.*VoltMeterValue.*\n/, ''));
    const exceptions = join(root, 'packages/volt/src/lib/quartz/contract-exceptions.json');
    const data = JSON.parse(readFileSync(exceptions, 'utf-8'));
    data.tooltip.omittedInputs.voltTooltip.push('placement');
    writeFileSync(exceptions, JSON.stringify(data));
    const problems = classifyBackends(root).problems.join('\n');
    expect(problems).toMatch(/lib\/quartz\/meter does not export VoltMeterValue/);
    expect(problems).toMatch(/lists "placement", which lib\/quartz\/tooltip does declare/);
  });

  it('an exception that was never audited: no reason, no classification, an unknown class', () => {
    const exceptions = join(root, 'packages/volt/src/lib/quartz/contract-exceptions.json');
    const data = JSON.parse(readFileSync(exceptions, 'utf-8'));
    delete data.search.reason;
    delete data.popover.classification.omittedInputs;
    data.toast.classification.behaviour = 'fine';
    data.listbox.classification.omittedInputs = 'intentional';
    writeFileSync(exceptions, JSON.stringify(data));
    const problems = classifyBackends(root).problems.join('\n');
    expect(problems).toMatch(/search has no reason/);
    expect(problems).toMatch(/popover\.omittedInputs is not classified/);
    expect(problems).toMatch(/toast\.classification\.behaviour is "fine"/);
    expect(problems).toMatch(/listbox\.classification\.omittedInputs classifies a difference/);
  });
});
