/** The texts a consumer or an agent reads to install Volt UI, as repository paths. */
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PATTERNS = [
  'README.md',
  'CLI.md',
  'VOLT_UI_PROMPT.md',
  'packages/volt/README.md',
  'cli/README.md',
  'cli/agent/README.md',
  'cli/agent/skills/*/SKILL.md',
  '.agents/skills/volt-ui*/SKILL.md',
  'docs/headless-backends.md',
  'docs/recipes-app.md',
  'apps/web/src/authoring/docs*/**/*.md',
  'apps/recipes/src/content/docs*/**/*.md',
  'apps/web/src/server/routes/mcp/content.generated.ts',
  'stories/foundations/*.mdx',
  'stories/components/*.mdx',
];

export const publishedTexts = root =>
  PATTERNS.flatMap(pattern => globSync(pattern, { cwd: root }))
    .sort()
    .map(file => ({ file, text: readFileSync(join(root, file), 'utf8') }));

/** Every command that adds the package, without the placeholder ones (`@<your Angular major>`). */
export function packageCommands(text) {
  return [
    ...text.matchAll(
      /(?:npm (?:install|i)|pnpm add|yarn add)\s[^\n`"'\\)]*@voltui\/components[^\n`"'\\)]*/g
    ),
  ].map(match => match[0].trim());
}
