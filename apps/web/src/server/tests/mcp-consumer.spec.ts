import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../routes/mcp';
import {
  buildCliCommand,
  buildCompositionCommand,
  shellQuote,
} from '../routes/mcp/consumer-context';
import { COMPOSITIONS } from '../../../../../packages/shared/lib/compositions.generated';
import { RELEASES } from '../../../../../packages/shared/lib/release-availability.generated';
import {
  RELEASE_CAPABILITIES,
  compareVersions,
} from '../../../../../packages/shared/lib/release-capabilities';

const KEYS = ['button', 'card', 'dialog', 'sidebar', 'tooltip', 'table'];

describe('buildCliCommand, theme actions (version-aware, engine-neutral)', () => {
  const theme = (request: Partial<Parameters<typeof buildCliCommand>[0]>) =>
    buildCliCommand({ action: 'theme-add', components: [], ...request }, KEYS);

  it('builds volt theme commands with validated names and quoted paths', () => {
    const add = theme({
      themes: ['volt-sharp', 'tokens', 'volt-sharp'],
      targetDir: 'src/my styles',
      track: true,
      dryRun: true,
      cliVersion: '1.5.0',
    });
    if ('error' in add) throw new Error(add.error);
    expect(add.argv).toEqual([
      'npx',
      '@voltui/cli',
      'theme',
      'add',
      'volt-sharp',
      'tokens',
      '--path=src/my styles',
      '--dry-run',
      '--track',
    ]);
    expect(add.command).toContain("'--path=src/my styles'");
    expect(add.requires).toEqual(['cli.theme']);

    const list = theme({ action: 'theme-list', json: true, cliVersion: '1.5.0' });
    expect('command' in list && list.command).toBe('npx @voltui/cli theme list --json');
  });

  it('a CLI older than the command gets an error with what works today, never the command', () => {
    const old = theme({ themes: ['volt-sharp'], cliVersion: '1.4.0' });
    expect('error' in old && old.error).toMatch(
      /1\.4\.0 has no "volt theme" command \(needs 1\.5\.0\)/
    );
    expect('error' in old && old.error).toContain("@import '@voltui/components/themes.css'");
    expect('error' in old && old.missing?.map(m => m.id)).toEqual(['cli.theme']);
  });

  it('without a version it says whether npm serves the command yet', () => {
    const r = theme({ themes: ['all'] });
    if ('error' in r) throw new Error(r.error);
    const capability = RELEASE_CAPABILITIES.find(c => c.id === 'cli.theme')!;
    const published = RELEASES['@voltui/cli'].published;
    if (published && compareVersions(published, capability.since) < 0) {
      expect(r.availability?.status).toBe('unreleased');
      expect(r.notes.join(' ')).toContain('@voltui/components/themes.css');
    } else {
      expect(r.availability).toBeUndefined();
    }
    expect(r.command).not.toMatch(/@voltui\/cli@/);
  });

  it('says the theme is the same for both backends instead of inventing --base', () => {
    const r = theme({ themes: ['ember-soft'], base: 'quartz', cliVersion: '1.5.0' });
    if ('error' in r) throw new Error(r.error);
    expect(r.argv.join(' ')).not.toContain('--base');
    expect(r.notes.join(' ')).toMatch(/same for ng-primitives and Quartz/);
    expect(r.notes.join(' ')).toMatch(/Package mode does not need this command/);
  });

  it('rejects unknown themes, unsafe paths and flags that do not apply', () => {
    const unknown = theme({ themes: ['volt-sharpp', 'x; rm -rf ~'] });
    expect('error' in unknown && unknown.suggestions?.['volt-sharpp']).toContain('volt-sharp');
    for (const request of [
      { themes: [] },
      { themes: ['volt-sharp'], targetDir: '../outside' },
      { themes: ['volt-sharp'], targetDir: '-rf' },
      { action: 'theme-list' as const, themes: ['volt-sharp'] },
      { action: 'theme-info' as const, themes: ['volt-sharp', 'all'] },
      { action: 'theme-diff' as const, themes: ['volt-sharp'], track: true },
      { action: 'theme-list' as const, targetDir: 'src' },
      { themes: ['volt-sharp'], components: ['card'] },
    ]) {
      expect('error' in theme(request), JSON.stringify(request)).toBe(true);
    }
    // And the theme-only inputs are refused by the component actions.
    expect(
      'error' in buildCliCommand({ action: 'add', components: ['card'], themes: ['all'] }, KEYS)
    ).toBe(true);
  });
});

describe('buildCliCommand (no execution, untrusted input)', () => {
  const ok = (result: ReturnType<typeof buildCliCommand>) => {
    if ('error' in result) throw new Error(result.error);
    return result;
  };

  it('keeps the existing command shape for a known component', () => {
    const r = ok(buildCliCommand({ action: 'add', components: ['card'] }, KEYS));
    expect(r.command).toBe('npx @voltui/cli add card');
    expect(r.argv).toEqual(['npx', '@voltui/cli', 'add', 'card']);
  });

  it('accepts several components, once each, in order', () => {
    const r = ok(buildCliCommand({ action: 'add', components: ['card', 'button', 'card'] }, KEYS));
    expect(r.argv.slice(2)).toEqual(['add', 'card', 'button']);
  });

  it('rejects unknown components with suggestions instead of interpolating them', () => {
    const r = buildCliCommand({ action: 'add', components: ['buton', 'card; rm -rf ~'] }, KEYS);
    expect('error' in r && r.error).toMatch(/Unknown components: buton, card; rm -rf ~/);
    expect('suggestions' in r && r.suggestions?.['buton']).toContain('button');
  });

  it('quotes paths with spaces and shell-special characters; argv stays unquoted', () => {
    const r = ok(
      buildCliCommand({ action: 'add', components: ['card'], targetDir: 'src/my ui/$(x)' }, KEYS)
    );
    expect(r.command).toBe(`npx @voltui/cli add card '--path=src/my ui/$(x)'`);
    expect(r.argv.at(-1)).toBe('--path=src/my ui/$(x)');
    expect(shellQuote(`it's`)).toBe(`'it'\\''s'`);
  });

  it('refuses control characters, option-looking and climbing paths', () => {
    for (const targetDir of ['src/ui\nrm -rf /', '--force', '../outside', '   ']) {
      const r = buildCliCommand({ action: 'add', components: ['card'], targetDir }, KEYS);
      expect('error' in r, JSON.stringify(targetDir)).toBe(true);
    }
  });

  it('refuses unsupported flag combinations and arguments', () => {
    const bad = [
      { action: 'diff', components: [] },
      { action: 'list', components: ['card'] },
      { action: 'init', components: ['card'] },
      { action: 'list', components: [], targetDir: 'src' },
      { action: 'diff', components: ['card'], track: true },
      { action: 'add', components: ['card'], json: true },
      { action: 'add', components: ['card'], cliVersion: '^1.3.0' },
    ] as const;
    for (const request of bad) {
      expect('error' in buildCliCommand(request, KEYS), JSON.stringify(request)).toBe(true);
    }
  });

  it('with a supplied CLI version, an operation it lacks is an actionable error', () => {
    const r = buildCliCommand(
      { action: 'diff', components: ['button'], cliVersion: '1.3.3' },
      KEYS
    );
    expect('error' in r && r.error).toMatch(/@voltui\/cli 1\.3\.3 cannot run this.*needs 1\.4\.0/);
    expect('missing' in r && r.missing?.map(m => m.id)).toEqual(['cli.diff']);
  });

  it('with an older CLI, --path becomes the positional destination every version understands', () => {
    const r = ok(
      buildCliCommand(
        { action: 'add', components: ['card'], targetDir: 'src/ui', cliVersion: '1.3.3' },
        KEYS
      )
    );
    expect(r.command).toBe('npx @voltui/cli add card src/ui');
    expect(r.notes.join()).toMatch(/no --path/);
    const current = ok(
      buildCliCommand(
        { action: 'add', components: ['card'], targetDir: 'src/ui', cliVersion: '1.4.0' },
        KEYS
      )
    );
    expect(current.command).toBe('npx @voltui/cli add card --path=src/ui');
  });

  it('without a version it describes the source and says what npm latest lacks', () => {
    const r = ok(
      buildCliCommand({ action: 'add', components: ['card'], targetDir: 'src/ui' }, KEYS)
    );
    const path = RELEASE_CAPABILITIES.find(c => c.id === 'cli.path')!;
    const published = RELEASES['@voltui/cli'].published;
    if (published && compareVersions(published, path.since) < 0) {
      expect(r.availability?.status).toBe('unreleased');
      expect(r.availability?.missing.map(m => m.id)).toEqual(['cli.path']);
      expect(r.availability?.publishedAlternative?.command).toBe('npx @voltui/cli add card src/ui');
      // Never an unpublished version pinned in the command.
      expect(r.command).not.toMatch(/@voltui\/cli@/);
    } else {
      expect(r.availability).toBeUndefined();
    }
  });
});

describe('MCP version context and compositions', () => {
  let client: Client;
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    const text = (result.content as { type: string; text: string }[])[0].text;
    return { isError: !!result.isError, body: JSON.parse(text) };
  };

  beforeAll(async () => {
    const server = createMcpServer();
    const [serverTransport, clientTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    client = new Client({ name: 'consumer-client', version: '1.0.0' }, { capabilities: {} });
    await client.connect(clientTransport);
  });

  afterAll(async () => {
    await client.close();
  });

  it('get_project_info separates the described source from what npm serves', async () => {
    const { body } = await call('get_project_info');
    expect(body.versions.describes['@voltui/components']).toBe(
      RELEASES['@voltui/components'].source
    );
    expect(body.versions.publishedOnNpm['@voltui/cli']).toBe(RELEASES['@voltui/cli'].published);
    expect(body.versions.capabilities.map((c: { id: string }) => c.id)).toEqual(
      RELEASE_CAPABILITIES.map(c => c.id)
    );
    expect(body.name).toBe('Volt UI'); // existing fields unchanged
  });

  it('get_project_info with installed versions says what that project lacks', async () => {
    const { body } = await call('get_project_info', { cliVersion: '1.3.3' });
    const diff = body.versions.capabilities.find((c: { id: string }) => c.id === 'cli.diff');
    expect(diff.installed).toBe('unavailable');
    expect(body.versions.installed).toEqual({ cli: '1.3.3' });
  });

  it('get_component reports the component capabilities an installed version lacks', async () => {
    const { body } = await call('get_component', {
      name: 'textarea',
      mode: 'package',
      componentsVersion: '1.3.3',
    });
    expect(body.availability.installedVersion).toBe('1.3.3');
    expect(body.availability.notInInstalledVersion.map((c: { id: string }) => c.id)).toEqual(
      expect.arrayContaining([
        'components.numeric-attribute-strings',
        'components.input-describedby',
      ])
    );
    expect(body.selectors).toBeDefined(); // the existing payload is still there
  });

  it('generate_cli_command returns argv and keeps the single-component input working', async () => {
    const { body } = await call('generate_cli_command', {
      action: 'add',
      component: 'dialog',
      targetDir: 'src/app/my ui',
    });
    expect(body.command).toBe(`npx @voltui/cli add dialog '--path=src/app/my ui'`);
    expect(body.argv).toEqual(['npx', '@voltui/cli', 'add', 'dialog', '--path=src/app/my ui']);
  });

  it('generate_cli_command takes several components and rejects an unknown one', async () => {
    expect(
      (await call('generate_cli_command', { action: 'add', components: ['card', 'button'] })).body
        .command
    ).toBe('npx @voltui/cli add card button');
    const bad = await call('generate_cli_command', { action: 'add', components: ['carrd'] });
    expect(bad.isError).toBe(true);
    expect(bad.body.suggestions.carrd).toContain('card');
  });

  it('find_compositions finds workflow patterns with what the application owns', async () => {
    const { body } = await call('find_compositions', { intent: 'settings form with validation' });
    const settings = body.find((c: { id: string }) => c.id === 'recipes/settings-form');
    expect(settings).toBeDefined();
    expect(settings.url).toBe('https://recipes.voltui.dev/patterns/settings-form');
    expect(settings.components).toEqual(expect.arrayContaining(['form-field', 'input', 'button']));
    expect(settings.install.copy.commands[0]).toMatch(/^npx @voltui\/cli add /);
    expect(settings.applicationOwned.connect).toMatch(/fakeSave/);
  });

  it('find_compositions filters by kind and component, from the generated manifest', async () => {
    const { body } = await call('find_compositions', {
      kind: 'layouts',
      component: 'sidebar',
      limit: 20,
    });
    const expected = COMPOSITIONS.filter(
      c => c.kind === 'layouts' && c.components.includes('sidebar')
    );
    expect(body.map((c: { id: string }) => c.id).sort()).toEqual(expected.map(c => c.id).sort());
    expect(
      body.every((c: { install: { package: { command: string } } }) =>
        c.install.package.commandByAngular['Angular 21.2+'].startsWith(
          'npm install @voltui/components @angular/cdk@21'
        )
      )
    ).toBe(true);
  });

  it('find_compositions lists every external package the source imports', async () => {
    const { body } = await call('find_compositions', { kind: 'blocks', limit: 20 });
    for (const entry of body) {
      const manifest = COMPOSITIONS.find(c => c.id === entry.id)!;
      for (const pkg of manifest.packages) expect(entry.install.package.command).toContain(pkg);
    }
  });

  it('find_compositions rejects an unknown component and hints when nothing matches', async () => {
    expect((await call('find_compositions', { component: 'nope' })).isError).toBe(true);
    const none = await call('find_compositions', { intent: 'zzqx quantum' });
    expect(none.body.matches).toEqual([]);
  });

  it('find_compositions describes the CLI install with its capability and the manual fallback', async () => {
    const { body } = await call('find_compositions', { intent: 'settings form with validation' });
    const settings = body.find((c: { id: string }) => c.id === 'recipes/settings-form');
    expect(settings.install.cli.commands.add).toBe(
      'npx @voltui/cli composition add recipes/settings-form --mode=<package|copy> [--base=ng-primitives|quartz]'
    );
    expect(settings.install.cli.capability.id).toBe('cli.composition');
    expect(settings.install.cli.fallback.steps.join(' ')).toMatch(/npx @voltui\/cli add /);
    // Existing fields stay where callers read them.
    expect(settings.install.copy.commands[0]).toMatch(/^npx @voltui\/cli add /);
  });

  it('find_compositions returns application starters for an application intent', async () => {
    const { body } = await call('find_compositions', { intent: 'admin application dashboard' });
    const admin = body.find((c: { id: string }) => c.id === 'starters/admin');
    expect(admin).toBeDefined();
    expect(admin.compositions).toEqual(
      expect.arrayContaining(['recipes/settings-form', 'recipes/data-table'])
    );
    expect(admin.install.cli.commands.add).toMatch(/^npx @voltui\/cli starter add admin/);
    const only = await call('find_compositions', { kind: 'starters' });
    expect(only.body.map((c: { id: string }) => c.id)).toEqual([
      'starters/admin',
      'starters/website',
    ]);
  });

  it('generate_composition_command builds safe, validated, version-aware commands', async () => {
    const add = await call('generate_composition_command', {
      target: 'composition',
      action: 'add',
      ids: ['recipes/settings-form'],
      mode: 'copy',
      path: 'src/app/features',
      ui: 'src/shared/ui',
      dryRun: true,
    });
    expect(add.body.argv).toEqual([
      'npx',
      '@voltui/cli',
      'composition',
      'add',
      'recipes/settings-form',
      '--mode=copy',
      '--path=src/app/features',
      '--ui=src/shared/ui',
      '--dry-run',
    ]);
    const starter = await call('generate_composition_command', {
      target: 'starter',
      action: 'add',
      ids: ['admin'],
      mode: 'package',
      install: true,
      cliVersion: '1.4.0',
    });
    expect(starter.body.command).toBe('npx @voltui/cli starter add admin --mode=package --install');
    const old = await call('generate_composition_command', {
      target: 'starter',
      action: 'add',
      ids: ['admin'],
      cliVersion: '1.3.3',
    });
    expect(old.isError).toBe(true);
    expect(old.body.error).toMatch(/Manual fallback/);
  });

  it('find_compositions says which backends each entry supports, and why not', async () => {
    const quartz = await call('find_compositions', { backend: 'quartz', kind: 'starters' });
    expect(quartz.body.map((c: { id: string }) => c.id)).toEqual([
      'starters/admin',
      'starters/website',
    ]);
    const admin = quartz.body[0];
    expect(admin.backends.supported).toEqual(['ng-primitives', 'quartz']);
    expect(admin.backends.quartz.packageImport).toBe('@voltui/components/quartz');
    expect(admin.backends.quartz.components.id).toBe('components.quartz-application');
    expect(admin.backends.componentFamilies).toEqual(
      expect.arrayContaining(['dialog', 'dropdown-menu', 'sidebar', 'select', 'switch', 'table'])
    );
    const search = await call('find_compositions', { intent: 'async search', kind: 'patterns' });
    const asyncSearch = search.body.find((c: { id: string }) => c.id === 'recipes/async-search');
    // Combobox gained a Quartz implementation after the application families: the report names
    // the capabilities that ship it, so an agent can tell whether the consumer's npm version has it.
    expect(asyncSearch.backends.supported).toEqual(['ng-primitives', 'quartz']);
    expect(asyncSearch.backends.unsupported).toEqual({});
    expect(asyncSearch.backends.quartz.backendMaturity).toBe('experimental');
    expect(asyncSearch.backends.quartz.status).toBe('experimental');
    expect(asyncSearch.backends.quartz.components.id).toBe(
      'components.quartz-composition-coverage'
    );
    expect(asyncSearch.backends.quartz.cli.id).toBe('cli.composition-quartz-coverage');
    expect(asyncSearch.install.package.quartz).toBeDefined();
    const filtered = await call('find_compositions', {
      backend: 'quartz',
      kind: 'patterns',
      limit: 20,
    });
    expect(filtered.body.map((c: { id: string }) => c.id)).toContain('recipes/async-search');
    // The MCP reports the generated registry: every catalog entry now supports Quartz.
    expect(COMPOSITIONS.every(c => c.backends.includes('quartz'))).toBe(true);
  });

  it('generate_composition_command never builds a Quartz install for an unsupported entry', async () => {
    const ok = await call('generate_composition_command', {
      target: 'starter',
      action: 'add',
      ids: ['website'],
      mode: 'package',
      base: 'quartz',
    });
    expect(ok.body.argv).toContain('--base=quartz');
    expect(ok.body.requires).toEqual(['cli.starter', 'cli.composition-backends']);
    const unblocked = await call('generate_composition_command', {
      target: 'composition',
      action: 'add',
      ids: ['recipes/async-search'],
      base: 'quartz',
    });
    expect(unblocked.body.argv).toContain('--base=quartz');
    // The refusal, on an entry marked unsupported the way the generator marks one.
    const refused = buildCompositionCommand(
      { target: 'composition', action: 'add', ids: ['recipes/async-search'], base: 'quartz' },
      {
        compositions: COMPOSITIONS.map(c => c.id),
        starters: ['admin', 'website'],
        backends: {
          'recipes/async-search': {
            supported: ['ng-primitives'],
            blockers: ['toast: imports ng-primitives/toast'],
          },
        },
      }
    );
    expect('error' in refused && refused.error).toMatch(
      /recipes\/async-search does not support the quartz backend \(toast/
    );
    const info = await call('generate_composition_command', {
      target: 'composition',
      action: 'info',
      ids: ['blocks/hero'],
      base: 'quartz',
    });
    expect(info.isError).toBe(true);
  });

  it('generate_composition_command rejects unknown ids, unsafe paths and bad combinations', () => {
    const known = { compositions: COMPOSITIONS.map(c => c.id), starters: ['admin', 'website'] };
    const bad = buildCompositionCommand(
      { target: 'composition', action: 'add', ids: ['recipes/settings-from'] },
      known
    );
    expect('error' in bad && bad.suggestions?.['recipes/settings-from']).toContain(
      'recipes/settings-form'
    );
    for (const path of ['../outside', '/abs', '--force', 'a\nb', '']) {
      expect(
        'error' in
          buildCompositionCommand(
            { target: 'composition', action: 'add', ids: ['blocks/hero'], path },
            known
          )
      ).toBe(true);
    }
    expect(
      'error' in
        buildCompositionCommand(
          { target: 'composition', action: 'diff', ids: ['blocks/hero'], track: true },
          known
        )
    ).toBe(true);
    expect(
      'error' in
        buildCompositionCommand(
          { target: 'composition', action: 'add', ids: ['blocks/hero'], mode: 'package', ui: 'ui' },
          known
        )
    ).toBe(true);
    const quoted = buildCompositionCommand(
      { target: 'composition', action: 'add', ids: ['blocks/hero'], path: 'src/app/my pages' },
      known
    );
    expect('command' in quoted && quoted.command).toContain(shellQuote('--path=src/app/my pages'));
  });
});
