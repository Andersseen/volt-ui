import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  numberAttribute,
  computed,
} from '@angular/core';
import {
  injectPaginationState,
  NgpPagination,
  providePaginationState,
} from 'ng-primitives/pagination';
import { mirrorValue } from '../../mirror-value';
import { currentPage, keepPaginationFocus } from '../../pagination-state';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [providePaginationState()],
  host: {
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: NgpPagination,
      inputs: ['ngpPaginationPageCount: pageCount', 'ngpPaginationDisabled: disabled'],
    },
  ],
  template: `<ng-content />`,
})
export class VoltPagination {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('flex w-full items-center justify-center gap-1', this.class())
  );

  /**
   * The current page, a number: `[page]="3"` sets it and `[(page)]` keeps it in sync. A page outside
   * the collection is shown as the nearest one that exists; `page` itself changes, and `pageChange`
   * fires, only when the user moves.
   */
  readonly page = model<number>(1);
  readonly pageCount = input<number, unknown>(0, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly state = injectPaginationState();

  private readonly current = computed(() => currentPage(this.page(), this.pageCount()));

  constructor() {
    keepPaginationFocus(computed(() => this.state().page()));
    // Volt owns the page and mirrors it into the primitive without ever binding the primitive's own
    // `page` input, which would pin the component to the first value it was given (mirror-value.ts).
    mirrorValue(
      this.current,
      () => {
        const state = this.state();
        return {
          setValue: (page, options) => state.setPage(page, options),
          valueChange: state.pageChange,
        };
      },
      page => this.page.set(page)
    );
  }
}
