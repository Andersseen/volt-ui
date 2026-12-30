import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  computed,
  inject,
} from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltPagination } from './pagination';

/* Quartz-entry control: same contract as the ng-primitives one, driven by Quartz's pagination state. */
@Component({
  selector: 'volt-pagination-first',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `
    <button
      data-qz-pagination-action="first"
      [disabled]="isDisabled()"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.data-disabled]="isDisabled() ? '' : null"
      [attr.data-first-page]="pagination.firstPage() ? '' : null"
      (click)="pagination.go('first', $event)"
      class="inline-flex h-control-dense w-control-dense items-center justify-center rounded-md border-(length:--volt-control-border-width) border-input bg-background text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
      type="button"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m11 17-5-5 5-5" />
        <path d="m18 17-5-5 5-5" />
      </svg>
      <span class="sr-only">{{ label() }}</span>
    </button>
  `,
})
export class VoltPaginationFirst {
  readonly class = input<string>('');

  /** The button's accessible name; it shows only an icon. Set it in your app's language. */
  readonly label = input('First page');

  protected readonly classes = injectHostClasses(() => cn('inline-flex', this.class()));

  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  protected readonly pagination = inject(VoltPagination);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.pagination.controlDisabled('first')
  );
}
