import { describe, expect, it } from 'vitest';
import { CATALOG } from '../catalog';
import {
  externalPackages,
  importSpecifiers,
  packageName,
  toConsumerSource,
} from './consumer-source';

/**
 * What the copy button hands a visitor must work in a project that has none of this
 * repository's context. `scripts/check-copied-source.mjs` proves it by compiling the output;
 * this suite is the fast version that fails in the unit run.
 */
const ALLOWED_PACKAGES = new Set(['@voltui/components', 'lumen-icons', 'angular-movement']);

const RAW = import.meta.glob<string>(
  ['../../{blocks,layouts,patterns}/*/*.ts', '!../../**/*.spec.ts'],
  { query: '?raw', import: 'default', eager: true }
);

const SOURCES = Object.entries(RAW).map(([file, raw]): [string, string] => [
  file.replace('../../', ''),
  toConsumerSource(raw),
]);

describe('consumer-ready block, layout and recipe source', () => {
  it('covers every block, layout and recipe', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(CATALOG.length);
  });

  it.each(SOURCES)('%s imports only public packages', (_name, source) => {
    for (const specifier of importSpecifiers(source)) {
      expect(specifier, `${_name} imports ${specifier}`).not.toBe('volt');
      // One relative import is allowed: a generated `./<name>.data` file beside the block. Its
      // page shows that file too, and check-copied-source compiles the two together.
      if (/^\.\/[a-z-]+\.data$/.test(specifier)) continue;
      expect(specifier.startsWith('.'), `${_name} has relative import ${specifier}`).toBe(false);
      expect(specifier).not.toMatch(/^(src|app)\//);
      if (!specifier.startsWith('@angular/')) {
        expect(ALLOWED_PACKAGES, `${_name} imports ${specifier}`).toContain(packageName(specifier));
      }
    }
  });

  it('ships the data file of every block that imports one', () => {
    const shipped = SOURCES.map(([, source]) => source).join('\n');
    const dataImport = /import\s*\{([^}]+)\}\s*from\s*'(\.\/[a-z-]+\.data)'/g;

    for (const [name, source] of SOURCES) {
      for (const [, names, specifier] of source.matchAll(dataImport)) {
        for (const id of names.split(',').map(part => part.trim())) {
          expect(
            shipped,
            `${name} imports ${id} from ${specifier}, which no snippet carries`
          ).toMatch(new RegExp(`export const ${id}\\b`));
        }
      }
    }
  });

  it.each(SOURCES)('%s uses no docs-app services', (_name, source) => {
    expect(source).not.toMatch(/injectAppI18n|Translations|etyma/i);
  });
});

describe('toConsumerSource', () => {
  it('rewrites only the docs alias', () => {
    expect(toConsumerSource(`import { A } from 'volt';\nimport { B } from "volt";`)).toBe(
      `import { A } from '@voltui/components';\nimport { B } from "@voltui/components";`
    );
    expect(toConsumerSource(`import { A } from 'volt-extras';`)).toContain("'volt-extras'");
    expect(toConsumerSource(`const volt = 1; // from the volt team`)).toBe(
      `const volt = 1; // from the volt team`
    );
  });

  it('points a starter at compositions placed beside it, and nothing else', () => {
    const starter = [
      `import { SettingsFormRecipe } from '../../patterns/settings-form/settings-form';`,
      `import { NavbarMarketing } from "../../blocks/navbar-marketing/navbar-marketing";`,
      `const page = () => import('../../layouts/settings/settings');`,
      `import { DATA } from './admin.data';`,
      `import { Other } from '../../../blocks/hero/hero';`,
      `// see ../../blocks/hero for the original`,
    ].join('\n');
    expect(toConsumerSource(starter)).toBe(
      [
        `import { SettingsFormRecipe } from '../settings-form/settings-form';`,
        `import { NavbarMarketing } from "../navbar-marketing/navbar-marketing";`,
        `const page = () => import('../settings/settings');`,
        `import { DATA } from './admin.data';`,
        `import { Other } from '../../../blocks/hero/hero';`,
        `// see ../../blocks/hero for the original`,
      ].join('\n')
    );
  });

  it('lists packages beyond Angular', () => {
    expect(
      externalPackages(
        `import { a } from '@angular/core';\nimport { b } from '@voltui/components';\nimport { c } from 'lumen-icons';\nimport { d } from '@scope/pkg/deep';`
      )
    ).toEqual(['@voltui/components', 'lumen-icons', '@scope/pkg']);
  });
});
