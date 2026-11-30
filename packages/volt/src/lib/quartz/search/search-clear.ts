import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { forwardAttributesFromHost, forwardClassFromHost } from '../../host-forwarding';
import { injectVoltInteractions } from '../../interactions';
import { cn } from '../../utils';
import { VoltSearch } from './search';

/**
 * Clear button for `<volt-search>` (Quartz entry; same contract as the ng-primitives one). Usually
 * icon-only: give it a name with `aria-label`, which is applied to the native `<button>` together
 * with `class`.
 */
@Component({
  selector: 'volt-search-clear',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #native
      type="button"
      tabindex="-1"
      [disabled]="search.locked()"
      [attr.data-disabled]="search.locked() ? '' : null"
      [attr.data-empty]="search.empty() ? '' : null"
      [class]="classes()"
      [attr.aria-label]="ariaLabel() || null"
      (click)="search.clear()"
    >
      <ng-content />
    </button>
  `,
})
export class VoltSearchClear {
  protected readonly search = inject(VoltSearch);

  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'inline-flex h-control-sm w-control-sm items-center justify-center rounded-md text-muted-foreground transition-colors data-[empty]:hidden data-[hover]:bg-accent data-[hover]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.class()
    )
  );

  private readonly native = viewChild.required<ElementRef<HTMLButtonElement>>('native');

  constructor() {
    forwardClassFromHost();
    forwardAttributesFromHost('aria-label');
    injectVoltInteractions({
      hover: true,
      press: true,
      focusVisible: true,
      disabled: this.search.locked,
      element: () => this.native().nativeElement,
    });
  }
}
