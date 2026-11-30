import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type TemplateRef,
} from '@angular/core';
import { MenuItemDirective } from '@quartz-headless/primitives';
import { forwardClassFromHost } from '../../host-forwarding';
import { cn } from '../../utils';

/*
 * Quartz-entry submenu trigger: a menu item that opens `submenu` beside itself (at the inline end,
 * first item focused; ArrowRight / Enter / Space open it, ArrowLeft / Escape close it). Quartz 0.16
 * always places a submenu at the inline end with a 4 px offset, so the ng-primitives `placement` and
 * `offset` inputs are not carried over.
 */
@Component({
  selector: 'volt-dropdown-menu-submenu-trigger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuItemDirective],
  template: `
    <button
      type="button"
      qzMenuItem
      [disabled]="disabled()"
      [submenu]="$any(submenu())"
      [class]="classes()"
      [attr.data-disabled]="disabled() ? '' : null"
    >
      <span class="flex-1 text-left"><ng-content /></span>
      <span aria-hidden="true" class="text-muted-foreground">›</span>
    </button>
  `,
})
export class VoltDropdownMenuSubmenuTrigger {
  readonly submenu = input<TemplateRef<unknown> | undefined>(undefined);
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Classes for the inner element, merged over the defaults with `cn()`. */
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-inset-xs py-item-y text-sm outline-hidden data-[hover]:bg-accent data-[hover]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.class()
    )
  );

  constructor() {
    forwardClassFromHost();
  }
}
