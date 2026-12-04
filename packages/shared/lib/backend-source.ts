/**
 * How an example changes with the headless backend. No imports, so the sites and
 * `scripts/check-examples.mjs` (Node type stripping) apply the same rewrite, and that script
 * compiles every usage example in the Quartz form.
 */
export type HeadlessBackend = 'ng-primitives' | 'quartz';

/**
 * The one template difference between the entry points (lib/quartz/contract-exceptions.json,
 * `date-picker`): the calendar's structural render directives are ng-primitives' on the default
 * entry and Volt's own on Quartz.
 */
const RENDER_DIRECTIVES = /\b([Nn])gp(DatePicker(?:Cell|Row)Render)\b/g;

const renameRenderDirectives = (source: string, prefix: 'volt' | 'ui') =>
  source.replace(RENDER_DIRECTIVES, (_match, n: string, rest: string) => {
    const name = n === 'N' ? prefix[0].toUpperCase() + prefix.slice(1) : prefix;
    return `${name}${rest}`;
  });

/** Package mode: with Quartz every Volt import comes from its entry point. */
export function packageSourceFor(source: string, backend: HeadlessBackend): string {
  if (backend === 'ng-primitives') return source;
  return renameRenderDirectives(source, 'volt').replace(
    /(from\s+|import\(\s*)(['"])@voltui\/components\2/g,
    '$1$2@voltui/components/quartz$2'
  );
}

/** CLI-copy mode, applied after the copy transform: imports stay, the copied folder holds the backend. */
export function copySourceFor(source: string, backend: HeadlessBackend): string {
  return backend === 'ng-primitives' ? source : renameRenderDirectives(source, 'ui');
}
