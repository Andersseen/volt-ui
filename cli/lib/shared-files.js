// Files living directly in packages/volt/src/lib (not under components/ or layouts/) that some
// components import via a relative path, e.g. `from '../../utils'`. The CLI copies them flat into
// the target dir (sibling to each component's own subfolder), since that is what the rewritten
// `../utils` import path expects. Shared by the CLI (lib/core.js) and the manifest generator, which
// follows these imports to find the npm packages a copy needs.
const SHARED_LIB_FILES = [
  'utils.ts',
  'form-control-state.ts',
  'host-classes.ts',
  'host-forwarding.ts',
  'focusable-host-warning.ts',
  'select-label-warning.ts',
  'aria-invalid.ts',
  'volt-ids.ts',
  'mirror-value.ts',
  'roving-focus.ts',
  'quartz-ids.ts',
  'quartz-attributes.ts',
  'interactions.ts',
  'volt-styles.ts',
  'label-click.ts',
  'radio-group-focus.ts',
  'ngp-control-status.ts',
  'ngp-thumb-field.ts',
  'ngp-virtual-list.ts',
  'pagination-state.ts',
  'overlay-types.ts',
  'quartz-overlay-options.ts',
  'virtual-options.ts',
  'modal-tab-wrap.ts',
];

/**
 * The shared files a copy needs: those given plus the ones they import from each other (`./x`),
 * read with `read(file)`.
 */
function withSharedImports(files, read) {
  const all = new Set(files);
  for (const file of all) {
    for (const [, name] of read(file).matchAll(/from\s+['"]\.\/([\w-]+)['"]/g)) {
      if (SHARED_LIB_FILES.includes(`${name}.ts`)) all.add(`${name}.ts`);
    }
  }
  return [...all];
}

module.exports = { SHARED_LIB_FILES, withSharedImports };
