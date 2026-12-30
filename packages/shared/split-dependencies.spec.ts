import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { splitIcons } from './split-dependencies';

const require = createRequire(import.meta.url);
const published = readFileSync(require.resolve('lumen-icons'), 'utf8');

describe('splitting lumen-icons', () => {
  it('finds every icon the installed package exports, once', () => {
    const exported = published.slice(published.lastIndexOf('\nexport {')).match(/\bLmn\w+Icon\b/g);
    const split = splitIcons(published);
    expect([...(split?.icons.keys() ?? [])].sort()).toEqual([...(exported ?? [])].sort());
  });

  it('loses nothing: the pieces together are the published file', () => {
    const split = splitIcons(published)!;
    const base = split.base.slice(0, split.base.lastIndexOf('\nexport {'));
    const end = published.lastIndexOf('\nexport {');
    expect(base + [...split.icons.values()].join('')).toBe(published.slice(0, end));
  });

  it('gives up on a file with another shape, so the package is bundled whole', () => {
    expect(splitIcons('export const a = 1;')).toBeNull();
    expect(splitIcons(published.replace('\nexport {', '\nexport { SomethingNew,'))).toBeNull();
  });
});
