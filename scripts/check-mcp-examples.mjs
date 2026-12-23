#!/usr/bin/env node
/**
 * What the MCP server hands an agent compiles, for every combination of distribution mode and
 * headless backend. It starts the real server (loaded through Vite, spoken to over the MCP
 * protocol), asks `get_usage_example` for every component and compiles the answers with strict
 * templates: package mode against the built library (`pnpm build:lib` first), copy mode against the
 * files `volt add [--base=quartz]` copies. check-examples.mjs covers the sources; this covers the
 * transforms the server applies to them.
 *
 *   node scripts/check-mcp-examples.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist/mcp-examples');
const LIB = join(ROOT, 'dist/volt');
if (!existsSync(join(LIB, 'package.json'))) {
  console.error('dist/volt is missing — run "pnpm build:lib" first.');
  process.exit(1);
}

const vite = await createServer({
  configFile: false,
  root: ROOT,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
const { createMcpServer } = await vite.ssrLoadModule('/apps/web/src/server/routes/mcp.ts');
const { COMPONENT_API } = await vite.ssrLoadModule(
  '/apps/web/src/server/routes/mcp/api.generated.ts'
);
const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
await createMcpServer().connect(serverSide);
const client = new Client({ name: 'check-mcp-examples', version: '1.0.0' }, { capabilities: {} });
await client.connect(clientSide);
const call = async (name, args) => {
  const result = await client.callTool({ name, arguments: args });
  if (result.isError) throw new Error(`${name} ${JSON.stringify(args)}: ${result.content[0].text}`);
  return JSON.parse(result.content[0].text);
};

const components = Object.keys(COMPONENT_API);
rmSync(OUT, { recursive: true, force: true });
const compilerOptions = {
  strict: true,
  noImplicitOverride: true,
  noImplicitReturns: true,
  skipLibCheck: true,
  isolatedModules: true,
  importHelpers: true,
  target: 'ES2022',
  module: 'preserve',
  moduleResolution: 'bundler',
  noEmit: true,
  types: [],
  typeRoots: [],
};
const angularCompilerOptions = {
  strictInjectionParameters: true,
  strictInputAccessModifiers: true,
  strictTemplates: true,
  extendedDiagnostics: {
    defaultCategory: 'error',
    checks: { unusedStandaloneImports: 'suppress' },
  },
};

let failed = false;
const summary = [];
for (const backend of ['ng-primitives', 'quartz']) {
  for (const mode of ['package', 'copy']) {
    const dir = join(OUT, `${backend}-${mode}`);
    mkdirSync(dir, { recursive: true });
    let written = 0;
    const withheld = [];
    for (const component of components) {
      const answer = await call('get_usage_example', { component, mode, backend });
      if (typeof answer.source !== 'string') {
        if (answer.note) withheld.push(component);
        continue;
      }
      writeFileSync(join(dir, `${component}.ts`), answer.source);
      written++;
    }
    if (mode === 'copy') {
      // A project of its own: the CLI writes volt.json beside the nearest package.json.
      writeFileSync(join(dir, 'package.json'), '{ "private": true }\n');
      execFileSync(
        'node',
        [
          join(ROOT, 'cli/bin/volt'),
          'add',
          ...components,
          `--path=${join(dir, 'ui')}`,
          ...(backend === 'quartz' ? ['--base=quartz'] : []),
        ],
        { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] }
      );
    }
    const paths =
      mode === 'package'
        ? {
            '@voltui/components': [LIB],
            '@voltui/components/quartz': [join(LIB, 'types/voltui-components-quartz.d.ts')],
            '@voltui/components/shared': [join(LIB, 'types/voltui-components-shared.d.ts')],
          }
        : undefined;
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { ...compilerOptions, ...(paths ? { paths } : {}) },
        angularCompilerOptions,
        include: ['**/*.ts'],
      })
    );
    const label = `${backend} ${mode}: ${written} complete examples${withheld.length ? ` (withheld: ${withheld.join(', ')})` : ''}`;
    try {
      execFileSync(join(ROOT, 'node_modules/.bin/ngc'), ['-p', join(dir, 'tsconfig.json')], {
        cwd: ROOT,
        stdio: 'pipe',
      });
      console.log(`✔ ${label}`);
    } catch (error) {
      failed = true;
      console.error(`✖ ${label}\n${String(error.stdout)}${String(error.stderr)}`.slice(0, 6000));
    }
    summary.push({ backend, mode, written, withheld });
  }
}
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
await client.close();
await vite.close();
process.exit(failed ? 1 : 0);
