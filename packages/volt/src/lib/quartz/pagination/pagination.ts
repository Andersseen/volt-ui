import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  untracked,
} from '@angular/core';
import { PaginationDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import { cn } from '../../utils';

type PaginationAction = 'first' | 'previous' | 'next' | 'last';

/*
 * Quartz Headless backend for `volt-pagination`: same public contract as the ng-primitives one.
 *
 * Quartz's `PaginationDirective` owns the navigation rules (page clamping, disabled controls, focus
 * recovery when a boundary control disables itself). Volt owns `page`: it is written into the
 * directive, and only a user action (a click or key on a page or control button) flows back to the
 * model and emits `pageChange` — Quartz normalising an out-of-range page never does.
 *
 * The page and control buttons are Volt's own markup calling the directive: Quartz's control
 * directives write a fixed English `aria-label`, which would override the translatable `label`.
 */
@Component({
  selector: 'volt-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [PaginationDirective],
  host: {
    '[class]': 'classes()',
    '[attr.data-page]': 'page()',
    '[attr.data-page-count]': 'pageCount()',
    '[attr.data-first-page]': "firstPage() ? '' : null",
    '[attr.data-last-page]': "lastPage() ? '' : null",
    '[attr.data-disabled]': "disabled() ? '' : null",
  },
  template: `<ng-content />`,
})
export class VoltPagination {
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn('flex w-full items-center justify-center gap-1', this.class())
  );

  /** The current page. A static `page="3"` is the initial page; `[(page)]` keeps it in sync. */
  readonly page = model<number>(1);
  readonly pageCount = input<number, unknown>(0, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly quartz = inject(PaginationDirective, { self: true });

  /** On the first page (as the ng-primitives backend counts it: `page <= 1`). */
  readonly firstPage = computed(() => this.page() <= 1);
  /** On the last page (`page >= pageCount`). */
  readonly lastPage = computed(() => this.page() >= this.pageCount());
  /** The whole control is disabled (also when there is no page). */
  readonly isDisabled = computed(() => this.quartz.isDisabled());

  constructor() {
    // `pageCount` / `disabled` are Volt inputs; the directive reads them as its own.
    overrideQuartzInput(this.quartz, 'pageCount', this.pageCount);
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
    effect(() => {
      const page = this.page();
      untracked(() => {
        if (this.quartz.page() !== page) this.quartz.page.set(page);
      });
    });
  }

  /** Whether a control is disabled right now (group disabled, or at the boundary). */
  controlDisabled(action: PaginationAction): boolean {
    return this.quartz.controlDisabled(action);
  }

  isCurrent(page: number): boolean {
    return this.page() === page;
  }

  /** A user action: Quartz applies it, the resulting page becomes Volt's value. */
  go(target: PaginationAction | number, event?: Event): void {
    if (typeof target === 'number') this.quartz.setPage(target, undefined, event);
    else this.quartz[target](event);
    const page = this.quartz.page();
    if (page !== this.page()) this.page.set(page);
  }
}
