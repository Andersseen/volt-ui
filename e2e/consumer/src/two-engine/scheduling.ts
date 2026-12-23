import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * Activation scheduling and nested overlays (Plan 28): hover, focus and touch activation of a
 * delayed menu, two sibling popovers with form fields, and a hover menu inside a modal dialog and
 * a drawer. One template, both engines.
 */
const TEMPLATE = `
  <div class="flex flex-wrap gap-24">
    <button type="button" class="rounded border px-3 py-2" [voltDropdownMenu]="menu"
      [triggers]="['click', 'hover']" [showDelay]="150" [hideDelay]="150"
      (opened)="log('opened')" (closed)="log('closed')">Hover actions</button>
    <button type="button" class="rounded border px-3 py-2" [voltDropdownMenu]="menu"
      [triggers]="['focus']">Focus actions</button>
    <button type="button" class="rounded border px-3 py-2" [voltPopover]="first"
      [showDelay]="100">First</button>
    <button type="button" class="rounded border px-3 py-2" [voltPopover]="second"
      [showDelay]="100">Second</button>
    @if (show()) {
      <button type="button" class="rounded border px-3 py-2" [voltPopover]="first"
        [showDelay]="600" data-testid="transient">Transient</button>
    }
    <button type="button" class="rounded border px-3 py-2" data-testid="remove"
      (click)="show.set(false)">Remove</button>
    <button type="button" class="rounded border px-3 py-2" [voltDialog]="dialog">Open dialog</button>
    <button type="button" class="rounded border px-3 py-2" [voltDrawer]="drawer">Open drawer</button>
  </div>
  <p data-testid="log" class="mt-24">{{ events().join(',') }}</p>

  <ng-template #menu>
    <volt-dropdown-menu>
      <volt-dropdown-menu-item>Edit</volt-dropdown-menu-item>
      <volt-dropdown-menu-item>Delete</volt-dropdown-menu-item>
    </volt-dropdown-menu>
  </ng-template>
  <ng-template #first>
    <volt-popover-content><label>Name <input class="rounded border" /></label></volt-popover-content>
  </ng-template>
  <ng-template #second>
    <volt-popover-content><label>Email <input class="rounded border" /></label></volt-popover-content>
  </ng-template>

  <ng-template #dialog>
    <div voltDialogOverlay></div>
    <div voltDialogContent>
        <h2 voltDialogTitle>Settings</h2>
        <button type="button" class="rounded border px-3 py-2" [voltDropdownMenu]="menu"
          [triggers]="['click', 'hover']">Dialog actions</button>
        <label>Note <input class="rounded border" data-testid="dialog-note" /></label>
    </div>
  </ng-template>

  <ng-template #drawer>
    <div voltDrawerOverlay></div>
    <div voltDrawerContent side="right">
      <h2 voltDrawerTitle>Filters</h2>
      <button type="button" class="rounded border px-3 py-2" [voltDropdownMenu]="menu">Drawer actions</button>
    </div>
  </ng-template>
`;

type Engine = typeof primitives;
const NAMES = [
  'VoltDropdownMenuTrigger',
  'VoltDropdownMenu',
  'VoltDropdownMenuItem',
  'VoltPopoverTrigger',
  'VoltPopoverContent',
  'VoltDialog',
  'VoltDialogOverlay',
  'VoltDialogContent',
  'VoltDialogTitle',
  'VoltDrawer',
  'VoltDrawerOverlay',
  'VoltDrawerContent',
  'VoltDrawerTitle',
] as const;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: NAMES.map(name => engine[name] as Type<unknown>),
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly show = signal(true);
    protected readonly events = signal<string[]>([]);
    protected log(event: string): void {
      this.events.update(events => [...events, event]);
    }
  }
  return Fixture;
}

export const SchedulingPrimitives = fixture('app-scheduling-primitives', primitives);
export const SchedulingQuartz = fixture('app-scheduling-quartz', quartz as unknown as Engine);
