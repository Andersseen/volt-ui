/**
 * Recipes compositions (blocks, layouts, patterns) for agents: `find_compositions`.
 *
 * The facts — files, Volt components, npm packages, page URL — come from
 * packages/shared/lib/compositions.generated.ts, which is generated from the source the Recipes pages
 * show (scripts/generate-compositions.mjs). What each composition is for, and which logic stays with
 * the application, is packages/shared/lib/composition-guides.ts — the same English the CLI registry
 * carries. The pages themselves are translated.
 */
import {
  COMPOSITIONS,
  type CompositionBackend,
  type CompositionKind,
  type CompositionManifestEntry,
} from '../../../../../../packages/shared/lib/compositions.generated';
import { PUBLISHED_COMPOSITION_EXCEPTIONS } from '../../../../../../packages/shared/lib/published-exceptions';
import {
  PATTERN_GUIDES,
  STARTER_GUIDES,
  compositionPurpose,
} from '../../../../../../packages/shared/lib/composition-guides';
import {
  STARTERS,
  type StarterManifestEntry,
} from '../../../../../../packages/shared/lib/compositions.generated';
import { RELEASE_CAPABILITIES } from '../../../../../../packages/shared/lib/release-capabilities';
import { installByAngular, installCommand, quartzStatus } from './backend';
import { capabilityReport } from './consumer-context';
import { createRanker, type Confidence } from './ranking';
import { COMPOSITION_CUES } from './intent-vocabulary';

export { PATTERN_GUIDES } from '../../../../../../packages/shared/lib/composition-guides';

const capability = (id: string) => RELEASE_CAPABILITIES.find(c => c.id === id)!;

/**
 * The capability that ships Quartz support for an entry's closure: the later families (Progress,
 * Slider, Textarea, Navigation Menu, Combobox) came after the application families.
 */
const quartzCapability = (closure: readonly string[], coverageId: string, fallbackId: string) => {
  const coverage = capability(coverageId);
  return coverage.components?.some(name => closure.includes(name))
    ? coverage
    : capability(fallbackId);
};

/**
 * Which headless backends an entry is verified with, and what blocks the others. Generated from the
 * complete closure (cli/lib/backend-support.js → compositions.generated.ts), never typed here.
 */
function backendSupport(entry: {
  readonly backends: readonly CompositionBackend[];
  readonly unsupported: Partial<Record<CompositionBackend, readonly object[]>>;
  readonly componentClosure: readonly string[];
}) {
  const quartz = entry.backends.includes('quartz');
  return {
    default: 'ng-primitives' as const,
    supported: entry.backends,
    unsupported: entry.unsupported,
    componentFamilies: entry.componentClosure,
    quartz: quartz
      ? {
          ...quartzStatus(),
          packageImport: '@voltui/components/quartz',
          packages: ['@quartz-headless/core', '@quartz-headless/primitives'],
          components: capabilityReport(
            quartzCapability(
              entry.componentClosure,
              'components.quartz-composition-coverage',
              'components.quartz-application'
            )
          ),
          cli: capabilityReport(
            quartzCapability(
              entry.componentClosure,
              'cli.composition-quartz-coverage',
              'cli.composition-backends'
            )
          ),
        }
      : {
          status: 'unsupported',
          note: 'Do not recommend a Quartz installation for this entry: install it with the default ng-primitives backend.',
        },
  };
}

/** How the CLI installs a composition or starter, with the release capability it needs. */
function cliInstall(
  target: 'composition' | 'starter',
  id: string,
  folder: string,
  components: readonly string[],
  backends: readonly CompositionBackend[]
) {
  const capabilityId = target === 'starter' ? 'cli.starter' : 'cli.composition';
  const cap = capability(capabilityId);
  const arg = target === 'starter' ? id.split('/')[1] : id;
  const base = backends.length > 1 ? ` [--base=${backends.join('|')}]` : '';
  return {
    id,
    capability: capabilityReport(cap),
    modes: ['package', 'copy'],
    backends,
    commands: {
      plan: `npx @voltui/cli ${target} add ${arg} --mode=<package|copy>${base} --dry-run`,
      add: `npx @voltui/cli ${target} add ${arg} --mode=<package|copy>${base}`,
      diff: `npx @voltui/cli ${target} diff ${arg}`,
    },
    destination: `--path (default src/app) receives ${folder}/; --ui (default src/app/ui) holds the copied components`,
    fallback: {
      when: `the installed @voltui/cli is older than ${cap.since} (no "volt ${target}" command)`,
      steps: [
        `copy the files shown on the page into src/app/${folder}/`,
        ...(components.length
          ? [`CLI-copy mode: npx @voltui/cli add ${components.join(' ')}`]
          : []),
        ...Object.entries(installByAngular('ng-primitives')).map(
          ([angular, command]) => `package mode, ${angular}: ${command}`
        ),
      ],
    },
  };
}

const KIND_LABEL: Record<CompositionKind, string> = {
  blocks: 'block (a finished page section)',
  layouts: 'layout (a page skeleton)',
  patterns: 'pattern (behaviour over time)',
};

const humanize = (slug: string) => slug.replace(/-/g, ' ');

/** One composition as an agent needs it to decide, install and adapt it. */
export function describeComposition(entry: CompositionManifestEntry) {
  const slug = entry.id.split('/').pop() ?? entry.slug;
  const guide = entry.kind === 'patterns' ? PATTERN_GUIDES[slug] : undefined;
  const packages = entry.packages;
  const purpose = compositionPurpose(entry.id);
  const exceptions = PUBLISHED_COMPOSITION_EXCEPTIONS.filter(e => e.id === entry.id);
  return {
    id: entry.id,
    kind: entry.kind,
    name: humanize(entry.slug),
    description:
      purpose ??
      `A ${KIND_LABEL[entry.kind]}${entry.group ? ` in the "${entry.group}" group` : ''}: ${humanize(entry.slug)}.`,
    ...(guide ? { useWhen: guide.useWhen } : {}),
    url: entry.url,
    components: entry.components,
    packages,
    files: entry.files,
    source:
      'Copyable source on the page (url), shown in package and CLI-copy mode; it is not an npm export of @voltui/components. Fetch it from the page or copy it by hand: do not regenerate an equivalent UI.',
    backends: backendSupport(entry),
    install: {
      package: {
        command: installCommand('ng-primitives', packages),
        commandByAngular: installByAngular('ng-primitives', packages),
        imports: '@voltui/components',
        ...(entry.backends.includes('quartz')
          ? {
              quartz: {
                command: installCommand('quartz', packages),
                commandByAngular: installByAngular('quartz', packages),
                imports: '@voltui/components/quartz',
              },
            }
          : {}),
      },
      copy: {
        commands: [
          ...(entry.components.length ? [`npx @voltui/cli add ${entry.components.join(' ')}`] : []),
          ...(packages.length ? [`npm install ${packages.join(' ')}`] : []),
        ],
        placement: `src/app/${entry.folder}/ (${entry.files.join(', ')}); components in src/app/ui/, imported as ../ui/<component>`,
      },
      cli: cliInstall('composition', entry.id, entry.folder, entry.components, entry.backends),
    },
    ...(guide
      ? {
          applicationOwned: {
            state: guide.consumerState,
            connect: guide.connect,
            loadingAndErrors: guide.loadingAndErrors,
          },
        }
      : {
          applicationOwned: {
            state: [
              'content, links and actions are placeholders: wire them to your routes and data',
            ],
          },
        }),
    ...(exceptions.length
      ? {
          compatibility: exceptions.map(e => ({
            mode: e.mode,
            needs: e.capability,
            note: 'Does not work with the version npm serves today; see get_project_info capabilities.',
          })),
        }
      : {}),
  };
}

/** One application starter as an agent needs it: what it assembles and how to install it. */
export function describeStarter(entry: StarterManifestEntry) {
  const guide = STARTER_GUIDES[entry.slug];
  const components = [
    ...new Set([
      ...entry.components,
      ...entry.compositions.flatMap(id => COMPOSITIONS.find(c => c.id === id)?.components ?? []),
    ]),
  ];
  return {
    id: entry.id,
    kind: entry.kind,
    name: guide?.name ?? humanize(entry.slug),
    description: guide?.purpose ?? '',
    ...(guide ? { useWhen: guide.useWhen } : {}),
    url: entry.url,
    compositions: entry.compositions,
    components,
    packages: entry.packages,
    files: entry.files,
    backends: backendSupport(entry),
    install: { cli: cliInstall('starter', entry.id, entry.folder, components, entry.backends) },
    ...(guide
      ? {
          applicationOwned: {
            state: guide.consumerState,
            connect: guide.connect,
            loadingAndErrors: guide.loadingAndErrors,
            integration: guide.integration,
          },
        }
      : {}),
  };
}

const describeEntry = (entry: CompositionManifestEntry | StarterManifestEntry) =>
  entry.kind === 'starters' ? describeStarter(entry) : describeComposition(entry);

const rankCompositions = createRanker([
  ...COMPOSITIONS.map(entry => {
    const slug = entry.id.split('/').pop() ?? entry.slug;
    const guide = entry.kind === 'patterns' ? PATTERN_GUIDES[slug] : undefined;
    return {
      id: entry.id,
      names: [humanize(entry.slug)],
      summary: `${humanize(`${entry.folder} ${entry.group ?? ''}`)} ${compositionPurpose(entry.id) ?? ''}`,
      useWhen: guide?.useWhen ?? '',
      cues: COMPOSITION_CUES[entry.id],
    };
  }),
  // A starter is a whole application: it answers to "app", "starter" and its own name.
  ...STARTERS.map(entry => {
    const guide = STARTER_GUIDES[entry.slug];
    return {
      id: entry.id,
      names: [guide?.name ?? humanize(entry.slug)],
      summary: `${entry.slug} starter application app ${guide?.purpose ?? ''}`,
      useWhen: guide?.useWhen ?? '',
      cues: COMPOSITION_CUES[entry.id],
    };
  }),
]);

/**
 * Compositions for an intent, kind or component, best first. With an intent each answer says how
 * confident the match is; without one, the filtered catalog is returned in id order.
 */
export function findCompositions(
  opts: {
    intent?: string;
    kind?: CompositionKind | 'starters';
    component?: string;
    /** Only entries verified with this headless backend. */
    backend?: CompositionBackend;
    limit?: number;
  } = {}
) {
  const entries = new Map<string, () => ReturnType<typeof describeEntry>>();
  for (const entry of COMPOSITIONS) {
    if (opts.kind && entry.kind !== opts.kind) continue;
    if (opts.backend && !entry.backends.includes(opts.backend)) continue;
    if (opts.component && !entry.components.includes(opts.component)) continue;
    entries.set(entry.id, () => describeEntry(entry));
  }
  for (const entry of STARTERS) {
    if (opts.kind && opts.kind !== 'starters') continue;
    if (opts.backend && !entry.backends.includes(opts.backend)) continue;
    if (opts.component && !describeStarter(entry).components.includes(opts.component)) continue;
    entries.set(entry.id, () => describeEntry(entry));
  }
  const intent = opts.intent?.trim();
  const ranked: { id: string; confidence?: Confidence; matched?: readonly string[] }[] = intent
    ? rankCompositions(intent).filter(r => entries.has(r.id))
    : [...entries.keys()].sort().map(id => ({ id }));
  // A few shared words are not a recommendation once something confident exists.
  const confident = ranked.some(r => r.confidence && r.confidence !== 'low');
  return ranked.slice(0, opts.limit ?? (intent && !confident ? 3 : 6)).map(r => ({
    ...entries.get(r.id)!(),
    ...(r.confidence ? { confidence: r.confidence } : {}),
    ...(r.matched?.length ? { matched: r.matched } : {}),
  }));
}
