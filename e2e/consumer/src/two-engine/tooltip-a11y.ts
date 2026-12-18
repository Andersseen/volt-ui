import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * Tooltip behaviour a screen-reader or keyboard user depends on (Plan 26): content that stays
 * open while the pointer moves onto it, Escape, the description link, reopening, and teardown
 * when the trigger leaves the page. Same template, both engines.
 */
const TEMPLATE = `
  <button type="button" class="rounded border px-3 py-2" data-testid="tt-trigger"
    [voltTooltip]="tip" placement="bottom" [offset]="4" [delay]="0" [closeDelay]="150">Help</button>
  <button type="button" class="rounded border px-3 py-2" data-testid="tt-other">Other</button>
  <button type="button" class="rounded border px-3 py-2" data-testid="tt-toggle" (click)="show.set(!show())">toggle</button>
  @if (show()) {
    <button type="button" class="rounded border px-3 py-2" data-testid="tt-transient"
      [voltTooltip]="tip" placement="bottom" [offset]="4" [delay]="0" [closeDelay]="0">Transient</button>
  }
  <ng-template #tip>
    <volt-tooltip-content>Save your work</volt-tooltip-content>
  </ng-template>
`;

type Engine = Pick<typeof primitives, 'VoltTooltip' | 'VoltTooltipContent'>;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [engine.VoltTooltip, engine.VoltTooltipContent],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly show = signal(true);
  }
  return Fixture;
}

export const TooltipA11yPrimitives = fixture('app-tooltip-a11y-primitives', primitives);
export const TooltipA11yQuartz = fixture('app-tooltip-a11y-quartz', quartz as unknown as Engine);
