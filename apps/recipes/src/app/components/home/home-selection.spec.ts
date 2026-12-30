import { blockBySlug } from '../../lib/blocks-metadata';
import { SHELF } from './hero-shelf';
import { FEATURED_BLOCKS } from './home-blocks';
import { BLOCK, WRITTEN } from './home-command';

/** A thin bar in a 16:9 frame is an empty box: these never open the landing. */
const BARS = ['navigation', 'footer'];
const category = (slug: string) => blockBySlug(slug).category;

describe('what a visitor sees first', () => {
  it('shows six full sections on the landing, none of them a navigation bar', () => {
    const slugs = FEATURED_BLOCKS.map(block => block.slug);
    expect(new Set(slugs).size).toBe(6);
    expect(slugs.filter(slug => BARS.includes(category(slug)))).toEqual([]);
  });

  it('does not repeat the blocks on the shelf of the hero', () => {
    const shelf: readonly string[] = SHELF.map(block => block.slug);
    expect(FEATURED_BLOCKS.filter(block => shelf.includes(block.slug))).toEqual([]);
  });

  it('gives the grid a rhythm: some cards large, most small', () => {
    const large = FEATURED_BLOCKS.filter(block => block.large).length;
    expect(large).toBeGreaterThan(0);
    expect(large).toBeLessThan(FEATURED_BLOCKS.length / 2);
  });

  it('installs a block nothing else on the landing shows, and names the file it writes', () => {
    const shown: readonly string[] = [...SHELF, ...FEATURED_BLOCKS].map(block => block.slug);
    expect(shown).not.toContain(BLOCK.id.replace('blocks/', ''));
    expect(WRITTEN.length).toBeGreaterThan(0);
  });
});
