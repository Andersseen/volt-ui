import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPOSITIONS, STARTERS } from '@shared/lib/compositions.generated';
import { CATALOG } from './catalog';
import { SAMPLE_CONTENT } from './sample-content';

const APP = join(process.cwd(), 'apps/recipes/src/app');
const FOLDERS: Record<string, string> = {
  'starters/admin': 'starters/admin-starter/admin-starter.data.ts',
  'starters/website': 'starters/website-starter/website-starter.ts',
};

function sourceOf(id: string): string {
  const entry = COMPOSITIONS.find(c => c.id === id);
  if (!entry) return FOLDERS[id];
  const group = id.startsWith('recipes/') ? 'patterns' : id.split('/')[0];
  return `${group}/${entry.folder}/${entry.folder}.ts`;
}

describe('sample content', () => {
  it('names only compositions and starters that exist', () => {
    const known = new Set<string>([...COMPOSITIONS, ...STARTERS].map(entry => entry.id));
    expect([...SAMPLE_CONTENT].filter(id => !known.has(id))).toEqual([]);
  });

  it('labels the catalog card by the same id', () => {
    const ids = new Set(CATALOG.map(entry => entry.id));
    const cards = [...SAMPLE_CONTENT].filter(id => !id.startsWith('starters/'));
    expect(cards.filter(id => !ids.has(id))).toEqual([]);
  });

  it.each([...SAMPLE_CONTENT])('%s says so in the source a developer copies', id => {
    expect(readFileSync(join(APP, sourceOf(id)), 'utf8')).toContain('// Sample content:');
  });

  it('flags every composition that shows a rating, a price or a certification', () => {
    const claim = /\d(\.\d)? ?\/ ?5\b|price: '\$|\bSOC ?2\b|<blockquote|[0-9],[0-9]{3}\+/;
    const unflagged = COMPOSITIONS.filter(
      entry =>
        !SAMPLE_CONTENT.has(entry.id) &&
        claim.test(readFileSync(join(APP, sourceOf(entry.id)), 'utf8'))
    ).map(entry => entry.id);
    expect(unflagged).toEqual([]);
  });
});
