import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { entriesOf } from '../lib/catalog';
import { ShowcasePager } from './showcase-pager';

const pager = (entryId: string) =>
  render(ShowcasePager, { inputs: { entryId }, providers: [provideRouter([])] });
const paths = () => screen.queryAllByRole('link').map(link => link.getAttribute('href'));

describe('ShowcasePager', () => {
  const heroes = entriesOf('blocks').filter(entry => entry.groupId === 'hero');

  it('links the blocks on each side, in the order of the listing', async () => {
    await pager(heroes[1].id);

    expect(screen.getByRole('navigation', { name: 'Previous and next pages' })).toBeInTheDocument();
    expect(paths()).toEqual([heroes[0].path, heroes[2].path]);
  });

  it('stays inside the category: nothing before the first, nothing after the last', async () => {
    const { rerender } = await pager(heroes[0].id);
    expect(paths()).toEqual([heroes[1].path]);

    await rerender({ inputs: { entryId: heroes[heroes.length - 1].id } });
    expect(paths()).toEqual([heroes[heroes.length - 2].path]);
  });
});
