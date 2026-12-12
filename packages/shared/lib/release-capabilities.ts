/**
 * Capabilities the documentation and the MCP server describe that a consumer may not have yet,
 * because the version that ships them is not on npm.
 *
 * Explicitly maintained, never inferred from the source version: a pending version can accumulate
 * several developments, and only the published artifact says what it contains. Each entry names the
 * first version of its package that ships it (`since`, which may be the pending source version) and
 * a `probe` that `pnpm check:published` runs against the artifact npm serves today:
 *
 *   npm latest >= since   the probe must PASS on the published package ("available")
 *   npm latest <  since   the probe must FAIL on it ("not published yet")
 *
 * so neither claim can silently go stale. Add an entry when a guide, the MCP or a Recipes page
 * starts describing something npm does not have; remove it once every supported version has it.
 *
 * No imports: the sites, the MCP server and Node scripts (type stripping) all load this file.
 */

export type PackageName = '@voltui/components' | '@voltui/cli' | '@voltui/agent';

export type CapabilityProbe =
  /** `volt --help` (the installed CLI) prints this text. */
  | { readonly kind: 'cli-help'; readonly includes: string }
  /** A file of the installed package contains this text, or matches this regular expression. */
  | {
      readonly kind: 'package-file';
      readonly file: string;
      readonly includes?: string;
      readonly pattern?: string;
    }
  /** The installed package's package.json `exports` has this subpath. */
  | { readonly kind: 'package-export'; readonly subpath: string }
  /** A skill the installed agent writes (`volt-ui-agent claude --yes`) contains this text. */
  | { readonly kind: 'agent-skill'; readonly skill: string; readonly includes: string }
  /** The installed package's type declarations export every one of these names. */
  | { readonly kind: 'package-exports'; readonly names: readonly string[] }
  /** `volt add <components>` into an empty directory succeeds with the installed CLI. */
  | { readonly kind: 'cli-add'; readonly components: readonly string[] };

export interface ReleaseCapability {
  readonly id: string;
  readonly package: PackageName;
  /** First version of `package` that ships it. */
  readonly since: string;
  /** One line, English, for agents and reports (the site shows its own translated text). */
  readonly summary: string;
  /** The capability as code (`volt diff`, `--track`): shown as-is in every language. */
  readonly label: string;
  /**
   * Component folders it concerns, for per-component answers (MCP `get_component`). For a
   * `package-exports` probe the owners of the names are used when this is omitted.
   */
  readonly components?: readonly string[];
  readonly probe: CapabilityProbe;
  /**
   * How a usage example relies on it: a regular expression over the package-mode source. When the
   * consumer's installed version predates `since`, the MCP server withholds an example that
   * matches, and says what to do instead, rather than serving code that compiles but does not do
   * what it shows (VOLT-AUD-008).
   */
  readonly usage?: { readonly pattern: string; readonly instead: string };
}

export const RELEASE_CAPABILITIES: readonly ReleaseCapability[] = [
  {
    id: 'cli.path',
    label: '--path',
    package: '@voltui/cli',
    since: '1.4.0',
    summary: '`--path=<dir>` names the destination of `volt init` / `volt add` explicitly.',
    probe: { kind: 'cli-help', includes: '--path' },
  },
  {
    id: 'cli.track',
    label: 'volt add --track',
    package: '@voltui/cli',
    since: '1.4.0',
    summary: '`volt add --track` records what was copied in `.volt-ui.json`.',
    probe: { kind: 'cli-help', includes: '--track' },
  },
  {
    id: 'cli.diff',
    label: 'volt diff',
    package: '@voltui/cli',
    since: '1.4.0',
    summary: '`volt diff` compares a customised copy with the CLI reference, read-only.',
    probe: { kind: 'cli-help', includes: 'volt diff' },
  },
  {
    id: 'cli.base',
    label: 'volt add --base=quartz',
    package: '@voltui/cli',
    since: '1.4.0',
    summary:
      '`volt init|add|diff|list --base=ng-primitives|quartz`: copy the experimental Quartz version of a component.',
    probe: { kind: 'cli-help', includes: 'volt add <component>... --base=quartz' },
  },
  {
    id: 'cli.multi-add',
    label: 'volt add',
    package: '@voltui/cli',
    since: '1.4.0',
    summary:
      'One `volt add` with several components that share a dependency (Sidebar and Tooltip): earlier versions refuse to overwrite the dependency they just copied.',
    probe: { kind: 'cli-add', components: ['tooltip', 'sidebar'] },
  },
  {
    id: 'cli.composition',
    label: 'volt composition',
    package: '@voltui/cli',
    since: '1.4.0',
    summary:
      '`volt composition list|info|add|diff`: install a Recipes block, layout or pattern with its files and components, offline, and compare it later.',
    probe: { kind: 'cli-help', includes: 'volt composition' },
  },
  {
    id: 'cli.starter',
    label: 'volt starter',
    package: '@voltui/cli',
    since: '1.4.0',
    summary:
      '`volt starter list|info|add|diff`: install the admin or product-website application starter and the compositions it assembles.',
    probe: { kind: 'cli-help', includes: 'volt starter' },
  },
  {
    id: 'cli.composition-backends',
    label: 'volt composition --base=quartz',
    package: '@voltui/cli',
    since: '1.4.0',
    summary:
      '`volt composition` / `volt starter` with `--base=ng-primitives|quartz`: install a composition or starter with the experimental Quartz backend when its whole closure supports it, and filter by backend.',
    probe: { kind: 'cli-help', includes: 'volt composition add <id>... --base=quartz' },
  },
  {
    id: 'cli.composition-quartz-coverage',
    label: 'volt composition --base=quartz',
    components: ['progress', 'slider', 'textarea', 'navigation-menu', 'combobox'],
    package: '@voltui/cli',
    since: '1.4.0',
    summary:
      'The registry the CLI ships marks every Recipes composition (63 of 63) and both starters as supported with `--base=quartz`, including the Progress, Slider, Textarea, Navigation Menu and Combobox ones.',
    probe: {
      kind: 'package-file',
      file: 'registry/compositions/registry.json',
      pattern:
        '"id": "recipes/async-search",(?:(?!"id": ")[\\s\\S])*"backends": \\["ng-primitives", "quartz"\\]',
    },
  },
  {
    id: 'cli.theme',
    label: 'volt theme',
    package: '@voltui/cli',
    since: '1.5.0',
    summary:
      '`volt theme list|info|add|diff`: the theme CSS as files you own, so a copy-only application needs no `@voltui/components`.',
    probe: { kind: 'cli-help', includes: 'volt theme add' },
  },
  {
    id: 'components.theme-scope',
    label: 'voltTheme',
    package: '@voltui/components',
    since: '1.4.1',
    summary:
      'Scoped themes and persistence: the `[voltTheme]` directive, `voltThemeInherit`, `voltThemeInitScript()` and `persistVoltTheme()`.',
    probe: {
      kind: 'package-exports',
      names: [
        'VoltTheme',
        'VoltThemeInherit',
        'voltThemeInitScript',
        'persistVoltTheme',
        'VOLT_THEME_STORAGE_KEY',
        'VoltThemeColor',
        'VoltThemeDensity',
        'VoltThemeInitScriptOptions',
        'VoltThemeOptions',
        'VoltThemeStyle',
      ],
    },
  },
  {
    id: 'components.theme-density',
    label: 'density',
    package: '@voltui/components',
    since: '1.4.1',
    components: ['theme'],
    summary:
      "`provideVoltTheme({ density: 'compact' | 'comfortable' | 'spacious' })`: the spacing scale. Earlier versions reject the option.",
    probe: { kind: 'package-exports', names: ['VoltThemeDensity'] },
  },
  {
    id: 'components.custom-themes',
    label: 'voltCustomColor',
    package: '@voltui/components',
    since: '1.4.1',
    components: ['theme'],
    summary:
      'Declared custom palettes and styles (`voltCustomColor()`, `voltCustomStyle()`) accepted by `provideVoltTheme`, `applyVoltTheme`, `persistVoltTheme`, `voltTheme` and `voltThemeInitScript({ customColors })`.',
    probe: {
      kind: 'package-exports',
      names: [
        'voltCustomColor',
        'voltCustomStyle',
        'VoltCustomColor',
        'VoltCustomStyle',
        'VoltAnyThemeOptions',
        'VoltThemeColorName',
        'VoltThemeStyleName',
      ],
    },
  },
  {
    id: 'components.translatable-labels',
    label: 'label / toggleLabel',
    package: '@voltui/components',
    since: '1.4.1',
    components: ['pagination', 'combobox'],
    summary:
      'Translatable built-in names: `label` on the Pagination First/Previous/Next/Last buttons and `toggleLabel` on Combobox.',
    probe: {
      kind: 'package-file',
      file: 'fesm2022/voltui-components.mjs',
      includes: 'toggleLabel',
    },
  },
  {
    id: 'components.exported-types',
    label: 'import type',
    package: '@voltui/components',
    since: '1.4.1',
    summary:
      'Variant and option types exported from the package (`ButtonVariants`, `VoltDialogOptions`, `VoltToastOptions`, …) and the Navigation Menu variant API.',
    probe: {
      kind: 'package-exports',
      names: [
        'AlertRole',
        'AlertVariants',
        'BadgeVariants',
        'ButtonVariants',
        'DrawerSide',
        'ListboxOptionVariants',
        'navigationMenuItemVariants',
        'navigationMenuVariants',
        'VoltNavigationMenuCurrent',
        'VoltNavigationMenuLayout',
        'VoltNavigationMenuVariant',
        'PaginationButtonVariants',
        'SkeletonVariants',
        'SpinnerVariants',
        'TextareaVariants',
        'ToastVariants',
        'VoltToastConfig',
        'VoltToastOptions',
        'VoltToastPlacement',
        'VoltToastRef',
        'VoltToastTemplateOptions',
        'VoltToastVariant',
        'ToggleGroupItemVariants',
        'ToggleVariants',
        'VoltComboboxFilterMode',
        'VoltDatePickerFirstDayOfWeek',
        'VoltDialogContext',
        'VoltDialogOptions',
        'VoltDialogRole',
      ],
    },
  },
  {
    id: 'components.numeric-attribute-strings',
    label: 'rows="4"',
    components: [
      'textarea',
      'slider',
      'range-slider',
      'meter',
      'progress',
      'input-otp',
      'pagination',
    ],
    package: '@voltui/components',
    since: '1.4.1',
    summary:
      'Numeric inputs accept attribute strings in strict templates (`rows="4"`, `max="10"`); earlier versions need a binding (`[rows]="4"`).',
    probe: {
      kind: 'package-file',
      file: 'types/voltui-components.d.ts',
      pattern: 'readonly rows: [^;]*InputSignalWithTransform<number, unknown>',
    },
  },
  {
    id: 'components.quartz',
    label: '@voltui/components/quartz',
    components: [
      'accordion',
      'checkbox',
      'listbox',
      'radio',
      'select',
      'switch',
      'tabs',
      'toggle',
      'toggle-group',
    ],
    package: '@voltui/components',
    since: '1.4.1',
    summary: 'The experimental `@voltui/components/quartz` entry point (Quartz Headless backend).',
    probe: { kind: 'package-export', subpath: './quartz' },
  },
  {
    id: 'components.quartz-application',
    label: '@voltui/components/quartz',
    components: [
      'avatar',
      'button',
      'dialog',
      'dropdown-menu',
      'form-field',
      'input',
      'meter',
      'pagination',
      'search',
      'sidebar',
      'tooltip',
    ],
    package: '@voltui/components',
    since: '1.4.1',
    summary:
      'The Quartz entry point covers whole applications: Quartz implementations of Avatar, Button, Dialog, Dropdown Menu, Form Field, Input, Meter, Pagination, Search, Sidebar and Tooltip, and every engine-free family (Card, Table, Badge, Theme…) re-exported, so both application starters install with Quartz.',
    probe: {
      kind: 'package-file',
      file: 'types/voltui-components-quartz.d.ts',
      includes: 'VoltDialogService',
    },
  },
  {
    id: 'components.quartz-composition-coverage',
    label: '@voltui/components/quartz',
    components: ['progress', 'slider', 'textarea', 'navigation-menu', 'combobox'],
    package: '@voltui/components',
    since: '1.4.1',
    summary:
      'Quartz implementations of Progress, Slider, Textarea, Navigation Menu and Combobox in `@voltui/components/quartz`, so every Recipes composition and both application starters support the Quartz backend.',
    probe: {
      kind: 'package-file',
      file: 'types/voltui-components-quartz.d.ts',
      pattern:
        '^(?=[\\s\\S]*declare class VoltCombobox\\b)(?=[\\s\\S]*declare class VoltNavigationMenu\\b)',
    },
  },
  {
    id: 'components.quartz-complete-coverage',
    label: '@voltui/components/quartz',
    components: [
      'autofill',
      'date-picker',
      'drawer',
      'file-upload',
      'input-otp',
      'popover',
      'range-slider',
      'toast',
      'toolbar',
    ],
    package: '@voltui/components',
    since: '1.4.1',
    summary:
      'Quartz implementations of Autofill, Date Picker, Drawer, File Upload, Input OTP, Popover, Range Slider, Toast and Toolbar in `@voltui/components/quartz`, so every Volt family has a Quartz or engine-free version.',
    probe: {
      kind: 'package-file',
      file: 'types/voltui-components-quartz.d.ts',
      pattern: 'declare class VoltToolbar\\b[\\s\\S]*declare class VoltDateRangePicker\\b',
    },
  },
  {
    id: 'components.input-describedby',
    label: 'aria-describedby',
    components: ['input', 'textarea'],
    package: '@voltui/components',
    since: '1.4.1',
    summary: 'A consumer `aria-describedby` on Input and Textarea reaches the native control.',
    probe: {
      kind: 'package-file',
      file: 'fesm2022/voltui-components.mjs',
      includes: 'forwardDescribedBy',
    },
  },
  // Plans 14 and 15 (source only until the next release): the manifests were not bumped, so a
  // version number alone does not say these are published. The probes do.
  {
    id: 'components.form-field-composite',
    label: 'volt-form-field',
    package: '@voltui/components',
    since: '1.5.0',
    components: ['radio', 'slider', 'range-slider', 'combobox', 'form-field'],
    summary:
      'Form Field names and describes Radio Group and the Slider and Range Slider thumbs, and a label click focuses without selecting; with Quartz, Radio, Slider, Range Slider and Combobox are connected too.',
    probe: {
      kind: 'package-file',
      file: 'fesm2022/voltui-components.mjs',
      includes: 'injectNgpThumbField',
    },
  },
  {
    id: 'components.input-otp-naming',
    label: 'aria-label',
    package: '@voltui/components',
    since: '1.5.0',
    components: ['input-otp'],
    summary:
      '`aria-label`, `aria-labelledby`, `aria-describedby`, `id` and the invalid state reach the one real input of Input OTP, and a `<label for>` pointing at that `id` names it.',
    probe: {
      kind: 'package-file',
      file: 'fesm2022/voltui-components.mjs',
      // Only Input OTP moves these three from its host; `ariaLabelAttribute` exists in other components.
      includes: 'forwardAttributesFromHost("id", "aria-label", "aria-labelledby")',
    },
    usage: {
      // A name or description put on the host, or a <label for> aimed at it.
      pattern:
        '<volt-input-otp(?=[\\s/>])[^>]*\\s\\[?(?:attr\\.)?(?:aria-label|aria-labelledby|aria-describedby|id)\\b|<label\\b[^>]*\\bfor=',
      instead:
        'Before 1.5.0 a name or description on <volt-input-otp> stays on the host and never reaches its input, so the code field is announced without its label. Upgrade @voltui/components to 1.5.0 or later; the template fragments in `examples` stay valid on the installed version.',
    },
  },
  {
    id: 'cli.copy-id-isolation',
    label: 'volt add',
    package: '@voltui/cli',
    since: '1.5.0',
    summary:
      'Copied components generate ids in their own namespace (`ui-input-1`), so an app mixing the package and copies never renders an id twice.',
    probe: { kind: 'package-file', file: 'lib/core.js', includes: 'copyIdPrefixes' },
  },
  {
    id: 'agent.diff-guidance',
    label: 'volt-ui-distribution',
    package: '@voltui/agent',
    since: '0.6.1',
    summary: 'The installed distribution skill teaches `volt add --track` and `volt diff`.',
    probe: { kind: 'agent-skill', skill: 'volt-ui-distribution', includes: 'volt diff' },
  },
  {
    id: 'agent.composition-guidance',
    label: 'volt-ui-distribution',
    package: '@voltui/agent',
    since: '0.6.1',
    summary:
      'The installed distribution skill teaches `volt composition add` / `volt starter add` with the manual fallback for older CLIs.',
    probe: { kind: 'agent-skill', skill: 'volt-ui-distribution', includes: 'volt composition add' },
  },
  {
    id: 'components.virtual-selection',
    label: 'volt-virtual-options',
    package: '@voltui/components',
    since: '1.6.0',
    components: ['select', 'combobox'],
    summary:
      'Virtualized long lists on both backends: `virtual` on `volt-combobox`, and `volt-virtual-options` inside `volt-select-content`.',
    probe: {
      kind: 'package-exports',
      names: ['VoltVirtualOptions', 'VoltVirtualSource', 'voltOptionKey'],
    },
    usage: {
      pattern: 'volt-virtual-options|<volt-combobox[^>]*\\svirtual[\\s/>=]',
      instead: 'Render the whole list, or filter it before passing it in.',
    },
  },
  {
    id: 'components.overlay-options',
    label: 'container',
    package: '@voltui/components',
    since: '1.6.0',
    components: ['tooltip', 'popover', 'dropdown-menu', 'select', 'combobox'],
    summary:
      'On the Quartz entry: `offset`, `flip`, `shift`, `container`, `scrollBehavior`, `anchor` and submenu `placement` on overlays, and arrow `padding`. Earlier versions do not declare them.',
    probe: {
      kind: 'package-exports',
      names: ['VoltOverlayContainer', 'VoltOverlayFlip', 'VoltOverlayOffset', 'VoltOverlayShift'],
    },
  },
];

export interface PackageRelease {
  /** The version in the repository: the next release, not an installable one. */
  readonly source: string;
  /** npm `latest`, or null when it has never been read. */
  readonly published: string | null;
}

export type CapabilityStatus = 'available' | 'unreleased' | 'unknown';

/** Plain semver comparison for release versions (`1.4.0` vs `1.3.3`); prereleases are not used. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(/[.-]/).map(Number);
  const pb = b.split(/[.-]/).map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) < (pb[i] ?? 0) ? -1 : 1;
  }
  return 0;
}

/**
 * Whether a capability is in what npm serves (`available`), only in the source (`unreleased`), or
 * cannot be told because the registry was never read (`unknown`). With `installed`, the answer is
 * for that version instead of npm latest — what the MCP server does with a consumer's versions.
 */
export function capabilityStatus(
  capability: ReleaseCapability,
  releases: Readonly<Record<PackageName, PackageRelease>>,
  installed?: string | null
): CapabilityStatus {
  const version = installed ?? releases[capability.package]?.published ?? null;
  if (!version) return 'unknown';
  return compareVersions(version, capability.since) >= 0 ? 'available' : 'unreleased';
}

export function capabilityById(id: string): ReleaseCapability {
  const found = RELEASE_CAPABILITIES.find(capability => capability.id === id);
  if (!found) throw new Error(`Unknown release capability "${id}"`);
  return found;
}
