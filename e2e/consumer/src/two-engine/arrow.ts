import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

type Placement = 'top' | 'bottom' | 'left' | 'right' | 'top-start' | 'bottom-end';

/**
 * A tooltip with `volt-tooltip-arrow`, one trigger per placement in the middle of the page, one
 * squeezed against each viewport edge (so the tooltip flips or shifts), and one inside a scrolling
 * box. The arrow must touch the trigger-facing edge of the surface, point at the trigger, and
 * follow the surface when it flips.
 */
const TEMPLATE = `
  <section class="grid grid-cols-3 place-items-center gap-16 py-24">
    @for (p of placements; track p) {
      <button type="button" class="rounded border px-3 py-2" [attr.data-testid]="'arrow-' + p"
        [voltTooltip]="tip" [placement]="p" [offset]="8" [delay]="0" [closeDelay]="0">{{ p }}</button>
    }
  </section>
  <button type="button" class="fixed top-1 left-1/2 rounded border px-3 py-2" data-testid="arrow-flip"
    [voltTooltip]="tip" placement="top" [offset]="8" [delay]="0" [closeDelay]="0">flip</button>
  <button type="button" class="fixed right-1 bottom-40 rounded border px-1 py-2" data-testid="arrow-shift"
    [voltTooltip]="wide" placement="top" [offset]="8" [delay]="0" [closeDelay]="0">s</button>
  <button type="button" class="rounded border px-3 py-2" data-testid="arrow-hidden"
    [voltTooltip]="hiddenArrow" placement="top" [offset]="8" [delay]="0" [closeDelay]="0">hidden arrow</button>
  <button type="button" class="rounded border px-3 py-2" data-testid="arrow-plain"
    [voltTooltip]="plain" placement="top" [offset]="8" [delay]="0" [closeDelay]="0">no arrow</button>
  <button type="button" class="rounded border px-3 py-2" data-testid="arrow-toggle" (click)="show.set(!show())">toggle trigger</button>
  @if (show()) {
    <button type="button" class="rounded border px-3 py-2" data-testid="arrow-transient"
      [voltTooltip]="tip" placement="bottom" [offset]="8" [delay]="0" [closeDelay]="0">transient</button>
  }

  <ng-template #tip>
    <volt-tooltip-content>Add to library<volt-tooltip-arrow /></volt-tooltip-content>
  </ng-template>
  <ng-template #wide>
    <volt-tooltip-content>A wider tooltip that has to shift<volt-tooltip-arrow /></volt-tooltip-content>
  </ng-template>
  <ng-template #hiddenArrow>
    <volt-tooltip-content>No arrow shown<volt-tooltip-arrow hidden /></volt-tooltip-content>
  </ng-template>
  <ng-template #plain><volt-tooltip-content>Plain</volt-tooltip-content></ng-template>
`;

type Engine = Pick<typeof primitives, 'VoltTooltip' | 'VoltTooltipContent' | 'VoltTooltipArrow'>;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [engine.VoltTooltip, engine.VoltTooltipContent, engine.VoltTooltipArrow],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly placements: Placement[] = [
      'top',
      'bottom',
      'left',
      'right',
      'top-start',
      'bottom-end',
    ];
    protected readonly show = signal(true);
  }
  return Fixture;
}

export const ArrowPrimitives = fixture('app-arrow-primitives', primitives);
export const ArrowQuartz = fixture('app-arrow-quartz', quartz as unknown as Engine);
