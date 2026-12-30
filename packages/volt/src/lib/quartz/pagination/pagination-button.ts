import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import {
  paginationButtonVariants,
  type PaginationButtonVariants,
} from '../../components/pagination/variants';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltPagination } from './pagination';

/* Quartz-entry page button: same contract as the ng-primitives one. Its name is the page number. */
@Component({
  selector: 'volt-pagination-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
  },
  template: `
    <button
      [class]="classes()"
      type="button"
      [disabled]="isDisabled()"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.aria-current]="selected() ? 'page' : null"
      [attr.data-page]="page()"
      [attr.data-selected]="selected() ? '' : null"
      [attr.data-disabled]="isDisabled() ? '' : null"
      (click)="pagination.go(page(), $event)"
    >
      {{ page() }}
    </button>
  `,
})
export class VoltPaginationButton {
  protected readonly pagination = inject(VoltPagination);

  readonly class = input<string>('');

  protected readonly hostClasses = injectHostClasses(() => cn('inline-flex', this.class()));

  readonly page = input.required<number, unknown>({ transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly variant = input<PaginationButtonVariants['variant']>('default');

  protected readonly selected = computed(() => this.pagination.isCurrent(this.page()));
  protected readonly isDisabled = computed(
    () => this.disabled() || this.pagination.disabled() || this.pagination.isDisabled()
  );

  protected readonly classes = computed(() =>
    paginationButtonVariants({ variant: this.variant() })
  );
}
