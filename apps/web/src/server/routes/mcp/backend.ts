/**
 * The same component facts for a project on the experimental Quartz backend.
 *
 * The served metadata is read from the ng-primitives source; the two backends share selectors,
 * inputs, models, outputs and classes, and every deliberate difference is recorded in
 * packages/volt/src/lib/quartz/contract-exceptions.json (checked against both sources by
 * cli/lib/backend-support.js). This applies those exceptions, so an answer for Quartz never carries
 * a name or input only the default backend has.
 */
import EXCEPTIONS from '../../../../../../packages/volt/src/lib/quartz/contract-exceptions.json';
import type { McpComponentApi } from './api.generated';

export type Backend = 'ng-primitives' | 'quartz';

export const QUARTZ_ENTRY = '@voltui/components/quartz';

interface ContractException {
  readonly omittedExports?: readonly string[];
  readonly addedExports?: readonly string[];
  readonly omittedInputs?: Readonly<Record<string, readonly string[]>>;
  readonly reason?: string;
}

/**
 * Template names the Quartz entry spells differently, from the date-picker exception's own wording.
 * Any other omitted name has no replacement.
 */
const RENAMED: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'date-picker': {
    NgpDatePickerRowRender: 'VoltDatePickerRowRender',
    NgpDatePickerCellRender: 'VoltDatePickerCellRender',
    ngpDatePickerRowRender: 'voltDatePickerRowRender',
    ngpDatePickerCellRender: 'voltDatePickerCellRender',
  },
};

function exceptionFor(key: string): ContractException | undefined {
  return (EXCEPTIONS as Record<string, ContractException | string>)[key] as
    ContractException | undefined;
}

/** Rewrites the names Quartz spells differently, and the entry point package code imports from. */
export function toQuartzText(key: string, text: string): string {
  let out = text.replace(/(['"])@voltui\/components\1/g, `$1${QUARTZ_ENTRY}$1`);
  for (const [from, to] of Object.entries(RENAMED[key] ?? {})) {
    out = out.replace(new RegExp(`\\b${from}\\b`, 'g'), to);
  }
  return out;
}

/** Whether a snippet uses something the Quartz backend does not have, after the renames. */
export function usesMissingApi(key: string, text: string): boolean {
  const exception = exceptionFor(key);
  if (!exception) return false;
  const rewritten = toQuartzText(key, text);
  const names = (exception.omittedExports ?? []).filter(name =>
    new RegExp(`\\b${name}\\b`).test(rewritten)
  );
  const inputs = Object.values(exception.omittedInputs ?? {})
    .flat()
    .filter(input => new RegExp(`[\\s\\[]${input}\\]?=`).test(rewritten));
  return names.length > 0 || inputs.length > 0;
}

/** The renamed names of one family as a CLI copy spells them (`volt*` → `ui*`, `Volt*` → `Ui*`). */
export function toQuartzCopyNames(key: string, text: string): string {
  let out = text;
  for (const name of Object.values(RENAMED[key] ?? {})) {
    const copy = name.replace(/^volt/, 'ui').replace(/^Volt/, 'Ui');
    out = out.replace(new RegExp(`\\b${name}\\b`, 'g'), copy);
  }
  return out;
}

/** The directives and exports as the Quartz entry has them. */
export function quartzApi<T extends Pick<McpComponentApi, 'imports' | 'directives'>>(
  key: string,
  api: T
): Pick<McpComponentApi, 'imports' | 'directives'> {
  const exception = exceptionFor(key);
  const omitted = new Set(exception?.omittedExports ?? []);
  const renamed = RENAMED[key] ?? {};
  const imports = [
    ...api.imports.filter(name => !omitted.has(name)),
    ...(exception?.addedExports ?? []).filter(name => /^[a-zA-Z]/.test(name)),
  ];
  const directives = api.directives
    .filter(d => !omitted.has(d.className) || renamed[d.className])
    .map(d => {
      const selectorOmits = Object.entries(exception?.omittedInputs ?? {}).filter(([selector]) =>
        new RegExp(`(^|[\\[,\\s])${selector}($|[\\],\\s\\[])`).test(d.selector ?? '')
      );
      const without = new Set(selectorOmits.flatMap(([, inputs]) => inputs));
      return {
        ...d,
        className: renamed[d.className] ?? d.className,
        inputs: d.inputs.filter(input => !without.has(input.name)),
      };
    });
  return { imports: [...new Set(imports)], directives };
}

/** What a caller must know before using the family with Quartz. */
export function quartzNotes(key: string, api: McpComponentApi) {
  const exception = exceptionFor(key);
  return {
    status: 'experimental' as const,
    implementation:
      api.quartz?.source === 'shared'
        ? 'the same engine-free source as the default backend'
        : 'a Quartz Headless implementation with the same selectors, inputs, models and outputs',
    packageImport: QUARTZ_ENTRY,
    install: {
      package: 'npm install @voltui/components @quartz-headless/core @quartz-headless/primitives',
      /** What a CLI copy of this component imports. */
      copyPackages: api.quartz?.packages ?? [],
    },
    angular:
      'Quartz 0.16.0 declares @angular/* ^21 peers: on Angular 22 npm needs --legacy-peer-deps until Quartz widens them.',
    ...(exception
      ? {
          differences: {
            reason: exception.reason,
            ...(exception.omittedExports ? { missingExports: exception.omittedExports } : {}),
            ...(exception.omittedInputs ? { missingInputs: exception.omittedInputs } : {}),
          },
        }
      : {}),
  };
}
