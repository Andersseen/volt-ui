import { fileURLToPath } from 'node:url';
import angular from '@analogjs/vite-plugin-angular';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = resolve(root, '../..');
// The package under test: the local build by default, or an unpacked npm tarball (its directory must
// see the repo's node_modules, e.g. through a symlink) to run the same contracts against what npm
// serves — how Plan 21 checked the published Input OTP and Toast (VOLT-AUD-002, -005).
const pkg = resolve(repoRoot, process.env['VOLT_PACKAGE_DIR'] ?? 'dist/volt');

export default defineConfig({
  root,
  plugins: [tailwindcss(), angular({ tsconfig: resolve(root, 'tsconfig.json') })],
  resolve: {
    alias: {
      '@voltui/components/themes.css': resolve(pkg, 'themes.css'),
      '@voltui/components/themes': resolve(pkg, 'themes'),
      '@voltui/components/quartz': resolve(pkg, 'fesm2022/voltui-components-quartz.mjs'),
      '@voltui/components/shared': resolve(pkg, 'fesm2022/voltui-components-shared.mjs'),
      '@voltui/components': resolve(pkg, 'fesm2022/voltui-components.mjs'),
    },
  },
  build: {
    outDir: resolve(repoRoot, 'dist/consumer-fixture'),
    emptyOutDir: true,
  },
});
