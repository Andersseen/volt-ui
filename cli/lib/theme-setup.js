// Does any stylesheet of the consumer load Volt's tokens? Guidance for `volt init`, `volt add` and
// `volt composition|starter add`:
// it reads, never writes, and never changes an exit code.
//
// Copied components use utilities such as `bg-primary`. Tailwind generates one only when the
// stylesheet that imports `tailwindcss` also reaches the token (`--color-primary`), so that is the
// question asked: starting at each stylesheet that loads Tailwind, do its imports reach the package
// theme, a copied theme file, or the application's own definition of the token? Theme files that sit
// in the project without being imported therefore still get the notice.

const fs = require('fs');
const path = require('path');
const { DEFAULT_THEME_DIR } = require('./theme');
const { resolveProject } = require('./project');

const DEFAULT_THEME = 'volt-sharp';
const DEFAULT_STYLESHEET = 'src/styles.css';
const STYLESHEET = /\.(css|scss|sass|less|pcss|postcss)$/;
const SKIPPED = new Set(['node_modules', 'dist', 'build', 'out', 'coverage', 'tmp', 'www']);
const MAX_DEPTH = 8;
const MAX_FILES = 2000;

const IMPORT = /@(?:import|use|forward)\s+(?:url\(\s*)?(['"])([^'"]+)\1/g;
const TAILWIND = /^tailwindcss(\/|$)/;
const PACKAGE_THEME = /^~?@voltui\/components\/themes(\.css$|\/)/;
const TOKEN = /--color-primary\s*:/;

const posix = file => file.split(path.sep).join('/');

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '');
  } catch {
    return null;
  }
}

/** Stylesheets of a package, without its dependencies, build output or dot folders. */
function stylesheets(root) {
  const found = [];
  const walk = (dir, depth) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (found.length >= MAX_FILES) return;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (depth < MAX_DEPTH && !entry.name.startsWith('.') && !SKIPPED.has(entry.name))
          walk(full, depth + 1);
      } else if (STYLESHEET.test(entry.name)) found.push(full);
    }
  };
  walk(root, 0);
  return found.sort();
}

const isFile = file => {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
};

/** The file an import names: relative to the importer, or in a node_modules above it. */
function resolveImport(specifier, from) {
  const candidates = [path.resolve(path.dirname(from), specifier)];
  if (!specifier.startsWith('.')) {
    for (let dir = path.dirname(from); ; dir = path.dirname(dir)) {
      candidates.push(path.join(dir, 'node_modules', specifier.replace(/^~/, '')));
      if (path.dirname(dir) === dir) break;
    }
  }
  for (const base of candidates) {
    const partial = path.join(path.dirname(base), `_${path.basename(base)}`);
    const match = [base, `${base}.css`, `${base}.scss`, partial, `${partial}.scss`].find(isFile);
    if (match) return match;
  }
  return null;
}

/** Whether a stylesheet, through its imports, loads Tailwind and Volt's tokens. */
function inspect(entry) {
  const seen = new Set();
  const result = { tailwind: false, theme: false };
  const visit = file => {
    if (seen.has(file)) return;
    seen.add(file);
    const text = readText(file);
    if (text === null) return;
    if (TOKEN.test(text)) result.theme = true;
    for (const [, , specifier] of text.replace(/^\s*\/\/.*$/gm, '').matchAll(IMPORT)) {
      if (TAILWIND.test(specifier)) result.tailwind = true;
      else if (PACKAGE_THEME.test(specifier)) result.theme = true;
      else {
        const target = resolveImport(specifier, file);
        if (target) visit(target);
      }
    }
  };
  visit(entry);
  return result;
}

/**
 * @returns {{ configured: boolean, stylesheet: string }} `stylesheet` is where the theme belongs:
 *   the one that loads Tailwind, else the conventional `src/styles.css` (which may not exist).
 */
function detectThemeSetup(root) {
  const inspected = stylesheets(root).map(file => ({ file, ...inspect(file) }));
  const entries = inspected.filter(sheet => sheet.tailwind);
  const fallback = path.join(root, DEFAULT_STYLESHEET);
  const conventional = entries.find(sheet => sheet.file === fallback);
  return {
    configured: entries.some(sheet => sheet.theme),
    stylesheet: (conventional || entries[0] || { file: fallback }).file,
  };
}

/** Where a plain `volt theme add` run from `cwd` writes, or null when it could not choose. */
function defaultThemeDir(cwd) {
  try {
    return path.join(
      resolveProject({ cwd, destination: null }).packageDir || cwd,
      DEFAULT_THEME_DIR
    );
  } catch {
    return null;
  }
}

function formatThemeGuidance(setup, { root, cwd = process.cwd(), mode = 'copy' }) {
  const intro = [
    '⚠️  No stylesheet in this project loads a Volt UI theme.',
    '   Without one, utilities such as `bg-primary` do not exist and components render without colours.',
  ];
  const addLine = `   - Add this line to ${posix(path.relative(cwd, setup.stylesheet))}, after \`@import 'tailwindcss';\`:`;
  // The package brings its theme, and the import also registers the package's classes with Tailwind.
  if (mode === 'package')
    return [...intro, addLine, "       @import '@voltui/components/themes.css';"].join('\n');
  const themeDir = path.join(root, DEFAULT_THEME_DIR);
  const relativeDir = posix(path.relative(cwd, themeDir));
  const destination = defaultThemeDir(cwd) === themeDir ? '' : ` --path=${relativeDir}`;
  const entry = path.join(themeDir, 'presets', `${DEFAULT_THEME}.css`);
  const fromSheet = posix(path.relative(path.dirname(setup.stylesheet), entry));
  const specifier = fromSheet.startsWith('.') ? fromSheet : `./${fromSheet}`;
  const lines = [...intro];
  if (!fs.existsSync(entry)) {
    lines.push(
      '   - Copy the default theme:',
      `       npx @voltui/cli theme add ${DEFAULT_THEME}${destination}`
    );
  }
  lines.push(addLine, `       @import '${specifier}';`);
  return lines.join('\n');
}

/**
 * The notice to print for a package, or null when its theme is loaded. `mode` is how the project uses
 * Volt: `copy` points at a copied theme, `package` at the one inside `@voltui/components`.
 */
function themeNotice(root, cwd = process.cwd(), mode = 'copy') {
  const setup = detectThemeSetup(root);
  return setup.configured ? null : formatThemeGuidance(setup, { root, cwd, mode });
}

module.exports = { detectThemeSetup, formatThemeGuidance, themeNotice };
