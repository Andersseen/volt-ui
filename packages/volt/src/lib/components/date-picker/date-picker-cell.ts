import {
  ChangeDetectionStrategy,
  Component,
  input,
  type AfterViewInit,
  ElementRef,
  inject,
  Renderer2,
} from '@angular/core';
import { NgpDatePickerCell } from 'ng-primitives/date-picker';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-date-picker-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpDatePickerCell],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDatePickerCell implements AfterViewInit {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('relative size-control-dense p-0 text-center text-sm', this.class())
  );

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);

  /**
   * A `gridcell` must be owned by a `row`, and the row is the caller's own element (the one
   * carrying `*ngpDatePickerRowRender`), which nothing else names. A role already there is kept.
   */
  ngAfterViewInit(): void {
    const row = this.element.parentElement;
    if (row && !row.hasAttribute('role')) this.renderer.setAttribute(row, 'role', 'row');
  }
}
