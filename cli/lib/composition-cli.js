// `volt composition list|info|add|diff` and `volt starter list|info|add|diff`.
//
// A starter is a composition of kind `starters` whose blueprint lists the compositions it imports;
// `volt starter add admin` is `volt composition add starters/admin`. Both share one plan, one
// write (applyPlan) and one dependency install.
//
// Exit codes: 0 success; 1 failure (add, list, info) or differences found (diff); 2 invalid input
// or operational error for diff, as for `volt diff`. With --json, stdout carries only JSON.

const fs = require('fs');
const path = require('path');
const core = require('./core');
const { PlanError } = require('./add-plan');
const { applyPlan } = require('./apply-plan');
const { resolveProject, ProjectError } = require('./project');
const { installBlockers, describeEntry, runInstall, displayInvocation } = require('./dependencies');
const { DiffError } = require('./diff');
const { themeNotice } = require('./theme-setup');
const registry = require('./composition-registry');
const records = require('./composition-provenance');
const { planComposition } = require('./composition-plan');
const { diffCompositions, formatCompositionReport } = require('./composition-diff');

const SUBCOMMANDS = {
  list: ['kind', 'group', 'search', 'component', 'base', 'json', 'help'],
  info: ['json', 'help'],
  add: ['path', 'ui', 'mode', 'base', 'install', 'dry-run', 'force', 'track', 'json', 'help'],
  diff: ['path', 'ui', 'mode', 'base', 'json', 'help'],
};

class CommandError extends Error {
  constructor(message, code = 'ERROR', exitCode = 1) {
    super(message);
    this.code = code;
    this.exitCode = exitCode;
  }
}

function display(dir, cwd = process.cwd()) {
  const rel = path.relative(cwd, dir);
  if (!rel) return '.';
  if (path.isAbsolute(rel)) return dir;
  return rel.startsWith('..')
    ? rel.split(path.sep).join('/')
    : `./${rel.split(path.sep).join('/')}`;
}

function checkFlags(group, sub, flags) {
  const allowed = SUBCOMMANDS[sub];
  for (const name of Object.keys(flags)) {
    if (!allowed.includes(name)) {
      throw new CommandError(
        `--${name} is not an option of "volt ${group} ${sub}". Valid options: ${allowed
          .filter(f => f !== 'help')
          .map(f => `--${f}`)
          .join(', ')}.`,
        'INVALID_ARGUMENTS'
      );
    }
  }
  if (flags.mode && !registry.MODES.includes(flags.mode)) {
    throw new CommandError(
      `Unknown --mode "${flags.mode}". Use --mode=package or --mode=copy.`,
      'INVALID_ARGUMENTS'
    );
  }
  if (flags.base !== undefined && !core.BASES.includes(flags.base)) {
    throw new CommandError(
      `Unknown --base "${flags.base}". Use ${core.BASES.map(b => `--base=${b}`).join(' or ')} (the headless backend; --mode chooses package or copy).`,
      'INVALID_ARGUMENTS'
    );
  }
  if (flags.kind && !registry.KINDS.includes(flags.kind)) {
    throw new CommandError(
      `Unknown --kind "${flags.kind}". Use one of: ${registry.KINDS.join(', ')}.`,
      'INVALID_ARGUMENTS'
    );
  }
  if (flags.ui && flags.mode === 'package') {
    throw new CommandError(
      '--ui names the copied components folder; it has no meaning with --mode=package.',
      'INVALID_ARGUMENTS'
    );
  }
}

/** Validated ids (accepting `starter` shorthands); unknown ones fail with suggestions, never as paths. */
function resolveRequested(group, positionals) {
  if (positionals.length === 0) {
    throw new CommandError(
      `Name at least one ${group === 'starter' ? 'starter' : 'composition'}. Run "volt ${group} list" to see them.`,
      'NO_COMPOSITIONS'
    );
  }
  const ids = [];
  const unknown = [];
  for (const raw of positionals) {
    const candidate = group === 'starter' && !raw.includes('/') ? `starters/${raw}` : raw;
    const id = registry.resolveId(candidate);
    if (!id || (group === 'starter' && !id.startsWith('starters/'))) unknown.push(raw);
    else ids.push(id);
  }
  if (unknown.length) {
    const lines = unknown.map(raw => {
      const suggestions = registry
        .suggestIds(raw)
        .filter(s => group !== 'starter' || s.startsWith('starters/'));
      const looksLikePath = /[\\/]/.test(raw) && !/^(blocks|layouts|recipes|starters)\//.test(raw);
      return (
        `Unknown ${group} "${raw}".` +
        (suggestions.length ? ` Did you mean ${suggestions.map(s => `"${s}"`).join(', ')}?` : '') +
        (looksLikePath ? ` A destination is passed with --path=${raw}.` : '')
      );
    });
    lines.push(`Run "volt ${group} list" to see every id. Nothing was written.`);
    throw new CommandError(lines.join('\n   '), 'UNKNOWN_COMPOSITION');
  }
  return [...new Set(ids)];
}

function project(cwd, flags) {
  try {
    // Destination rules of `volt add`: an explicit --path decides the package; otherwise the package
    // the command runs in (a workspace root that is not an application is refused, not guessed).
    return resolveProject({ cwd, destination: flags.path || null });
  } catch (err) {
    if (err instanceof ProjectError) throw new CommandError(err.message, err.code || 'PROJECT');
    throw err;
  }
}

function destinations(cwd, flags, proj) {
  const base = proj.packageDir || cwd;
  const root = flags.path ? path.resolve(cwd, flags.path) : path.join(base, 'src', 'app');
  const ui = flags.ui ? path.resolve(cwd, flags.ui) : path.join(base, 'src', 'app', 'ui');
  return { root, ui };
}

/**
 * The distribution mode: --mode, else what `.volt-compositions.json` records for these ids, else the
 * project: `@voltui/components` declared and no copied UI folder → package; a UI folder and no
 * declaration → copy. Anything else is ambiguous and must be stated.
 */
function resolveMode(flags, proj, root, ui, ids) {
  let recorded = null;
  try {
    const current = records.readCompositionRecord(root);
    if (current.exists) {
      const modes = [
        ...new Set(ids.map(id => current.record.compositions[id]?.mode).filter(Boolean)),
      ];
      if (modes.length === 1) recorded = modes[0];
    }
  } catch {
    // A corrupt record is reported by the planner with its own message.
  }
  if (flags.mode) {
    if (recorded && recorded !== flags.mode) {
      throw new CommandError(
        `${records.COMPOSITION_RECORD_FILE} records these compositions in ${recorded} mode, but --mode=${flags.mode} was given.`,
        'MODE_MISMATCH'
      );
    }
    return { mode: flags.mode, source: '--mode' };
  }
  if (recorded) return { mode: recorded, source: records.COMPOSITION_RECORD_FILE };
  const pkg = proj.packageJson || {};
  const declared = ['dependencies', 'devDependencies'].some(
    f => pkg[f] && pkg[f]['@voltui/components']
  );
  const copied = fs.existsSync(path.join(ui, 'index.ts'));
  if (declared && !copied)
    return { mode: 'package', source: 'package.json declares @voltui/components' };
  if (copied && !declared)
    return { mode: 'copy', source: `${display(ui)} holds copied components` };
  throw new CommandError(
    declared
      ? `Both @voltui/components (package.json) and copied components (${display(ui)}) are present. Pass --mode=package or --mode=copy.`
      : 'Cannot tell how this project uses Volt UI. Pass --mode=package (npm package @voltui/components) or --mode=copy (components copied with "volt add").',
    'MODE_REQUIRED'
  );
}

/**
 * The headless backend: --base, else what `.volt-compositions.json` records for these ids, else the
 * project's `volt.json` base (copy mode), else ng-primitives. A --base that contradicts the record is
 * an error: installed sources are never rewritten to switch engines.
 */
function resolveBackend(flags, proj, root, ids, mode) {
  let recorded = null;
  try {
    const current = records.readCompositionRecord(root);
    if (current.exists) {
      const found = [
        ...new Set(
          ids
            .map(id => current.record.compositions[id])
            .filter(Boolean)
            .map(entry => records.backendOf(entry))
        ),
      ];
      if (found.length === 1) recorded = found[0];
    }
  } catch {
    // A corrupt record is reported by the planner with its own message.
  }
  if (flags.base) {
    if (recorded && recorded !== flags.base) {
      throw new CommandError(
        `${records.COMPOSITION_RECORD_FILE} records these compositions with the ${recorded} backend, but --base=${flags.base} was given. ` +
          'Volt never rewrites installed sources to switch engines; add them to another --path instead.',
        'BACKEND_MISMATCH'
      );
    }
    return { backend: flags.base, source: '--base' };
  }
  if (recorded) return { backend: recorded, source: records.COMPOSITION_RECORD_FILE };
  if (mode === 'copy') {
    try {
      const config = core.readConfig(proj.configRoot);
      if (config && config.base) return { backend: config.base, source: 'volt.json' };
    } catch {
      // Reported by the planner.
    }
  }
  return { backend: core.DEFAULT_BASE, source: 'default' };
}

function describe(entry, versions) {
  return {
    id: entry.id,
    name: entry.name,
    description: entry.description,
    kind: entry.kind,
    group: entry.group,
    folder: entry.folder,
    files: entry.files.map(f => f.path),
    compositions: entry.compositions,
    components: entry.components,
    packages: entry.packages,
    modes: entry.modes,
    backends: entry.backends,
    unsupportedBackends: Object.fromEntries(
      core.BASES.filter(b => !entry.backends.includes(b)).map(b => [
        b,
        ((entry.unsupported || {})[b] || []).map(x => ({ ...x })),
      ])
    ),
    componentClosure: entry.componentClosure || entry.components,
    requires: entry.requires,
    url: entry.url,
    reference: { cli: versions.cli },
    ...(entry.applicationOwned ? { applicationOwned: entry.applicationOwned } : {}),
    install:
      entry.kind === 'starters'
        ? `volt starter add ${entry.slug}`
        : `volt composition add ${entry.id}`,
  };
}

function runList(group, flags, out) {
  const kind = group === 'starter' ? 'starters' : flags.kind;
  const items = registry
    .filterCompositions({
      kind,
      group: flags.group,
      query: flags.search,
      component: flags.component,
    })
    .filter(e => !flags.base || (e.backends || []).includes(flags.base));
  if (flags.json) {
    out(
      JSON.stringify(
        {
          schemaVersion: 1,
          count: items.length,
          items: items.map(e => ({
            id: e.id,
            kind: e.kind,
            group: e.group,
            name: e.name,
            description: e.description,
            components: e.components,
            compositions: e.compositions,
            backends: e.backends,
            url: e.url,
          })),
        },
        null,
        2
      )
    );
    return 0;
  }
  if (items.length === 0) {
    out(
      `No ${group === 'starter' ? 'starters' : 'compositions'} match. Run "volt ${group} list" without filters.`
    );
    return 0;
  }
  let lastKind = null;
  for (const e of items) {
    if (e.kind !== lastKind) {
      out(`\n${e.kind}`);
      lastKind = e.kind;
    }
    out(`  ${e.id.padEnd(30)} ${e.description}`);
  }
  out(
    `\n${items.length} item(s)${flags.base ? ` supporting the ${flags.base} backend` : ''}. Details: volt ${group} info <id>`
  );
  return 0;
}

function runInfo(group, ids, flags, out, manifest) {
  const versions = core.cliVersions(manifest);
  const { byId } = registry.loadRegistry();
  const described = ids.map(id => describe(byId.get(id), versions));
  if (flags.json) {
    out(JSON.stringify(described.length === 1 ? described[0] : described, null, 2));
    return 0;
  }
  for (const d of described) {
    out(`${d.id} — ${d.name}`);
    out(`  ${d.description}`);
    out(`  Kind: ${d.kind}${d.group ? ` (${d.group})` : ''}`);
    out(`  Files: ${d.folder}/{${d.files.join(', ')}}`);
    if (d.compositions.length) out(`  Includes: ${d.compositions.join(', ')}`);
    out(`  Components: ${d.components.join(', ') || '(none)'}`);
    out(`  Packages: ${d.packages.join(', ') || '(none besides Angular and Volt UI)'}`);
    out(`  Modes: ${d.modes.join(', ')} · Backends: ${d.backends.join(', ')}`);
    for (const [backend, blockers] of Object.entries(d.unsupportedBackends)) {
      out(`  Not with ${backend}:`);
      blockers.forEach(b => out(`    - ${b.component || b.composition}: ${b.reason}`));
    }
    if (d.backends.includes('quartz')) {
      out(
        '  Quartz (experimental): package mode imports @voltui/components/quartz and needs @quartz-headless/core and @quartz-headless/primitives.'
      );
    }
    out(`  Package mode needs @voltui/components >= ${d.requires['@voltui/components'].version}`);
    out(`  Reference: this @voltui/cli ${d.reference.cli || 'unknown'}`);
    out(`  Docs: ${d.url}`);
    if (d.applicationOwned) {
      out('  Your application owns:');
      d.applicationOwned.state.forEach(s => out(`    - ${s}`));
      out(`  Connect: ${d.applicationOwned.connect}`);
    }
    out(
      `  Install: ${d.install} [--mode=package|copy] [--base=${d.backends.join('|')}] [--path=<dir>] [--ui=<dir>] [--dry-run]`
    );
    out('');
  }
  return 0;
}

const LABEL = {
  create: 'create  ',
  reuse: 'reuse   ',
  replace: 'replace ',
  conflict: 'conflict',
  preserve: 'keep    ',
};
const NOTE = {
  create: '',
  reuse: ' (identical)',
  replace: ' (differs; replaced because of --force)',
  conflict: ' (differs from the reference)',
  preserve: ' (your customised copy; not replaced)',
};

function planSummary(plan, cwd) {
  const rel = f => display(f.targetPath, cwd);
  return {
    schemaVersion: 1,
    mode: plan.mode,
    backend: plan.backend,
    root: display(plan.root, cwd),
    ui: plan.ui ? display(plan.ui, cwd) : null,
    project: plan.project.packageDir,
    requested: plan.requested,
    compositions: plan.entries.map(e => e.id),
    components: plan.components,
    componentStatus: Object.fromEntries(
      Object.entries(plan.classification).map(([k, v]) => [k, v.status])
    ),
    files: plan.files.map(f => ({
      path: rel(f),
      action: f.action,
      owner: f.composition || f.component || 'shared',
    })),
    barrel: plan.barrel.path
      ? {
          path: display(plan.barrel.path, cwd),
          action: plan.barrel.action,
          added: plan.barrel.added,
        }
      : null,
    records: [plan.provenance, plan.record]
      .filter(r => r && r.action && r.action !== 'none')
      .map(r => ({ path: display(r.path, cwd), action: r.action })),
    dependencies: plan.assessment.entries.map(e => ({
      name: e.name,
      range: e.range,
      status: e.status,
      installed: e.installed || null,
      ...(e.reason ? { reason: e.reason } : {}),
    })),
    install: plan.installInvocation ? plan.installCommand : null,
    conflicts: plan.conflicts.map(rel),
    blockers: plan.blockers,
    notes: plan.notes,
  };
}

function printPlan(plan, out, cwd) {
  out(
    `Project: ${plan.projectLabel} (${plan.project.manager.name || 'ambiguous'} via ${plan.project.manager.source})`
  );
  out(`Mode: ${plan.mode}${plan.modeSource ? ` (${plan.modeSource})` : ''}`);
  out(
    `Backend: ${plan.backend}${plan.backendSource ? ` (${plan.backendSource})` : ''}${plan.backend === 'quartz' ? ' — experimental' : ''}`
  );
  out(
    `Compositions: ${plan.entries.map(e => e.id).join(', ')} → ${display(plan.root, cwd)}/<folder>/`
  );
  if (plan.ui)
    out(`Components: ${plan.components.join(', ') || '(none)'} → ${display(plan.ui, cwd)}`);
  out('Files:');
  for (const f of plan.files)
    out(`  ${LABEL[f.action]} ${display(f.targetPath, cwd)}${NOTE[f.action]}`);
  if (plan.barrel.path && plan.barrel.action !== 'unchanged') {
    out(
      `Barrel: ${plan.barrel.action} ${display(plan.barrel.path, cwd)} (${plan.barrel.added.join(', ')})`
    );
  }
  for (const r of [plan.provenance, plan.record]) {
    if (r && r.action && r.action !== 'none') out(`Record: ${r.action} ${display(r.path, cwd)}`);
  }
  out(plan.assessment.entries.length ? 'Dependencies:' : 'Dependencies: none');
  plan.assessment.entries.forEach(e => out(`  ${describeEntry(e)}`));
  plan.notes.forEach(n => out(`ℹ️  ${n}`));
}

function stopReasons(plan, { dryRun }) {
  const lines = [];
  if (plan.blockers.length) {
    lines.push(`${dryRun ? 'The real command would stop' : 'Stopped'} before writing anything:`);
    plan.blockers.forEach(b => lines.push(`  - ${b}`));
  }
  if (plan.conflicts.length) {
    lines.push(
      `${dryRun ? 'The real command would refuse' : 'Refusing'} to overwrite composition file(s) that differ from the reference:`,
      ...plan.conflicts.map(f => `  - ${display(f.targetPath)}`),
      'Keep your version (add the composition to another --path), compare it with "volt composition diff",',
      'or replace it with the reference by re-running with --force. Customised components are never replaced.'
    );
  }
  if (lines.length && !dryRun) lines.push('Nothing was written; your files are unchanged.');
  return lines;
}

/** What the project still lacks to show a composition with its styles. Reads only; never fails. */
function setupNotices(proj, mode, cwd) {
  const root = proj.packageDir || cwd;
  const tailwind = core.detectTailwindSetup(root);
  return [
    ...(tailwind.configured ? [] : [core.formatTailwindGuidance(tailwind, proj.manager.name)]),
    themeNotice(root, cwd, mode),
  ].filter(Boolean);
}

const COMPONENT = /@Component\(\{[\s\S]*?\bselector:\s*'([\w-]+)'[\s\S]*?\nexport class (\w+)/;

/**
 * How to show each requested composition: its import, as written from `src/app`, and its tag. Starters
 * are left out: they are mounted with their routes, which `applicationOwned.connect` explains.
 */
function usageOf(plan, cwd) {
  const app = path.join(plan.project.packageDir || cwd, 'src', 'app');
  return plan.entries
    .filter(entry => plan.requested.includes(entry.id) && entry.kind !== 'starters')
    .flatMap(entry => {
      const main = path.join(plan.root, entry.folder, entry.files[0].path);
      const [, selector, className] = COMPONENT.exec(fs.readFileSync(main, 'utf-8')) || [];
      if (!selector) return [];
      const from = path.relative(app, main).split(path.sep).join('/').replace(/\.ts$/, '');
      const specifier = from.startsWith('.') ? from : `./${from}`;
      return [
        {
          id: entry.id,
          className,
          selector,
          import: `import { ${className} } from '${specifier}';`,
        },
      ];
    });
}

function printUsage(usage, out) {
  if (usage.length === 0) return;
  out('\n👉 Show it, for example in src/app/app.ts:');
  usage.forEach(use => out(`     ${use.import}`));
  out(
    `   Add ${usage.map(use => `\`${use.className}\``).join(', ')} to the component's \`imports\` and this to its template:`
  );
  usage.forEach(use => out(`     <${use.selector} />`));
}

async function runAdd(group, ids, flags, ctx) {
  const { cwd, out, err, manifest } = ctx;
  const proj = project(cwd, flags);
  const { root, ui } = destinations(cwd, flags, proj);
  const { mode, source } = resolveMode(
    flags,
    proj,
    root,
    ui,
    registry.resolveIds(ids).map(e => e.id)
  );
  const { backend, source: backendSource } = resolveBackend(
    flags,
    proj,
    root,
    registry.resolveIds(ids).map(e => e.id),
    mode
  );
  let plan;
  try {
    plan = planComposition({
      ids,
      root,
      ui,
      mode,
      manifest,
      project: proj,
      force: !!flags.force,
      track: !!flags.track,
      backend,
      cwd,
    });
  } catch (e) {
    if (e instanceof PlanError || e instanceof registry.RegistryError)
      throw new CommandError(e.message, e.code);
    throw e;
  }
  plan.modeSource = source;
  plan.backendSource = backendSource;
  const dryRun = !!flags['dry-run'];
  const blockers = flags.install ? installBlockers(proj, plan.assessment) : [];
  const stops = stopReasons(plan, { dryRun });
  if (flags.install && blockers.length) {
    stops.push('--install cannot run safely:', ...blockers.map(b => `  - ${b}`));
  }

  if (dryRun) {
    if (flags.json)
      out(
        JSON.stringify(
          { ...planSummary(plan, cwd), dryRun: true, wouldWrite: stops.length === 0 },
          null,
          2
        )
      );
    else {
      out(`\n🔎 Dry run: nothing was written.\n`);
      printPlan(plan, out, cwd);
      if (plan.installInvocation) out(`Install: ${plan.installCommand}`);
      setupNotices(proj, plan.mode, cwd).forEach(notice => out(`\n${notice}`));
    }
    if (stops.length) {
      err(`\n❌ ${stops.join('\n')}`);
      return 1;
    }
    return 0;
  }
  if (stops.length) {
    if (flags.json) out(JSON.stringify({ ...planSummary(plan, cwd), written: false }, null, 2));
    const stop = new CommandError(stops.join('\n'), plan.blockers.length ? 'BLOCKED' : 'CONFLICT');
    stop.jsonPrinted = !!flags.json;
    throw stop;
  }

  try {
    applyPlan(plan);
  } catch (e) {
    throw new CommandError(e.message, 'WRITE_FAILED');
  }

  const written = plan.files.filter(f => f.action === 'create' || f.action === 'replace').length;
  // As with `volt add`: an explicit --base in copy mode is remembered for the copied UI folder, so a
  // later `volt add` there uses the same engine. Only when volt.json records no base yet.
  let recordedBase = null;
  if (plan.mode === 'copy' && flags.base) {
    let config = null;
    try {
      config = core.readConfig(proj.configRoot);
    } catch {
      config = null;
    }
    if (!config || !config.base) {
      core.writeConfig(flags.base, proj.configRoot);
      recordedBase = path.join(display(proj.configRoot, cwd), core.CONFIG_FILE);
    }
  }
  let installResult = null;
  let installError = null;
  if (flags.install) {
    try {
      installResult = runInstall(proj, plan.required, plan.assessment, {
        log: flags.json ? () => {} : out,
      });
    } catch (e) {
      installError = e;
    }
  }
  if (flags.json) {
    out(
      JSON.stringify(
        {
          ...planSummary(plan, cwd),
          written: true,
          usage: usageOf(plan, cwd),
          install: flags.install
            ? installError
              ? { ok: false, error: installError.message }
              : { ok: true, executed: !!(installResult && installResult.executed) }
            : plan.installInvocation
              ? { ok: null, command: plan.installCommand }
              : null,
        },
        null,
        2
      )
    );
  } else {
    out(`\n✅ Added ${plan.entries.map(e => e.id).join(', ')} (${plan.mode} mode)`);
    out(
      `   Files: ${written} written, ${plan.files.filter(f => f.action === 'reuse').length} identical, ${plan.files.filter(f => f.action === 'preserve').length} customised kept`
    );
    if (recordedBase) out(`   Recorded base "${flags.base}" in ${recordedBase}`);
    plan.notes.forEach(n => out(`ℹ️  ${n}`));
    for (const entry of plan.entries.filter(e => e.applicationOwned)) {
      out(`\n${entry.id}: ${entry.applicationOwned.connect}`);
    }
    if (plan.record.action !== 'none' && plan.record.action !== 'unchanged') {
      out(
        `\nCompare later with: volt ${group} diff ${plan.requested.map(id => (group === 'starter' ? id.split('/')[1] : id)).join(' ')}${flags.path ? ` --path=${flags.path}` : ''}`
      );
    }
    if (!flags.install && plan.installInvocation) {
      out(`\n⚠️  Install the missing dependencies: ${plan.installCommand}`);
    }
    setupNotices(proj, plan.mode, cwd).forEach(notice => out(`\n${notice}`));
    printUsage(usageOf(plan, cwd), out);
  }
  if (installError) {
    const manual = installError.invocation
      ? displayInvocation(installError.invocation)
      : plan.installCommand;
    const failed = new CommandError(
      `The composition files above were written, but installing dependencies failed:\n   ${installError.message}\n` +
        `   The written files stay in place (they are not rolled back), and the package manager may have changed\n` +
        `   the lockfile or node_modules. Install manually:\n     ${manual}`,
      'INSTALL_FAILED'
    );
    failed.jsonPrinted = !!flags.json;
    throw failed;
  }
  if (flags.install && !flags.json) {
    out(
      installResult && installResult.executed
        ? '\n✅ Dependencies installed and verified.'
        : '\n✅ Dependencies already installed in range.'
    );
  }
  return 0;
}

function runDiff(group, ids, flags, ctx) {
  const { cwd, out, manifest } = ctx;
  const proj = project(cwd, flags);
  const { root } = destinations(cwd, flags, proj);
  const ui = flags.ui ? path.resolve(cwd, flags.ui) : null;
  let report;
  try {
    report = diffCompositions({
      ids,
      root,
      displayRoot: display(root, cwd),
      mode: flags.mode || null,
      ui,
      backend: flags.base || null,
      manifest,
    });
  } catch (e) {
    if (
      e instanceof DiffError ||
      e instanceof records.CompositionRecordError ||
      e instanceof registry.RegistryError
    ) {
      throw new CommandError(e.message, e.code, 2);
    }
    throw e;
  }
  out(flags.json ? JSON.stringify(report, null, 2) : formatCompositionReport(report));
  return report.differences ? 1 : 0;
}

/** Runs one `volt composition|starter <sub>` invocation; returns the exit code. */
async function runCompositionCommand(group, positionals, flags, ctx) {
  const sub = positionals[0];
  const rest = positionals.slice(1);
  const json = !!flags.json;
  const isDiff = sub === 'diff';
  try {
    if (!sub || !SUBCOMMANDS[sub]) {
      throw new CommandError(
        `${sub ? `Unknown subcommand "${sub}". ` : ''}Usage: volt ${group} list|info|add|diff …  (volt help)`,
        'INVALID_ARGUMENTS'
      );
    }
    checkFlags(group, sub, flags);
    if (sub === 'list') {
      if (rest.length)
        throw new CommandError(
          `"volt ${group} list" takes no arguments; filter with --search.`,
          'INVALID_ARGUMENTS'
        );
      return runList(group, flags, ctx.out);
    }
    const ids = resolveRequested(group, rest);
    if (sub === 'info') return runInfo(group, ids, flags, ctx.out, ctx.manifest);
    if (sub === 'add') return await runAdd(group, ids, flags, ctx);
    return runDiff(group, ids, flags, ctx);
  } catch (e) {
    if (!(e instanceof CommandError) && !(e instanceof registry.RegistryError)) throw e;
    const exitCode = isDiff ? 2 : e.exitCode || 1;
    if (json && !e.jsonPrinted) {
      ctx.out(
        JSON.stringify({ schemaVersion: 1, error: { code: e.code, message: e.message } }, null, 2)
      );
    }
    ctx.err(`❌ ${e.message}`);
    return exitCode;
  }
}

module.exports = { runCompositionCommand, SUBCOMMANDS, CommandError, resolveMode };
