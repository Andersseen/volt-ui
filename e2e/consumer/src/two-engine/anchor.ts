import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * `volt-button` used where a consumer writes it: inside a sentence. Its overlays (a tooltip, a
 * popover and a dropdown menu, each a directive on the `volt-button` host) must be placed against
 * the button the person sees, not against the line box of an inline host.
 */
const TEMPLATE = `
  <p class="max-w-md text-sm leading-8" data-testid="sentence">
    Save your draft with
    <volt-button size="sm" data-testid="tooltip-button" [voltTooltip]="tip" placement="bottom" [offset]="8">Tooltip</volt-button>
    or pick an action from
    <volt-button size="sm" data-testid="menu-button" [voltDropdownMenu]="menu" placement="bottom-start" [offset]="4">Menu</volt-button>
    and read more in
    <volt-button size="sm" data-testid="popover-button" [voltPopover]="pop" placement="bottom" [offset]="4">Popover</volt-button>
    before you leave.
  </p>
  <!-- the test adds the hidden utility to a host: kept in this file so Tailwind generates it -->
  <span class="hidden">hidden</span>

  <ng-template #tip><volt-tooltip-content>Saved locally</volt-tooltip-content></ng-template>
  <ng-template #menu>
    <volt-dropdown-menu>
      <volt-dropdown-menu-item>Rename</volt-dropdown-menu-item>
      <volt-dropdown-menu-item>Delete</volt-dropdown-menu-item>
    </volt-dropdown-menu>
  </ng-template>
  <ng-template #pop><volt-popover-content>Details</volt-popover-content></ng-template>
`;

type Engine = Pick<
  typeof primitives,
  | 'VoltButton'
  | 'VoltTooltip'
  | 'VoltTooltipContent'
  | 'VoltDropdownMenuTrigger'
  | 'VoltDropdownMenu'
  | 'VoltDropdownMenuItem'
  | 'VoltPopoverTrigger'
  | 'VoltPopoverContent'
>;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
      engine.VoltButton,
      engine.VoltTooltip,
      engine.VoltTooltipContent,
      engine.VoltDropdownMenuTrigger,
      engine.VoltDropdownMenu,
      engine.VoltDropdownMenuItem,
      engine.VoltPopoverTrigger,
      engine.VoltPopoverContent,
    ],
    template: TEMPLATE,
  })
  class Fixture {}
  return Fixture;
}

export const AnchorPrimitives = fixture('app-anchor-primitives', primitives);
export const AnchorQuartz = fixture('app-anchor-quartz', quartz as unknown as Engine);
