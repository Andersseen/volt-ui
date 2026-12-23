import { expect, it } from 'vitest';
import { catalogSnapshotDevPlugin, catalogSnapshotModule } from './catalog-snapshot';

type Hook = (id: string) => string | undefined;

it('gives the dev server an empty snapshot under the name the middleware imports', () => {
  const [name] = Object.keys(catalogSnapshotModule('build'));
  const plugin = catalogSnapshotDevPlugin();
  const resolved = (plugin.resolveId as unknown as Hook)(name);

  // `vite dev` runs the middleware without Nitro: unresolved, the import stops the dev server.
  expect(resolved).toBeDefined();
  expect((plugin.load as unknown as Hook)(resolved!)).toBe('export default null;');
  expect((plugin.resolveId as unknown as Hook)('vite')).toBeUndefined();
});
