// Terminal side of `volt theme`. Returns the exit code; `diff` uses 0 same, 1 differs, 2 error.

const fs = require('fs');
const path = require('path');
const theme = require('./theme');
const { applyPlan } = require('./apply-plan');
const { resolveProject } = require('./project');
const { COMMANDS } = require('./args');

const ACTIONS = ['list', 'info', 'add', 'diff'];

const relative = (from, to) => path.relative(from, to).split(path.sep).join('/') || '.';

/** The theme folder: --path, else src/styles/volt of the application package. Nothing is created. */
function themeDir(flags, cwd) {
  if (flags.path) return path.resolve(cwd, flags.path);
  const project = resolveProject({ cwd, destination: null });
  return path.join(project.packageDir || cwd, theme.DEFAULT_THEME_DIR);
}

/** How to load what was written. Read-only: the consumer edits their own stylesheet. */
function integration(plan, cwd) {
  const project = resolveProject({ cwd, destination: plan.targetDir });
  const root = project.packageDir || cwd;
  const stylesheet = ['src/styles.css', 'src/styles.scss']
    .map(file => path.join(root, file))
    .find(file => fs.existsSync(file));
  const from = path.dirname(stylesheet || path.join(root, 'src/styles.css'));
  const entries = plan.themes.map(entry => {
    const rel = relative(from, path.join(plan.targetDir, entry.entry));
    return `  @import '${rel.startsWith('.') ? rel : `./${rel}`}';`;
  });
  const lines = [
    `Load it from your global stylesheet (${relative(cwd, stylesheet || path.join(root, 'src/styles.css'))}); Volt does not edit it:`,
    "  @import 'tailwindcss';",
    ...(plan.themes.length > 1
      ? [entries[0], '  (import one of them, or add "all" instead)']
      : entries),
  ];
  if (stylesheet && /@voltui\/components\/themes/.test(fs.readFileSync(stylesheet, 'utf-8'))) {
    lines.push(
      '',
      '⚠️  That stylesheet also imports a @voltui/components theme. Keep one theme entry point:',
      '   replace that import with the line above, and keep an @source for the packaged components:',
      `   @source '${relative(from, path.join(root, 'node_modules/@voltui/components/fesm2022'))}';`
    );
  }
  return lines.join('\n');
}

function describe(entry) {
  if (entry.kind === 'preset') return `${entry.color} palette, ${entry.style} style`;
  if (entry.kind === 'all') return 'every palette and style, for runtime switching';
  return 'the token contract only, without page colours or scrollbars';
}

function runThemeCommand(positionals, flags, { cwd, manifest, out, err }) {
  const [action, ...ids] = positionals;
  const json = !!flags.json;
  const failureCode = action === 'diff' ? 2 : 1;
  const print = value => out(JSON.stringify(value, null, 2));
  try {
    if (!ACTIONS.includes(action)) {
      throw new theme.ThemeError(`Usage: ${COMMANDS.theme.usage}`, 'INVALID_ARGUMENTS');
    }
    if (action === 'list') {
      const themes = theme.listThemes();
      if (json) print(themes);
      else {
        out('Available themes:');
        for (const entry of themes) out(`  ${entry.id.padEnd(16)} ${describe(entry)}`);
      }
      return 0;
    }
    if (action === 'info') {
      if (ids.length !== 1) {
        throw new theme.ThemeError('"volt theme info" takes one theme.', 'INVALID_ARGUMENTS');
      }
      const entry = theme.findTheme(ids[0]);
      const files = [...theme.referenceFiles([entry]).keys()];
      if (json) print({ ...entry, files });
      else {
        out(`${entry.id}: ${describe(entry)}`);
        out(`Entry file: ${entry.entry}`);
        files.forEach(file => out(`  ${file}`));
      }
      return 0;
    }

    const targetDir = themeDir(flags, cwd);
    const displayDir = relative(cwd, targetDir);

    if (action === 'diff') {
      const report = theme.diffThemes({ themeIds: ids, targetDir, displayDir, manifest });
      if (json) print(report);
      else out(theme.formatThemeDiff(report));
      return report.differences ? 1 : 0;
    }

    const dryRun = !!flags['dry-run'];
    const plan = theme.planThemeAdd({
      themeIds: ids,
      targetDir,
      manifest,
      force: !!flags.force,
      track: !!flags.track,
    });
    const summary = {
      schemaVersion: 1,
      dryRun,
      themes: plan.themes.map(entry => entry.id),
      target: displayDir,
      files: plan.files.map(file => ({ path: file.relPath, action: file.action })),
      provenance: plan.provenance.action,
    };
    if (!json) {
      if (dryRun) out('Dry run: nothing is written.');
      for (const file of plan.files)
        out(`  ${file.action.padEnd(8)} ${displayDir}/${file.relPath}`);
    }
    if (plan.conflicts.length > 0) {
      const message =
        `${dryRun ? 'The real command would refuse to overwrite' : 'Refusing to overwrite'} theme file(s) you changed:\n` +
        plan.conflicts.map(file => `  - ${displayDir}/${file.relPath}`).join('\n') +
        `\nNothing was written. See the difference: volt theme diff ${plan.themes.map(t => t.id).join(' ')} --path=${displayDir}` +
        '\nTo replace them, review it and re-run with --force.';
      if (json) print({ ...summary, error: { code: 'CONFLICT', message } });
      else err(`❌ ${message}`);
      return 1;
    }
    if (!dryRun) applyPlan(plan);
    if (json) print(summary);
    else {
      if (!dryRun) out(`\n✅ Theme files are in ${displayDir}. They are yours.`);
      out(`\n${integration(plan, cwd)}`);
    }
    return 0;
  } catch (error) {
    if (json)
      print({ schemaVersion: 1, error: { code: error.code || 'ERROR', message: error.message } });
    err(`❌ ${error.message}`);
    return failureCode;
  }
}

module.exports = { runThemeCommand };
