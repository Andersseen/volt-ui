import { describe, expect, it } from 'vitest';
import { COMPONENT_GROUPS, type ComponentMetadata } from './component-metadata';
import { COMPONENT_SEARCH_TERMS, filterComponentGroups } from './component-search';
import { foldSearchText } from './search/search-text';

/** The catalog as an English reader sees it, enough for matching: name and slug. */
const describe_ = (component: ComponentMetadata) => ({
  name: component.label ?? component.name,
  description: '',
  group: '',
});

const names = (query: string) =>
  filterComponentGroups(COMPONENT_GROUPS, query, describe_).flatMap(group =>
    group.components.map(component => component.name)
  );

describe('component search', () => {
  it('finds a component by the word another library uses for it', () => {
    expect(names('modal')).toEqual(['dialog']);
    expect(names('searchable select')).toEqual(['combobox']);
    expect(names('snackbar')).toEqual(['toast']);
    expect(names('datepicker')).toContain('date-picker');
  });

  it('matches every word, so a longer query narrows the result', () => {
    expect(names('select').length).toBeGreaterThan(names('searchable select').length);
  });

  it('finds a component by its everyday name in Spanish and Ukrainian', () => {
    expect(names('ventana modal')).toEqual(['dialog']);
    expect(names('fecha')).toEqual(['date-picker']);
    expect(names('вкладки')).toEqual(['tabs']);
  });

  it('forgives one wrong letter, only when nothing matches as typed', () => {
    expect(names('dialgo')).toEqual(['dialog']);
    expect(names('calendaro')).toEqual(['date-picker']);
    expect(names('modal')).toEqual(['dialog']);
  });

  it('ignores case and accents, and treats a slug like its words', () => {
    expect(foldSearchText('  Diálogo ')).toBe('dialogo');
    expect(names('DATE PICKER')).toContain('date-picker');
  });

  it('keeps the catalog order and drops the groups with no match', () => {
    const groups = filterComponentGroups(COMPONENT_GROUPS, 'modal', describe_);
    expect(groups).toHaveLength(1);
    expect(filterComponentGroups(COMPONENT_GROUPS, '', describe_)).toEqual(COMPONENT_GROUPS);
    expect(filterComponentGroups(COMPONENT_GROUPS, 'zzzz', describe_)).toEqual([]);
  });

  it('only carries search terms for components the catalog has', () => {
    const known = new Set(COMPONENT_GROUPS.flatMap(group => group.components.map(c => c.name)));
    for (const name of Object.keys(COMPONENT_SEARCH_TERMS)) {
      expect(known.has(name), name).toBe(true);
    }
  });
});
