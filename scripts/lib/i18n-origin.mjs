import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { LIVE_REMOTE } from './i18n-catalogs.mjs';

const scripts = root =>
  !existsSync(root)
    ? []
    : readdirSync(root, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && /\.m?js$/.test(entry.name))
        .map(entry => {
          const path = join(entry.parentPath, entry.name);
          return { path: relative(root, path), source: readFileSync(path, 'utf8') };
        });

/**
 * The scripts of one built app, by side. The server is the Cloudflare worker plus Vite's SSR output,
 * which the worker imports instead of inlining in some builds (Recipes).
 */
export function readBuild(app, root = 'dist/apps') {
  const output = scripts(join(root, app, 'analog/public'));
  return {
    server: [
      ...output.filter(file => file.path.startsWith('_worker.js')),
      ...scripts(join(root, app, 'ssr')),
    ],
    client: output.filter(file => !file.path.startsWith('_worker.js')),
  };
}

/**
 * Both sides must carry the expected `{locale}` URL template. A build expected to be live must carry
 * no loopback catalog URL at all. The reverse is not required: the live URL stays in a fixture build
 * as the unreachable right-hand side of `override || live` (packages/shared/i18n/project.ts).
 *
 * @param {{ server: {path: string, source: string}[], client: {path: string, source: string}[] }} build
 */
export function originProblems(build, expected) {
  const problems = ['server', 'client']
    .filter(side => !build[side].some(file => file.source.includes(expected)))
    .map(side => `no ${side} script reads ${expected}`);
  if (expected === LIVE_REMOTE) {
    for (const file of [...build.server, ...build.client]) {
      if (/https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/i18n\//.test(file.source)) {
        problems.push(`${file.path} reads catalogs from a loopback server`);
      }
    }
  }
  return problems;
}
