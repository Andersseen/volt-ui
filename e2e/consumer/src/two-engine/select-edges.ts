import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * A Select's first open where there is little room: triggers held near the top and bottom edges of
 * the viewport (in the page and in a Dialog), long translated options, options that arrive after the
 * popup is open, and a virtualized list. `?case=` picks the trigger, `&rtl` flips the document.
 */
const TEMPLATE = `
  @if (only === 'top') {
  <div class="fixed left-2 top-2 w-64">
    <volt-select aria-label="Near the top" placeholder="Top">
      <volt-select-content>
        @for (option of long; track option) {
          <volt-select-item [value]="option">{{ option }}</volt-select-item>
        }
      </volt-select-content>
    </volt-select>
  </div>
  }

  @if (only === 'bottom') {
  <div class="fixed bottom-2 left-2 w-64">
    <volt-select aria-label="Near the bottom" placeholder="Bottom">
      <volt-select-content>
        @for (option of long; track option) {
          <volt-select-item [value]="option">{{ option }}</volt-select-item>
        }
      </volt-select-content>
    </volt-select>
  </div>
  }

  @if (only === 'later') {
  <div class="fixed bottom-2 left-2 w-64">
    <volt-select aria-label="Loaded later" placeholder="Later" (click)="load()">
      <volt-select-content>
        @for (option of later(); track option) {
          <volt-select-item [value]="option">{{ option }}</volt-select-item>
        }
      </volt-select-content>
    </volt-select>
  </div>
  }

  @if (only === 'virtual') {
  <div class="fixed bottom-2 left-2 w-64">
    <volt-select aria-label="Virtual" placeholder="Virtual" [displayWith]="label">
      <volt-select-content>
        <volt-virtual-options [items]="cities" [itemLabel]="label" [itemSize]="32" [height]="224">
          <ng-template let-city let-index="index">
            <volt-select-item [value]="city" [index]="index">{{ city.name }}</volt-select-item>
          </ng-template>
        </volt-virtual-options>
      </volt-select-content>
    </volt-select>
  </div>
  }

  @if (only === 'menu') {
    <volt-navigation-menu [showDelay]="1000">
      <volt-navigation-menu-list>
        <volt-navigation-menu-item>
          <volt-navigation-menu-trigger [content]="panel">Hover menu</volt-navigation-menu-trigger>
          <ng-template #panel>
            <volt-navigation-menu-content>
              <a voltNavigationMenuLink href="#menu">Panel link</a>
            </volt-navigation-menu-content>
          </ng-template>
        </volt-navigation-menu-item>
      </volt-navigation-menu-list>
    </volt-navigation-menu>
  }

  <div class="mt-40 pl-4">
    <button voltButton type="button" [voltDialog]="dialog">Open dialog</button>
  </div>
  <ng-template #dialog>
    <div voltDialogOverlay></div>
    <div voltDialogContent aria-label="Edges">
      <div class="h-40"></div>
      <volt-select aria-label="In a dialog" placeholder="Dialog">
        <volt-select-content>
          @for (option of long; track option) {
            <volt-select-item [value]="option">{{ option }}</volt-select-item>
          }
        </volt-select-content>
      </volt-select>
    </div>
  </ng-template>
`;

type Engine = Pick<
  typeof primitives,
  | 'VoltNativeButton'
  | 'VoltDialog'
  | 'VoltDialogContent'
  | 'VoltDialogOverlay'
  | 'VoltSelect'
  | 'VoltSelectContent'
  | 'VoltSelectItem'
  | 'VoltVirtualOptions'
  | 'VoltNavigationMenu'
  | 'VoltNavigationMenuList'
  | 'VoltNavigationMenuItem'
  | 'VoltNavigationMenuTrigger'
  | 'VoltNavigationMenuContent'
  | 'VoltNavigationMenuLink'
>;

const LONG = [
  'Guardar la configuración predeterminada',
  'Зберегти налаштування за замовчуванням',
  'Europe/Kyiv (Eastern European time)',
  'Europa/Madrid (hora central europea)',
];
const CITIES = Array.from({ length: 1_000 }, (_, id) => ({ id, name: `City ${id}` }));

const params = new URLSearchParams(location.hash.split('?')[1] ?? '');
if (params.has('rtl')) document.documentElement.dir = 'rtl';

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
      engine.VoltNativeButton,
      engine.VoltDialog,
      engine.VoltDialogContent,
      engine.VoltDialogOverlay,
      engine.VoltSelect,
      engine.VoltSelectContent,
      engine.VoltSelectItem,
      engine.VoltVirtualOptions,
      engine.VoltNavigationMenu,
      engine.VoltNavigationMenuList,
      engine.VoltNavigationMenuItem,
      engine.VoltNavigationMenuTrigger,
      engine.VoltNavigationMenuContent,
      engine.VoltNavigationMenuLink,
    ],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly only = params.get('case');
    protected readonly long = LONG;
    protected readonly cities = CITIES;
    protected readonly later = signal<string[]>([]);
    protected readonly label = (city: unknown) => (city as { name: string } | null)?.name ?? '';
    protected load(): void {
      setTimeout(() => this.later.set(LONG), 100);
    }
  }
  return Fixture;
}

export const SelectEdgesPrimitives = fixture('app-select-edges-primitives', primitives);
export const SelectEdgesQuartz = fixture('app-select-edges-quartz', quartz as unknown as Engine);
