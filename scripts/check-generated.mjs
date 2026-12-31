#!/usr/bin/env node
/**
 * Fails if a generated file that is committed to git no longer matches what its generator would
 * write. Run in CI before the build, because the build's own hooks rewrite some of these files
 * and would otherwise paper over a forgotten commit.
 *
 *   site-stats.ts          library version, component/layout/preset counts   (pnpm stats)
 *   apps/web/public/manifest.json   the CLI registry (gitignored): must build from the source, and
 *                          a copy on disk must not be stale                   (pnpm manifest)
 *   api-reference.generated.ts, mcp/api.generated.ts, shared/lib/volt-names.generated.ts
 *                          every component's API, the MCP facts, the copy-mode names
 *                                                                              (pnpm generate:api-reference)
 *   mcp/content.generated.ts   installer content served by /api/mcp/setup     (pnpm generate:mcp-content)
 *   mcp/responsibilities.generated.ts, the skill catalog, .agents/skills/volt-ui*  (pnpm generate:agent-skills)
 *   public/{robots.txt,sitemap.xml,llms.txt}  crawler files                    (pnpm generate:seo-files)
 *   apps/recipes/src/app/blocks/{hero-rail,swap-story,gallery-tabs}/*.data.ts  the drawn pictures
 *                                                                              (pnpm generate:scenes)
 *   shared/lib/compositions.generated.ts  every Recipes composition: files, components, packages
 *                                                                              (pnpm generate:compositions)
 *   shared/lib/backend-support.generated.ts and the backend tables in docs/headless-backends.md and
 *                          COMPONENT_STATUS.md: which families work with Quartz (pnpm generate:backend-support)
 *   shared/lib/release-availability.generated.ts  source and npm versions of the three packages
 *                                                                              (pnpm stats)
 *   cli/README.md, cli/agent/README.md  the command lists, from each executable's help
 *                                                                              (pnpm generate:package-readmes)
 *   apps/web/src/app/demos/quartz/  the Quartz twin of every live demo          (pnpm generate:quartz-demos)
 *   stories/components/*.mdx   Storybook component pages                      (pnpm generate:storybook-docs)
 *   specs/dogfood-inventory.md  where the site itself uses each atom           (pnpm generate:dogfood)
 *
 * `etyma.generated.ts` is not here: Etyma owns it and refreshes it from Glossa at dev/build time.
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECKS = [
  ['cli/generate-manifest.js', 'pnpm manifest'],
  ['scripts/generate-site-stats.mjs', 'pnpm stats'],
  ['scripts/generate-api-reference.mjs', 'pnpm generate:api-reference'],
  ['scripts/generate-mcp-content.mjs', 'pnpm generate:mcp-content'],
  ['scripts/generate-agent-skills.mjs', 'pnpm generate:agent-skills'],
  ['scripts/generate-storybook-docs.mjs', 'pnpm generate:storybook-docs'],
  ['scripts/generate-seo-files.mjs', 'pnpm generate:seo-files'],
  ['scripts/generate-scenes.mjs', 'pnpm generate:scenes'],
  ['scripts/generate-compositions.mjs', 'pnpm generate:compositions'],
  ['scripts/generate-backend-support.mjs', 'pnpm generate:backend-support'],
  ['scripts/generate-package-readmes.mjs', 'pnpm generate:package-readmes'],
  ['scripts/generate-quartz-demos.mjs', 'pnpm generate:quartz-demos'],
  ['scripts/check-dogfood.mjs', 'pnpm generate:dogfood'],
];

let failed = false;
for (const [script, fix] of CHECKS) {
  const run = spawnSync('node', [join(ROOT, script), '--check'], { cwd: ROOT, stdio: 'inherit' });
  if (run.status !== 0) {
    failed = true;
    console.error(`  → fix: ${fix}`);
  }
}
process.exit(failed ? 1 : 0);
