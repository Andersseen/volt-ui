import { describe, expect, it } from 'vitest';
import {
  BLOCK_CATEGORIES,
  BLOCK_GROUPS,
  BLOCKS,
  blockBySlug,
  categoryFor,
} from './blocks-metadata';

describe('blocks catalog', () => {
  it('derives each path from the slug, so navigation and routes cannot drift apart', () => {
    for (const block of BLOCKS) {
      expect(block.path).toBe(`/blocks/${block.slug}`);
    }
  });

  it('has a unique slug per block', () => {
    expect(new Set(BLOCKS.map(block => block.slug)).size).toBe(BLOCKS.length);
  });

  it('files every block under a category that exists', () => {
    const ids = new Set(BLOCK_CATEGORIES.map(category => category.id));

    for (const block of BLOCKS) {
      expect(ids.has(block.category)).toBe(true);
      expect(categoryFor(block).id).toBe(block.category);
    }
  });

  it('groups every block, so none can be published without a way to reach it', () => {
    const grouped = BLOCK_GROUPS.flatMap(group => group.blocks);

    expect(grouped).toHaveLength(BLOCKS.length);
    expect(new Set(grouped.map(block => block.slug)).size).toBe(BLOCKS.length);
  });

  it('never renders a heading with nothing under it', () => {
    for (const group of BLOCK_GROUPS) {
      expect(group.blocks.length).toBeGreaterThan(0);
    }
  });

  it('opens with the sections people look for and leaves the thin bars for the end', () => {
    expect(BLOCK_GROUPS.map(group => group.headingKey.split('.')[2])).toEqual([
      'hero',
      'features',
      'backgrounds',
      'services',
      'proof',
      'pricing',
      'cta',
      'contact',
      'app',
      'auth',
      'navigation',
      'footer',
    ]);
    // The listing follows BLOCKS, the sidebar follows the groups: both orders have to agree.
    expect(BLOCKS).toEqual(BLOCK_GROUPS.flatMap(group => group.blocks));
  });

  it('mirrors the layouts that have a finished counterpart', () => {
    // The pair is the clearest statement of what the two galleries are for: the same
    // subject, once as a skeleton and once as something you would ship.
    for (const slug of ['login', 'dashboard']) {
      expect(BLOCKS.some(block => block.slug === slug)).toBe(true);
    }
  });

  it('points every atom at a component docs page', () => {
    for (const block of BLOCKS) {
      expect(block.atoms.length).toBeGreaterThan(0);
      for (const atom of block.atoms) {
        expect(atom.path).toMatch(/^\/docs\/components\/[a-z-]+$/);
      }
    }
  });

  it('fails loudly on an unknown slug rather than rendering a blank page', () => {
    expect(() => blockBySlug('does-not-exist')).toThrow(/unknown block/i);
  });

  it('fails loudly on a block filed under a category nobody declared', () => {
    expect(() => categoryFor({ ...BLOCKS[0], category: 'not-a-category' })).toThrow(
      /unknown category/i
    );
  });
});
