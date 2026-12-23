import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../routes/mcp';
import { RELEASES } from '../../../../../packages/shared/lib/release-availability.generated';

/**
 * The tool calls an agent makes for eight everyday tasks (plan 16, E4). No model runs here: this
 * checks that following the skills' routing through the real protocol yields usable answers.
 */
describe('MCP agent tasks', () => {
  let client: Client;

  beforeAll(async () => {
    const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
    await createMcpServer().connect(serverSide);
    client = new Client({ name: 'task-test', version: '1.0.0' }, { capabilities: {} });
    await client.connect(clientSide);
  });
  afterAll(() => client.close());

  const call = async (name: string, args: Record<string, unknown>) => {
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError, `${name} ${JSON.stringify(args)}`).toBeFalsy();
    return JSON.parse((result.content as { text: string }[])[0].text);
  };
  const first = async (intent: string) => (await call('find_components', { intent }))[0];
  const composition = async (intent: string) =>
    (await call('find_compositions', { intent }))[0] as { id: string };

  it('1. builds a searchable remote selection form', async () => {
    expect((await first('searchable select in a form')).key).toBe('combobox');
    expect((await composition('search a server as the user types')).id).toBe(
      'recipes/async-search'
    );
    const example = await call('get_usage_example', { component: 'combobox', mode: 'package' });
    expect(example.source).toContain('filterMode="manual"');
  });

  it('2. adds a component to an existing copy project', async () => {
    const command = await call('generate_cli_command', {
      action: 'add',
      components: ['dialog'],
      path: 'src/app/ui',
      cliVersion: RELEASES['@voltui/cli'].published,
    });
    expect(command.command ?? JSON.stringify(command)).toContain('add dialog');
  });

  it('3. customises a copied Button', async () => {
    const button = await call('get_component', { name: 'button', mode: 'copy' });
    expect(JSON.stringify(button)).toContain('UiButton');
    expect(JSON.stringify(button)).not.toContain("from '@voltui/components'");
  });

  it('4. installs the admin starter', async () => {
    expect((await composition('admin application starter')).id).toBe('starters/admin');
    const command = await call('generate_composition_command', {
      target: 'starter',
      action: 'add',
      ids: ['admin'],
      mode: 'copy',
    });
    expect(JSON.stringify(command)).toContain('starter add admin');
  });

  it('5. uses Quartz and is told which Angular it declares', async () => {
    const select = await call('get_usage_example', {
      component: 'select',
      mode: 'package',
      backend: 'quartz',
    });
    expect(select.quartz.backendMaturity).toBe('experimental');
    expect(select.quartz.status).toBe('experimental');
    expect(JSON.stringify(select.quartz)).toContain('Angular 21.2+ and 22');
  });

  it('6. compares a customised component with a newer reference', async () => {
    const info = await call('get_project_info', {});
    expect(JSON.stringify(info)).toContain('volt diff');
  });

  it('7. chooses the right overlay', async () => {
    expect((await first('confirm before deleting a record')).key).toBe('dialog');
    expect((await first('short explanation when hovering an icon button')).key).toBe('tooltip');
    expect((await first('menu of actions for a table row')).key).toBe('dropdown-menu');
  });

  it('8. does not invent a component Volt lacks', async () => {
    const answer = await call('find_components', { intent: 'a chart of monthly revenue' });
    expect(answer.matches).toEqual([]);
    expect(answer.hint).toBeTruthy();
  });
});
