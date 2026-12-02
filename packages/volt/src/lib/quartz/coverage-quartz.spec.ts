import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { VoltCombobox } from './combobox';
import * as Nav from './navigation-menu';
import { VoltProgress } from './progress';
import { VoltSlider } from './slider';

/*
 * Quartz-only behaviour of the coverage families: what the Quartz engine guarantees beyond the
 * shared contract (testing/coverage-contract.ts), and the places Volt adapts Quartz 0.16.
 */
describe('Quartz progress', () => {
  it('treats a non-finite value as indeterminate', async () => {
    await render(`<volt-progress [value]="nan" aria-label="Sync" />`, {
      imports: [VoltProgress],
      componentProperties: { nan: Number.NaN },
    });
    const bar = screen.getByRole('progressbar', { name: 'Sync' });
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(bar).toHaveAttribute('data-indeterminate');
  });
});

describe('Quartz slider', () => {
  it('snaps decimal steps without floating-point drift', async () => {
    await render(
      `<volt-slider [value]="0.2" [min]="0" [max]="1" [step]="0.1" ariaLabel="Opacity" />`,
      { imports: [VoltSlider] }
    );
    const thumb = screen.getByRole('slider');
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(thumb).toHaveAttribute('aria-valuenow', '0.3');
  });

  it('mirrors the horizontal arrow keys in a right-to-left document', async () => {
    await render(`<div dir="rtl"><volt-slider [value]="50" ariaLabel="Volume" /></div>`, {
      imports: [VoltSlider],
    });
    const thumb = screen.getByRole('slider');
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(thumb).toHaveAttribute('aria-valuenow', '49');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(thumb).toHaveAttribute('aria-valuenow', '51');
  });

  it('pages by a tenth of the range', async () => {
    await render(`<volt-slider [value]="50" ariaLabel="Volume" />`, { imports: [VoltSlider] });
    const thumb = screen.getByRole('slider');
    thumb.focus();
    await userEvent.keyboard('{PageUp}');
    expect(thumb).toHaveAttribute('aria-valuenow', '60');
  });

  it('keeps the thumb a div: no button-only type or disabled attributes', async () => {
    await render(`<volt-slider disabled ariaLabel="Volume" />`, { imports: [VoltSlider] });
    const thumb = screen.getByRole('slider');
    expect(thumb.tagName).toBe('DIV');
    expect(thumb).not.toHaveAttribute('type');
    expect(thumb).not.toHaveAttribute('disabled');
    expect(thumb).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('Quartz navigation menu', () => {
  const imports = Object.values(Nav).filter(v => typeof v === 'function' && 'ɵcmp' in v) as never[];
  const template = `
    <volt-navigation-menu aria-label="Site">
      <volt-navigation-menu-list>
        <volt-navigation-menu-item><a voltNavigationMenuLink href="/home">Home</a></volt-navigation-menu-item>
        <volt-navigation-menu-item value="more">
          <volt-navigation-menu-trigger [content]="panel">More</volt-navigation-menu-trigger>
          <ng-template #panel><volt-navigation-menu-content><a href="/blog">Blog</a></volt-navigation-menu-content></ng-template>
        </volt-navigation-menu-item>
        <volt-navigation-menu-item><a voltNavigationMenuLink href="/pricing">Pricing</a></volt-navigation-menu-item>
      </volt-navigation-menu-list>
    </volt-navigation-menu>`;

  it('moves between links and triggers with the arrow keys, and ArrowDown opens a panel', async () => {
    await render(template, { imports });
    const home = screen.getByRole('link', { name: 'Home' });
    const more = screen.getByRole('button', { name: /More/ });
    home.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(more).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Pricing' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(home).toHaveFocus();
    more.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));
    const panel = document.getElementById(more.getAttribute('aria-controls')!);
    expect(panel).toHaveAttribute('role', 'region');
    expect(panel).toHaveAttribute('data-open');
  });

  it('reports the open item through value / valueChange (null when none)', async () => {
    const changes: (string | null)[] = [];
    await render(
      template.replace(
        'aria-label="Site"',
        'aria-label="Site" (valueChange)="changes.push($event)"'
      ),
      {
        imports,
        componentProperties: { changes },
      }
    );
    await userEvent.click(screen.getByRole('button', { name: /More/ }));
    await waitFor(() => expect(changes).toEqual(['more']));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(changes).toEqual(['more', null]));
  });
});

describe('Quartz combobox', () => {
  it('uses only the declared listbox and options inside the popup (no ng-primitives markers)', async () => {
    await render(`<volt-combobox label="Fruit" [items]="items" />`, {
      imports: [VoltCombobox],
      componentProperties: { items: ['Apple'] },
    });
    await userEvent.click(screen.getByRole('combobox'));
    const listbox = await screen.findByRole('listbox');
    expect(listbox.outerHTML).not.toMatch(/ngp/);
  });
});
