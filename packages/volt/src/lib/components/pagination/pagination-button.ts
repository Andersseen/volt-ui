import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { injectPaginationState, NgpPaginationButton } from 'ng-primitives/pagination';
import { paginationButtonVariants, type PaginationButtonVariants } from './variants';
import { pageTotal } from '../../pagination-state';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-pagination-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgpPaginationButton],
  host: {
    '[class]': 'hostClasses()',
  },
  template: `
    <button
      ngpPaginationButton
      [ngpPaginationButtonPage]="page()"
      [ngpPaginationButtonDisabled]="disabled() || empty()"
      [class]="classes()"
      type="button"
    >
      {{ page() }}
    </button>
  `,
})
export class VoltPaginationButton {
  readonly class = input<string>('');

  protected readonly hostClasses = injectHostClasses(() => cn('inline-flex', this.class()));

  readonly page = input.required<number, unknown>({ transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly variant = input<PaginationButtonVariants['variant']>('default');

  private readonly pagination = injectPaginationState();
  /** No page to go to while the collection is empty or not loaded. */
  protected readonly empty = computed(() => pageTotal(this.pagination().pageCount()) === 0);

  protected readonly classes = computed(() =>
    paginationButtonVariants({ variant: this.variant() })
  );
}
