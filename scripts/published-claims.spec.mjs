/*
 * What the published texts promise about installing Volt UI and about the Quartz backend, held to the
 * one source of each fact (the package's peer ranges, lib/quartz/backend-status.json).
 * `pnpm check:install-commands` runs the commands themselves.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packageCommands, publishedTexts } from './lib/published-texts.mjs';

const ROOT = join(import.meta.dirname, '..');
const read = file => JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
const texts = publishedTexts(ROOT);
const majors = [
  ...read('packages/volt/package.json').peerDependencies['@angular/core'].matchAll(/\^(\d+)/g),
].map(match => match[1]);
const { quartz } = read('packages/volt/src/lib/quartz/backend-status.json');

const offending = find =>
  texts.flatMap(({ file, text }) => find(text).map(found => `${file}: ${found}`));

describe('published install commands', () => {
  it('reads the texts consumers read', () => {
    expect(texts.length).toBeGreaterThan(40);
    expect(texts.flatMap(({ text }) => packageCommands(text)).length).toBeGreaterThan(20);
  });

  it('name the CDK major: npm would add the newest one, which an older Angular refuses', () => {
    const named = new RegExp(`@angular/cdk@(?:${majors.join('|')}|<)`);
    expect(
      offending(text => packageCommands(text).filter(command => !named.test(command)))
    ).toEqual([]);
  });

  it('never tell a consumer to switch peer resolution off', () => {
    expect(
      offending(text =>
        text.split('\n').filter(line => /--legacy-peer-deps|npm install [^`\\]*--force/.test(line))
      )
    ).toEqual([]);
  });

  it('cover every supported Angular major where the package is installed', () => {
    for (const file of ['README.md', 'packages/volt/README.md']) {
      const { text } = texts.find(entry => entry.file === file);
      for (const major of majors) {
        expect(text, `${file}, Angular ${major}`).toContain(
          `npm install @voltui/components @angular/cdk@${major}`
        );
      }
    }
  });
});

describe('published Quartz status', () => {
  it('is never called stable while the canonical status is not', () => {
    expect(quartz.maturity).toBe('experimental');
    expect(
      offending(text =>
        text
          .split(/\n|(?<=\.)\s/)
          .filter(
            sentence =>
              /quartz/i.test(sentence) &&
              /\bquartz\b[^.|]{0,40}\bis (?:now )?(?:stable|production.ready)\b|\bstable\b (?:quartz|quartz headless) backend/i.test(
                sentence
              )
          )
      )
    ).toEqual([]);
  });

  it('is stated where a reader chooses the backend', () => {
    for (const file of [
      'README.md',
      'packages/volt/README.md',
      'cli/README.md',
      'VOLT_UI_PROMPT.md',
      'cli/agent/skills/volt-ui-distribution/SKILL.md',
      'apps/web/src/authoring/docs/introduction.md',
      'apps/web/src/authoring/docs/quickstart.md',
      'docs/headless-backends.md',
      'stories/foundations/headless-backends.mdx',
    ]) {
      const { text } = texts.find(entry => entry.file === file);
      expect(text.toLowerCase(), file).toContain(quartz.maturity);
    }
  });
});
