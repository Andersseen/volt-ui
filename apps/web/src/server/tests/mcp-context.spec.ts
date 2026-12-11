import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../routes/mcp';
import { COMPONENT_API } from '../routes/mcp/api.generated';
import EXCEPTIONS from '../../../../../packages/volt/src/lib/quartz/contract-exceptions.json';

/** Backend- and version-aware answers (plan 16, workstream B), through the MCP protocol. */
describe('MCP consumer context', () => {
  let client: Client;

  beforeAll(async () => {
    const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
    await createMcpServer().connect(serverSide);
    client = new Client({ name: 'context-test', version: '1.0.0' }, { capabilities: {} });
    await client.connect(clientSide);
  });
  afterAll(() => client.close());

  const call = async (name: string, args: Record<string, unknown>) => {
    const result = await client.callTool({ name, arguments: args });
    const text = (result.content as { text: string }[])[0].text;
    return { isError: !!result.isError, text, body: () => JSON.parse(text) };
  };

  it('imports from the Quartz entry in package mode and adds --base in copy mode', async () => {
    const pkg = (
      await call('get_usage_example', { component: 'dialog', mode: 'package', backend: 'quartz' })
    ).body();
    expect(pkg.imports.npm).toContain("from '@voltui/components/quartz'");
    expect(pkg.source).toContain("from '@voltui/components/quartz'");
    expect(pkg.source).not.toMatch(/from '@voltui\/components'/);
    expect(pkg.quartz.status).toBe('experimental');

    const copy = (
      await call('get_usage_example', { component: 'dialog', mode: 'copy', backend: 'quartz' })
    ).body();
    expect(copy.cli).toMatch(/--base=quartz$/);
  });

  it('leaves default answers without any Quartz fact', async () => {
    const answer = (
      await call('get_usage_example', { component: 'dialog', mode: 'package' })
    ).body();
    expect(answer.backend).toBe('ng-primitives');
    expect(answer.quartz).toBeUndefined();
    expect(answer.source).toContain("from '@voltui/components'");
  });

  it('never serves a name or input the Quartz backend lacks', async () => {
    for (const [key, exception] of Object.entries(EXCEPTIONS)) {
      if (typeof exception === 'string' || !(key in COMPONENT_API)) continue;
      const meta = (
        await call('get_component', { name: key, mode: 'package', backend: 'quartz' })
      ).body();
      for (const name of (exception as { omittedExports?: string[] }).omittedExports ?? []) {
        expect(meta.imports, `${key} ${name}`).not.toContain(name);
      }
      const omitted = (exception as { omittedInputs?: Record<string, string[]> }).omittedInputs;
      for (const [selector, inputs] of Object.entries(omitted ?? {})) {
        for (const directive of meta.directives) {
          if (!String(directive.selector).includes(selector)) continue;
          const names = directive.inputs.map((i: { name: string }) => i.name);
          for (const input of inputs) expect(names, `${key} ${selector}`).not.toContain(input);
        }
      }
    }
  });

  it('spells the date picker render directives the Quartz way', async () => {
    // The `quartz.differences` prose names the default directives on purpose; the code must not.
    const code = async (mode: 'package' | 'copy') => {
      const { source, examples } = (
        await call('get_usage_example', { component: 'date-picker', mode, backend: 'quartz' })
      ).body();
      return JSON.stringify([source, examples]);
    };
    const pkg = await code('package');
    expect(pkg).toContain('voltDatePickerRowRender');
    expect(pkg).not.toContain('ngpDatePicker');
    expect(await code('copy')).toContain('uiDatePickerRowRender');
  });

  it('says to upgrade when the installed package has no Quartz entry', async () => {
    const answer = (
      await call('get_usage_example', {
        component: 'tabs',
        backend: 'quartz',
        componentsVersion: '1.3.3',
      })
    ).body();
    expect(answer.quartz.upgradeRequired).toContain('1.4.1');
  });

  it('reports a capability the installed version lacks, and not once it has it', async () => {
    // `components.input-otp-naming` is `since: 1.5.0`; npm's 1.4.1 shipped without it. Fixed
    // versions, not RELEASES: the answer depends on the installed version, not on what the source is.
    const naming = async (componentsVersion: string) =>
      (await call('get_component', { name: 'input-otp', componentsVersion }))
        .body()
        .availability.notInInstalledVersion.map((c: { id: string }) => c.id);
    expect(await naming('1.4.1')).toContain('components.input-otp-naming');
    expect(await naming('1.5.0')).not.toContain('components.input-otp-naming');
  });

  it('generates --base for the CLI and refuses it for a CLI without it', async () => {
    const ok = (
      await call('generate_cli_command', {
        action: 'add',
        component: 'tabs',
        backend: 'quartz',
        cliVersion: '1.4.0',
      })
    ).body();
    expect(ok.argv).toContain('--base=quartz');
    const old = await call('generate_cli_command', {
      action: 'add',
      component: 'tabs',
      backend: 'quartz',
      cliVersion: '1.3.3',
    });
    expect(old.isError).toBe(true);
    expect(old.text).toContain('1.4.0');
  });
});
