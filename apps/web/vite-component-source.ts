import type { Plugin } from 'vite';
import { componentNames, componentSource } from '../../scripts/lib/component-source.mjs';

const INDEX = 'virtual:volt-component-sources';
const ONE = 'virtual:volt-component-source/';

/**
 * `virtual:volt-component-sources` maps each component to a lazy import of its source (library files
 * and the CLI-copy form), so a page downloads only its own component's code.
 */
export function componentSourcePlugin(): Plugin {
  return {
    name: 'volt-component-source',
    resolveId(id) {
      if (id === INDEX || id.startsWith(ONE)) return `\0${id}`;
      return null;
    },
    async load(id) {
      if (id === `\0${INDEX}`) {
        const entries = (await componentNames()).map(
          name => `  ${JSON.stringify(name)}: () => import('${ONE}${name}'),`
        );
        return `export default {\n${entries.join('\n')}\n};`;
      }
      if (id.startsWith(`\0${ONE}`)) {
        const source = await componentSource(id.slice(ONE.length + 1));
        return `export default ${JSON.stringify(source)};`;
      }
      return null;
    },
  };
}
