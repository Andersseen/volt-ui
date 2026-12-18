import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * A Combobox whose popup must line up with the whole field (input and toggle), not with the input
 * alone. The wrapper's width is changeable and `?rtl` flips the document, so the same fixture proves
 * the alignment, the width and a field that resizes between two openings.
 */
const TEMPLATE = `
  <div data-testid="wrapper" class="relative" [style.width.px]="width()">
    <volt-combobox label="Framework" [items]="items" />
  </div>
  <button type="button" data-testid="widen" (click)="width.set(420)">Widen</button>
`;

type Engine = Pick<typeof primitives, 'VoltCombobox'>;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [engine.VoltCombobox],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly items = ['Angular', 'React', 'Vue', 'Svelte'];
    protected readonly width = signal(280);

    constructor() {
      if (location.hash.includes('rtl')) document.documentElement.dir = 'rtl';
    }
  }
  return Fixture;
}

export const ComboboxAnchorPrimitives = fixture('app-combobox-anchor-primitives', primitives);
export const ComboboxAnchorQuartz = fixture(
  'app-combobox-anchor-quartz',
  quartz as unknown as Engine
);
