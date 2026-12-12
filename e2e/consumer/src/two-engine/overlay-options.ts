import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * Where an overlay renders and what it is placed against: a container of the page's own, an anchor
 * that is not the trigger (and can change), a submenu on a chosen side, a trigger inside a
 * transformed panel; and a 10,000-option virtualized Select and Combobox with real layout.
 */
const TEMPLATE = `
  <div id="scope" data-testid="scope"></div>

  <div class="mt-24 flex flex-wrap items-start gap-24 pl-64" style="transform: translateZ(0)">
    <button type="button" data-testid="tooltip" [voltTooltip]="tip" placement="bottom" [offset]="12" container="#scope">Tooltip</button>
    <button type="button" data-testid="popover" [voltPopover]="pop" placement="bottom-start" [offset]="10" container="#scope" [anchor]="anchor() === 'first' ? first : second">Popover</button>
    <button type="button" data-testid="menu" [voltDropdownMenu]="menu" placement="bottom-start" [offset]="6" container="#scope">Menu</button>
  </div>

  <div class="mt-6 flex gap-40 pl-64">
    <span #first data-testid="anchor-first" class="inline-block border px-4 py-2">First anchor</span>
    <span #second data-testid="anchor-second" class="inline-block border px-4 py-2">Second anchor</span>
    <button type="button" data-testid="switch-anchor" (click)="anchor.set('second')">Use second</button>
  </div>

  <div class="mt-40 flex gap-8">
    <div class="w-64">
      <volt-select data-testid="select" aria-label="City" placeholder="Pick a city" container="#scope" [displayWith]="label">
        <volt-select-content>
          <volt-virtual-options [items]="cities" [itemLabel]="label" [itemSize]="32" [height]="224">
            <ng-template let-city let-index="index">
              <volt-select-item [value]="city" [index]="index">{{ city.name }}</volt-select-item>
            </ng-template>
          </volt-virtual-options>
        </volt-select-content>
      </volt-select>
    </div>
    <div class="w-64">
      <volt-combobox data-testid="combobox" label="Search city" virtual [items]="cities" [itemLabel]="label" [itemSize]="32" />
    </div>
  </div>

  <ng-template #tip><volt-tooltip-content>Placed by options</volt-tooltip-content></ng-template>
  <ng-template #pop><volt-popover-content>Details</volt-popover-content></ng-template>
  <ng-template #menu>
    <volt-dropdown-menu>
      <volt-dropdown-menu-item>Rename</volt-dropdown-menu-item>
      <volt-dropdown-menu-submenu-trigger [submenu]="sub" placement="left-start" [offset]="8">Move to</volt-dropdown-menu-submenu-trigger>
    </volt-dropdown-menu>
  </ng-template>
  <ng-template #sub>
    <volt-dropdown-menu data-testid="submenu">
      <volt-dropdown-menu-item>Archive</volt-dropdown-menu-item>
    </volt-dropdown-menu>
  </ng-template>
`;

type Engine = Pick<
  typeof primitives,
  | 'VoltTooltip'
  | 'VoltTooltipContent'
  | 'VoltDropdownMenuTrigger'
  | 'VoltDropdownMenu'
  | 'VoltDropdownMenuItem'
  | 'VoltDropdownMenuSubmenuTrigger'
  | 'VoltPopoverTrigger'
  | 'VoltPopoverContent'
  | 'VoltSelect'
  | 'VoltSelectContent'
  | 'VoltSelectItem'
  | 'VoltCombobox'
  | 'VoltVirtualOptions'
>;

const CITIES = Array.from({ length: 10_000 }, (_, id) => ({ id, name: `City ${id}` }));

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
      engine.VoltTooltip,
      engine.VoltTooltipContent,
      engine.VoltDropdownMenuTrigger,
      engine.VoltDropdownMenu,
      engine.VoltDropdownMenuItem,
      engine.VoltDropdownMenuSubmenuTrigger,
      engine.VoltPopoverTrigger,
      engine.VoltPopoverContent,
      engine.VoltSelect,
      engine.VoltSelectContent,
      engine.VoltSelectItem,
      engine.VoltCombobox,
      engine.VoltVirtualOptions,
    ],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly cities = CITIES;
    protected readonly anchor = signal<'first' | 'second'>('first');
    protected readonly label = (city: unknown) => (city as { name: string } | null)?.name ?? '';
  }
  return Fixture;
}

export const OverlayOptionsPrimitives = fixture('app-overlay-options-primitives', primitives);
export const OverlayOptionsQuartz = fixture(
  'app-overlay-options-quartz',
  quartz as unknown as Engine
);
