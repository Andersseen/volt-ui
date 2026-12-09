import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * Dropdown menu lifecycle and focus. Every trigger counts its `(opened)` / `(closed)` events into
 * `data-opened` / `data-closed`, so a test asserts exactly how many fired. The page also carries an
 * application menubar (`role="menuitem"`, focusable) before every menu, and a second independent
 * menu: focus on opening must land in the menu the trigger owns, never in another element that
 * merely looks like a menu item.
 */
const TEMPLATE = `
  <nav aria-label="Application" class="mb-6 flex gap-2" role="menubar">
    <a role="menuitem" tabindex="0" href="#" data-testid="app-menuitem">Home</a>
    <a role="menuitem" tabindex="-1" href="#">Settings</a>
  </nav>

  <div class="flex flex-wrap items-start gap-4">
    @if (showA()) {
      <button type="button" data-testid="trigger-a" [voltDropdownMenu]="menuA"
        (opened)="count('aOpened')" (closed)="count('aClosed')">File</button>
    }
    <button type="button" data-testid="trigger-b" [voltDropdownMenu]="menuB"
      (opened)="count('bOpened')" (closed)="count('bClosed')">Edit</button>
    <button type="button" data-testid="trigger-disabled" disabled [disabled]="true" [voltDropdownMenu]="menuB"
      (opened)="count('cOpened')" (closed)="count('cClosed')">Disabled</button>
    <button type="button" data-testid="destroy-a" (click)="showA.set(!showA())">Toggle File</button>
    <button type="button" data-testid="open-dialog" (click)="dialogOpen.set(true)">Open dialog</button>
  </div>

  <output data-testid="menu-state"
    [attr.data-a-opened]="counts().aOpened" [attr.data-a-closed]="counts().aClosed"
    [attr.data-b-opened]="counts().bOpened" [attr.data-b-closed]="counts().bClosed"
    [attr.data-c-opened]="counts().cOpened" [attr.data-c-closed]="counts().cClosed"
    [attr.data-d-opened]="counts().dOpened" [attr.data-d-closed]="counts().dClosed"
    [attr.data-picked]="picked().join(',')">{{ counts() | json }}</output>

  <ng-template #menuA>
    <volt-dropdown-menu>
      <volt-dropdown-menu-item (click)="pick('New')">New</volt-dropdown-menu-item>
      <volt-dropdown-menu-submenu-trigger [submenu]="recent">Open recent</volt-dropdown-menu-submenu-trigger>
      <volt-dropdown-menu-item (click)="pick('Save')">Save</volt-dropdown-menu-item>
    </volt-dropdown-menu>
  </ng-template>
  <ng-template #recent>
    <volt-dropdown-menu>
      <volt-dropdown-menu-item (click)="pick('report.pdf')">report.pdf</volt-dropdown-menu-item>
      <volt-dropdown-menu-item (click)="pick('notes.md')">notes.md</volt-dropdown-menu-item>
    </volt-dropdown-menu>
  </ng-template>
  <ng-template #menuB>
    <volt-dropdown-menu>
      <volt-dropdown-menu-item (click)="pick('Undo')">Undo</volt-dropdown-menu-item>
      <volt-dropdown-menu-item (click)="pick('Redo')">Redo</volt-dropdown-menu-item>
    </volt-dropdown-menu>
  </ng-template>

  <ng-template voltDialogRoot [open]="dialogOpen()" (openChange)="dialogOpen.set($event)">
    <div voltDialogOverlay></div>
    <div voltDialogContent class="max-w-sm">
      <h2 voltDialogTitle>Dialog with a menu</h2>
      <button type="button" data-testid="trigger-d" [voltDropdownMenu]="menuD"
        (opened)="count('dOpened')" (closed)="count('dClosed')">Actions</button>
    </div>
  </ng-template>
  <ng-template #menuD>
    <volt-dropdown-menu>
      <volt-dropdown-menu-item (click)="pick('Archive')">Archive</volt-dropdown-menu-item>
      <volt-dropdown-menu-item (click)="pick('Share')">Share</volt-dropdown-menu-item>
    </volt-dropdown-menu>
  </ng-template>
`;

type Counter =
  'aOpened' | 'aClosed' | 'bOpened' | 'bClosed' | 'cOpened' | 'cClosed' | 'dOpened' | 'dClosed';

class DropdownState {
  protected readonly showA = signal(true);
  protected readonly dialogOpen = signal(false);
  protected readonly picked = signal<string[]>([]);
  protected readonly counts = signal<Record<Counter, number>>({
    aOpened: 0,
    aClosed: 0,
    bOpened: 0,
    bClosed: 0,
    cOpened: 0,
    cClosed: 0,
    dOpened: 0,
    dClosed: 0,
  });

  count(name: Counter): void {
    this.counts.update(counts => ({ ...counts, [name]: counts[name] + 1 }));
  }

  pick(item: string): void {
    this.picked.update(list => [...list, item]);
  }
}

type Engine = Pick<
  typeof primitives,
  | 'VoltDropdownMenuTrigger'
  | 'VoltDropdownMenu'
  | 'VoltDropdownMenuItem'
  | 'VoltDropdownMenuSubmenuTrigger'
  | 'VoltDialogRoot'
  | 'VoltDialogOverlay'
  | 'VoltDialogContent'
  | 'VoltDialogTitle'
>;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
      JsonPipe,
      engine.VoltDropdownMenuTrigger,
      engine.VoltDropdownMenu,
      engine.VoltDropdownMenuItem,
      engine.VoltDropdownMenuSubmenuTrigger,
      engine.VoltDialogRoot,
      engine.VoltDialogOverlay,
      engine.VoltDialogContent,
      engine.VoltDialogTitle,
    ],
    template: TEMPLATE,
  })
  class Fixture extends DropdownState {}
  return Fixture;
}

export const DropdownPrimitives = fixture('app-dropdown-primitives', primitives);
export const DropdownQuartz = fixture('app-dropdown-quartz', quartz as unknown as Engine);
