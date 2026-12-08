import { fileURLToPath } from 'node:url';
import angular from '@analogjs/vite-plugin-angular';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = resolve(root, '../..');

export default defineConfig({
  root,
  plugins: [tailwindcss(), angular({ tsconfig: resolve(root, 'tsconfig.json') })],
  resolve: {
    alias: {
      '@voltui/components/themes.css': resolve(repoRoot, 'dist/volt/themes.css'),
      '@voltui/components/themes': resolve(repoRoot, 'dist/volt/themes'),
      '@voltui/components/quartz': resolve(
        repoRoot,
        'dist/volt/fesm2022/voltui-components-quartz.mjs'
      ),
      '@voltui/components': resolve(repoRoot, 'dist/volt/fesm2022/voltui-components.mjs'),
    },
  },
  build: {
    outDir: resolve(repoRoot, 'dist/consumer-fixture'),
    emptyOutDir: true,
  },
});
