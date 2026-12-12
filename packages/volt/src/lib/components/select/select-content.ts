import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { injectSelectState, NgpSelectDropdown } from 'ng-primitives/select';
import { forwardClassFromHost } from '../../host-forwarding';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../theme/theme-scope';

@Component({
  selector: 'volt-select-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgpSelectDropdown, VoltThemeInherit],
  template: `
    <div #dropdown ngpSelectDropdown voltThemeInherit [class]="classes()">
      <div class="p-1 w-full flex flex-col">
        <ng-content />
      </div>
    </div>
  `,
})
export class VoltSelectContent {
  /** Classes for the inner element, merged over the defaults with `cn()`. */
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'absolute block z-50 min-w-[var(--ngp-select-width)] max-w-[var(--ngp-select-width)] w-full overflow-hidden rounded-md border-(length:--border-width) border-border bg-popover text-popover-foreground shadow-md animate-in fade-in-80 zoom-in-95',
      this.class()
    )
  );

  private readonly dropdown = viewChild.required<ElementRef<HTMLElement>>('dropdown');

  constructor() {
    forwardClassFromHost();
    // ng-primitives 0.132 positions the portal's root, which here is this zero-height wrapper, so
    // `flip` saw room for any list and a first open near the bottom edge left options off screen.
    // Menu and popover register their panel themselves; the select dropdown does not. The overlay
    // forgets it on close, so it is named on every open. Remove once the dropdown does this itself
    // (contract: `two-engine-drawer-reflow.spec.ts`).
    const select = injectSelectState();
    effect(() => {
      const state = select();
      if (state?.open()) {
        state.overlay()?.registerOutletElement(this.dropdown().nativeElement);
      }
    });
  }
}
