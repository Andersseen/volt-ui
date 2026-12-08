/**
 * What a consumer's project can actually do, for the MCP tools: which versions this server
 * describes, which ones npm serves, and whether a capability exists in the version a consumer says
 * they have. Plus the one place a CLI command is built from untrusted arguments.
 *
 * Every version fact comes from packages/shared/lib/release-capabilities.ts (explicit, checked
 * against the published artifacts by `pnpm check:published`) and the generated
 * release-availability file. Nothing here infers a capability from the source version.
 */
import { RELEASES } from '../../../../../../packages/shared/lib/release-availability.generated';
import {
  RELEASE_CAPABILITIES,
  capabilityStatus,
  compareVersions,
  type PackageName,
  type ReleaseCapability,
} from '../../../../../../packages/shared/lib/release-capabilities';

export interface ConsumerVersions {
  /** Installed @voltui/components (package mode). */
  readonly components?: string;
  /** The @voltui/cli the consumer runs (copy mode). */
  readonly cli?: string;
  /** Installed @voltui/agent. */
  readonly agent?: string;
}

const VERSION = /^\d+\.\d+\.\d+$/;

/** A plain release version, `1.3.3`; ranges and tags (`^1.3.0`, `latest`) are refused. */
export function isPlainVersion(value: string | undefined): value is string {
  return !!value && VERSION.test(value);
}

const INSTALLED_KEY: Record<PackageName, keyof ConsumerVersions> = {
  '@voltui/components': 'components',
  '@voltui/cli': 'cli',
  '@voltui/agent': 'agent',
};

export interface CapabilityReport {
  readonly id: string;
  readonly package: PackageName;
  readonly since: string;
  readonly summary: string;
  /** In npm's latest (as of the last site build). */
  readonly published: 'available' | 'unreleased' | 'unknown';
  /** In the version the consumer supplied, when they supplied one. */
  readonly installed?: 'available' | 'unavailable';
}

export function capabilityReport(
  capability: ReleaseCapability,
  installed: ConsumerVersions = {}
): CapabilityReport {
  const version = installed[INSTALLED_KEY[capability.package]];
  return {
    id: capability.id,
    package: capability.package,
    since: capability.since,
    summary: capability.summary,
    published: capabilityStatus(capability, RELEASES),
    ...(isPlainVersion(version)
      ? {
          installed:
            compareVersions(version, capability.since) >= 0
              ? ('available' as const)
              : ('unavailable' as const),
        }
      : {}),
  };
}

/** The version facts every answer is relative to, for get_project_info and friends. */
export function versionContext(installed: ConsumerVersions = {}) {
  return {
    describes: Object.fromEntries(Object.entries(RELEASES).map(([name, r]) => [name, r.source])),
    publishedOnNpm: Object.fromEntries(
      Object.entries(RELEASES).map(([name, r]) => [name, r.published])
    ),
    ...(Object.keys(installed).length ? { installed } : {}),
    note:
      'This server describes the source versions. "publishedOnNpm" is npm latest when the server was built. ' +
      'Equal numbers do not mean equal contents: merged work waits under the current version until the next release, ' +
      'so trust the capability list, not the number. ' +
      'Capabilities listed as unreleased are not in what `npm install` / `npx` get today; pass your installed versions ' +
      '(componentsVersion, cliVersion) to be told what your project has.',
    capabilities: RELEASE_CAPABILITIES.map(c => capabilityReport(c, installed)),
  };
}

// ---------------------------------------------------------------------------------------------
// CLI commands
// ---------------------------------------------------------------------------------------------

export type ThemeAction = 'theme-list' | 'theme-info' | 'theme-add' | 'theme-diff';
export type CliAction = 'init' | 'add' | 'diff' | 'list' | ThemeAction;

export interface CliCommandRequest {
  readonly action: CliAction;
  /** One or more component keys (add, diff). */
  readonly components: readonly string[];
  readonly targetDir?: string;
  readonly track?: boolean;
  readonly json?: boolean;
  /** Headless backend (`--base`); omitted = the project's recorded one, else ng-primitives. */
  readonly base?: 'ng-primitives' | 'quartz';
  /** The @voltui/cli version the command is for; default: what the server describes. */
  readonly cliVersion?: string;
  /** Theme actions: presets (`volt-sharp`), `all` or `tokens`. */
  readonly themes?: readonly string[];
  /** `theme-add` only: print the plan, write nothing. */
  readonly dryRun?: boolean;
  /** `theme-add` only: overwrite theme files that were edited. */
  readonly force?: boolean;
}

export interface CliCommand {
  /** The command for a POSIX shell, every argument quoted where needed. */
  readonly command: string;
  /** The same command as an argument vector, for a process API (no shell involved). */
  readonly argv: readonly string[];
  /** Release capabilities the command relies on. */
  readonly requires: readonly string[];
  readonly notes: readonly string[];
  /**
   * Present when npm latest (or the supplied version) lacks something the command relies on: what
   * is missing and, where one exists, an equivalent command for the version that can be installed.
   */
  readonly availability?: {
    readonly status: 'unreleased' | 'unknown';
    readonly missing: readonly CapabilityReport[];
    readonly publishedAlternative?: { readonly command: string; readonly argv: readonly string[] };
  };
}

export interface CliCommandError {
  readonly error: string;
  readonly suggestions?: Record<string, readonly string[]>;
  readonly missing?: readonly CapabilityReport[];
}

/** Characters a POSIX shell leaves alone in a word. */
const SAFE_WORD = /^[A-Za-z0-9_./=@%+:,-]+$/;

/** Quotes one argument for a POSIX shell: `my dir` → `'my dir'`, `it's` → `'it'\''s'`. */
export function shellQuote(arg: string): string {
  if (arg !== '' && SAFE_WORD.test(arg)) return arg;
  return `'${arg.replace(/'/g, `'\\''`)}'`;
}

/** Levenshtein distance, for "did you mean". */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

function suggest(name: string, known: readonly string[]): string[] {
  const lower = name.toLowerCase();
  return known
    .map(key => ({ key, d: distance(lower, key) }))
    .filter(({ key, d }) => d <= 2 || key.includes(lower) || lower.includes(key))
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map(({ key }) => key);
}

const PREFIX = ['npx', '@voltui/cli'];

/**
 * Builds a CLI command from untrusted tool arguments. Never executes anything.
 *
 * Validation: component names must be known keys (with suggestions otherwise); the target directory
 * must be a relative or absolute path without control characters, a leading `-`, or a `..` segment
 * that climbs out of the project. Shell-special characters are quoted, not stripped, and `argv`
 * carries the unquoted vector for callers that spawn without a shell.
 *
 * Version awareness: each flag and action maps to a release capability. With `cliVersion`, a
 * capability that version lacks is an error naming what is missing (with the equivalent where one
 * exists). Without it, the command describes the source (as before) and `availability` says what
 * npm latest lacks.
 */
export function buildCliCommand(
  request: CliCommandRequest,
  knownComponents: readonly string[]
): CliCommand | CliCommandError {
  const { action, components, targetDir, track, json, base, cliVersion } = request;

  if (cliVersion !== undefined && !isPlainVersion(cliVersion)) {
    return { error: `cliVersion must be a plain version such as "1.3.3", not "${cliVersion}"` };
  }
  if (action.startsWith('theme-')) return buildThemeCommand(request);
  if (request.themes?.length || request.dryRun || request.force) {
    return { error: 'themes, dryRun and force apply only to the theme actions' };
  }
  if ((action === 'add' || action === 'diff') && components.length === 0) {
    return { error: `component is required for the "${action}" action` };
  }
  if ((action === 'init' || action === 'list') && components.length > 0) {
    return { error: `"${action}" takes no component` };
  }
  if (action === 'list' && targetDir) return { error: '"list" takes no targetDir' };
  if (track && action !== 'add') return { error: 'track applies only to the "add" action' };
  if (json && action !== 'diff') return { error: 'json applies only to the "diff" action' };
  if (base && base !== 'ng-primitives' && base !== 'quartz') {
    return { error: 'base must be "ng-primitives" or "quartz"' };
  }

  const unknown = components.filter(name => !knownComponents.includes(name));
  if (unknown.length) {
    return {
      error: `Unknown component${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Use list_components or find_components for valid keys.`,
      suggestions: Object.fromEntries(unknown.map(name => [name, suggest(name, knownComponents)])),
    };
  }
  const unique = [...new Set(components)];

  if (targetDir !== undefined) {
    if (!targetDir.trim()) return { error: 'targetDir is empty' };
    // eslint-disable-next-line no-control-regex
    if (/[\u0000-\u001f\u007f]/.test(targetDir)) {
      return { error: 'targetDir contains a control character (newline, tab, NUL…)' };
    }
    if (targetDir.startsWith('-')) {
      return { error: 'targetDir starts with "-" and would be read as an option' };
    }
    if (targetDir.split(/[\\/]/).includes('..')) {
      return { error: 'targetDir must not contain ".." segments; give a path inside the project' };
    }
  }

  const requires: string[] = [];
  if (targetDir !== undefined) requires.push('cli.path');
  if (action === 'diff') requires.push('cli.diff');
  if (track) requires.push('cli.track');
  if (action === 'add' && unique.length > 1) requires.push('cli.multi-add');
  if (base) requires.push('cli.base');

  const capabilities = requires.map(id => RELEASE_CAPABILITIES.find(c => c.id === id)!);
  const supplied = cliVersion ? { cli: cliVersion } : {};
  const reports = capabilities.map(c => capabilityReport(c, supplied));

  const build = (usePath: boolean) => {
    const argv = [
      ...PREFIX,
      action,
      ...unique,
      ...(targetDir !== undefined ? (usePath ? [`--path=${targetDir}`] : [targetDir]) : []),
      ...(track ? ['--track'] : []),
      ...(json ? ['--json'] : []),
      ...(base ? [`--base=${base}`] : []),
    ];
    return { argv, command: argv.map(shellQuote).join(' ') };
  };

  const notes: string[] = [];
  if (action === 'diff') {
    notes.push(
      'Compares with the source inside the @voltui/cli version that runs (pin one with npx @voltui/cli@<version>), not the latest on npm. Read-only: exit 0 no differences, 1 differences, 2 error. Copies added with --track report who changed each file; others report unknown origin.'
    );
  }

  if (base === 'quartz') {
    notes.push(
      'Quartz is experimental. A folder that already holds ng-primitives copies is refused, and the choice is recorded in volt.json. On Angular 22, npm needs --legacy-peer-deps (Quartz 0.16.0 declares ^21 peers).'
    );
  }

  // A supplied version is authoritative: what it lacks is an error, not a guess.
  if (cliVersion) {
    const lacking = reports.filter(r => r.installed === 'unavailable');
    const onlyPath = lacking.length > 0 && lacking.every(r => r.id === 'cli.path');
    const multiOnly = lacking.length > 0 && lacking.every(r => r.id === 'cli.multi-add');
    if (lacking.length && !onlyPath && !multiOnly) {
      return {
        error: `@voltui/cli ${cliVersion} cannot run this: ${lacking
          .map(r => `${r.summary} (needs ${r.since})`)
          .join(' ')} Upgrade the CLI once ${lacking[0].since} is on npm, or do without it.`,
        missing: lacking,
      };
    }
    // --path has a positional equivalent every version understands.
    const { argv, command } = build(!onlyPath && !lacking.some(r => r.id === 'cli.path'));
    if (lacking.some(r => r.id === 'cli.multi-add')) {
      notes.push(
        `@voltui/cli ${cliVersion} can refuse a multi-component add when one component's dependency was copied earlier in the same command (tooltip, then sidebar). If it does, run one component per command.`
      );
    }
    if (lacking.some(r => r.id === 'cli.path')) {
      notes.push(
        `@voltui/cli ${cliVersion} has no --path; the destination is the positional last argument.`
      );
    }
    return { command, argv, requires, notes };
  }

  const { argv, command } = build(true);
  const missing = reports.filter(r => r.published !== 'available');
  if (!missing.length) return { command, argv, requires, notes };

  const alternativePossible = missing.every(r => r.id === 'cli.path' || r.id === 'cli.multi-add');
  return {
    command,
    argv,
    requires,
    notes,
    availability: {
      status: missing.some(r => r.published === 'unknown') ? 'unknown' : 'unreleased',
      missing,
      ...(alternativePossible ? { publishedAlternative: build(false) } : {}),
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Theme commands
// ---------------------------------------------------------------------------------------------

const THEME_COLORS = ['volt', 'ember', 'sage', 'dusk', 'glacier'];
const THEME_STYLES = ['sharp', 'soft', 'brutal', 'ghost', 'retro'];
/** What `volt theme` accepts: the 25 presets, `all` and `tokens`. */
export const THEME_NAMES: readonly string[] = [
  ...THEME_COLORS.flatMap(color => THEME_STYLES.map(style => `${color}-${style}`)),
  'all',
  'tokens',
];

/**
 * `volt theme list|info|add|diff`: the theme CSS as files the application owns. The same files serve
 * both headless backends and both distributions, so there is no `--base`; the answer says so instead
 * of inventing a flag. The whole command needs `cli.theme`: with a `cliVersion` that lacks it the
 * answer is an error with the import that works today, never a command that cannot run.
 */
function buildThemeCommand(request: CliCommandRequest): CliCommand | CliCommandError {
  const { targetDir, track, json, base, cliVersion, dryRun, force } = request;
  const sub = request.action.slice('theme-'.length) as 'list' | 'info' | 'add' | 'diff';
  const themes = [...new Set(request.themes ?? [])];
  if (request.components.length) {
    return { error: 'theme actions take themes, not components' };
  }
  if (sub === 'list' && themes.length) return { error: '"theme-list" takes no themes' };
  if (sub === 'info' && themes.length !== 1)
    return { error: '"theme-info" takes exactly one theme' };
  if ((sub === 'add' || sub === 'diff') && !themes.length) {
    return {
      error: `"theme-${sub}" needs at least one theme (a preset such as "volt-sharp", "all" or "tokens")`,
    };
  }
  const unknown = themes.filter(name => !THEME_NAMES.includes(name));
  if (unknown.length) {
    return {
      error: `Unknown theme${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. A theme is <color>-<style> (${THEME_COLORS.join(', ')} × ${THEME_STYLES.join(', ')}), "all" or "tokens".`,
      suggestions: Object.fromEntries(unknown.map(name => [name, suggest(name, THEME_NAMES)])),
    };
  }
  if (targetDir !== undefined && (sub === 'list' || sub === 'info')) {
    return { error: `"theme-${sub}" takes no targetDir` };
  }
  const problem = checkDir('targetDir', targetDir);
  if (problem) return { error: problem };
  for (const [flag, value] of Object.entries({ track, dryRun, force })) {
    if (value && sub !== 'add') return { error: `${flag} applies only to "theme-add"` };
  }

  const capability = RELEASE_CAPABILITIES.find(c => c.id === 'cli.theme')!;
  const report = capabilityReport(capability, cliVersion ? { cli: cliVersion } : {});
  const fallback =
    "Works with any published version: keep the theme in the package, `npm install @voltui/components` and `@import '@voltui/components/themes.css';` after `@import 'tailwindcss';` (a copy-only application installs the package for its CSS alone).";
  if (cliVersion && report.installed === 'unavailable') {
    return {
      error: `@voltui/cli ${cliVersion} has no "volt theme" command (needs ${capability.since}). ${fallback}`,
      missing: [report],
    };
  }
  const argv = [
    ...PREFIX,
    'theme',
    sub,
    ...themes,
    ...(targetDir !== undefined ? [`--path=${targetDir}`] : []),
    ...(dryRun ? ['--dry-run'] : []),
    ...(force ? ['--force'] : []),
    ...(track ? ['--track'] : []),
    ...(json ? ['--json'] : []),
  ];
  const notes: string[] = [];
  if (sub === 'add') {
    notes.push(
      "Default destination: src/styles/volt. Your stylesheet is never edited: the command prints the @import to add after @import 'tailwindcss'. Keep exactly one theme entry point; if the application still uses packaged components, keep Tailwind scanning them with @source. A Theme Studio export is imported after either kind of theme, unchanged."
    );
    notes.push(
      'Package mode does not need this command: @voltui/components/themes.css already ships the theme. Owning the theme files is for a copy-only application, or one that wants to edit them.'
    );
  }
  if (sub === 'diff') {
    notes.push(
      'Read-only: exit 0 same, 1 differs, 2 error. Themes added with --track report who changed each file.'
    );
  }
  if (base) {
    notes.push(
      `The theme files are the same for ng-primitives and Quartz, so "volt theme" has no --base; "${base}" changes nothing here.`
    );
  }
  const result = { command: argv.map(shellQuote).join(' '), argv, requires: ['cli.theme'], notes };
  if (cliVersion || report.published === 'available') return result;
  return {
    ...result,
    notes: [...notes, fallback],
    availability: {
      status: report.published === 'unknown' ? 'unknown' : 'unreleased',
      missing: [report],
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Composition and starter commands
// ---------------------------------------------------------------------------------------------

export type CompositionAction = 'list' | 'info' | 'add' | 'diff';

export interface CompositionCommandRequest {
  /** `composition` (blocks, layouts, patterns) or `starter` (application starters). */
  readonly target: 'composition' | 'starter';
  readonly action: CompositionAction;
  /** Catalog ids (`recipes/settings-form`) or, for starters, slugs (`admin`). */
  readonly ids: readonly string[];
  readonly mode?: 'package' | 'copy';
  /** Headless backend (`--base`); omitted = the project's recorded one, else ng-primitives. */
  readonly base?: 'ng-primitives' | 'quartz';
  /** Composition root (`--path`), relative to the project. */
  readonly path?: string;
  /** Copied components folder (`--ui`), copy mode only. */
  readonly ui?: string;
  readonly track?: boolean;
  readonly dryRun?: boolean;
  readonly install?: boolean;
  readonly force?: boolean;
  readonly json?: boolean;
  readonly cliVersion?: string;
}

function checkDir(label: string, value: string | undefined): string | null {
  if (value === undefined) return null;
  if (!value.trim()) return `${label} is empty`;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return `${label} contains a control character`;
  if (value.startsWith('-')) return `${label} starts with "-" and would be read as an option`;
  if (value.startsWith('/') || /^[a-zA-Z]:/.test(value)) {
    return `${label} must be relative to the project`;
  }
  if (value.split(/[\\/]/).includes('..')) return `${label} must not contain ".." segments`;
  return null;
}

/**
 * Builds a `volt composition …` / `volt starter …` command from untrusted tool arguments. Never
 * executes anything. Ids must be known (with suggestions otherwise); flag combinations are the ones
 * the CLI accepts; both commands need @voltui/cli `cli.composition` / `cli.starter`, so with a
 * `cliVersion` that lacks them the answer is an error with the manual fallback, never a command
 * that cannot run.
 */
export function buildCompositionCommand(
  request: CompositionCommandRequest,
  known: {
    readonly compositions: readonly string[];
    readonly starters: readonly string[];
    /** Supported backends and blockers per id (composition id or starter slug). */
    readonly backends?: Readonly<
      Record<
        string,
        { readonly supported: readonly string[]; readonly blockers: readonly string[] }
      >
    >;
  }
): CliCommand | CliCommandError {
  const {
    target,
    action,
    ids,
    mode,
    base,
    path,
    ui,
    track,
    dryRun,
    install,
    force,
    json,
    cliVersion,
  } = request;
  if (cliVersion !== undefined && !isPlainVersion(cliVersion)) {
    return { error: `cliVersion must be a plain version such as "1.4.0", not "${cliVersion}"` };
  }
  if (action === 'list' && ids.length) return { error: '"list" takes no ids' };
  if (action !== 'list' && ids.length === 0) return { error: `"${action}" needs at least one id` };
  const pool = target === 'starter' ? known.starters : known.compositions;
  const unknown = ids.filter(id => !pool.includes(id));
  if (unknown.length) {
    return {
      error: `Unknown ${target}${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Use find_compositions for valid ids.`,
      suggestions: Object.fromEntries(unknown.map(id => [id, suggest(id, pool)])),
    };
  }
  const addOnly = { track, dryRun, install, force };
  for (const [flag, value] of Object.entries(addOnly)) {
    if (value && action !== 'add') return { error: `${flag} applies only to "add"` };
  }
  if ((path || ui || mode) && (action === 'list' || action === 'info')) {
    return { error: `"${action}" takes no path, ui or mode` };
  }
  if (ui && mode === 'package') return { error: 'ui applies only to mode "copy"' };
  if (base && action === 'info') return { error: '"info" takes no base: it lists every backend' };
  if (base && base !== 'ng-primitives' && base !== 'quartz') {
    return { error: 'base must be "ng-primitives" or "quartz"' };
  }
  if (base && action === 'add') {
    // Never produce a Quartz install for an entry whose closure Quartz does not support.
    const refused = ids
      .map(id => ({ id, support: known.backends?.[id] }))
      .filter(({ support }) => support && !support.supported.includes(base));
    if (refused.length) {
      return {
        error: refused
          .map(
            ({ id, support }) =>
              `${id} does not support the ${base} backend${support!.blockers.length ? ` (${support!.blockers.join('; ')})` : ''}`
          )
          .join('. '),
        suggestions: Object.fromEntries(
          refused.map(({ id }) => [id, ['install it with base "ng-primitives" (the default)']])
        ),
      };
    }
  }
  for (const [label, value] of [
    ['path', path],
    ['ui', ui],
  ] as const) {
    const problem = checkDir(label, value);
    if (problem) return { error: problem };
  }

  const capabilityId = target === 'starter' ? 'cli.starter' : 'cli.composition';
  const capability = RELEASE_CAPABILITIES.find(c => c.id === capabilityId)!;
  const report = capabilityReport(capability, cliVersion ? { cli: cliVersion } : {});
  const requires = [capabilityId, ...(base ? ['cli.composition-backends'] : [])];
  const fallback =
    'Manual fallback with any published @voltui/cli: open the composition page (find_compositions → url), copy its files into src/app/<folder>/ and, in CLI-copy mode, run `npx @voltui/cli add <components>` for the components it lists.';
  if (cliVersion && report.installed === 'unavailable') {
    return {
      error: `@voltui/cli ${cliVersion} has no "volt ${target}" command (needs ${capability.since}). ${fallback}`,
      missing: [report],
    };
  }
  const argv = [
    ...PREFIX,
    target,
    action,
    ...ids,
    ...(mode ? [`--mode=${mode}`] : []),
    ...(base ? [`--base=${base}`] : []),
    ...(path ? [`--path=${path}`] : []),
    ...(ui ? [`--ui=${ui}`] : []),
    ...(dryRun ? ['--dry-run'] : []),
    ...(track ? ['--track'] : []),
    ...(install ? ['--install'] : []),
    ...(force ? ['--force'] : []),
    ...(json ? ['--json'] : []),
  ];
  const notes: string[] = [];
  if (action === 'add') {
    notes.push(
      'Run it with --dry-run first and read the plan. Without mode the CLI uses .volt-compositions.json, then the project (package.json / copied components), and otherwise stops and asks for --mode. Customised components are kept; --force replaces only composition files that differ.'
    );
  }
  if (base === 'quartz') {
    notes.push(
      'Quartz is experimental. Package mode imports @voltui/components/quartz and installs @quartz-headless/core and @quartz-headless/primitives (on Angular 22 npm needs --legacy-peer-deps: Quartz 0.16.0 declares ^21 peers). The CLI refuses a project or UI folder that already uses the other engine.'
    );
  }
  if (action === 'diff') {
    notes.push(
      'Read-only: exit 0 no differences, 1 differences, 2 error. Untracked compositions need mode (and ui for copy mode).'
    );
  }
  const result = { command: argv.map(shellQuote).join(' '), argv, requires, notes };
  if (cliVersion || report.published === 'available') return result;
  return {
    ...result,
    notes: [...notes, fallback],
    availability: {
      status: report.published === 'unknown' ? 'unknown' : 'unreleased',
      missing: [report],
    },
  };
}
