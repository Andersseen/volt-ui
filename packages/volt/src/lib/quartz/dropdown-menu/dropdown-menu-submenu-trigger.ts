import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  effect,
  inject,
  input,
  viewChild,
  type TemplateRef,
} from '@angular/core';
import type { OverlayPlacement } from '@quartz-headless/core';
import { MenuItemDirective, MenuService } from '@quartz-headless/primitives';
import { forwardClassFromHost } from '../../host-forwarding';
import { registerSubmenuPanel } from './submenu-close';
import { cn } from '../../utils';

/*
 * Quartz-entry submenu trigger: a menu item that opens `submenu` beside itself (at the inline end by
 * default, first item focused; ArrowRight / Enter / Space open it, ArrowLeft / Escape close it).
 * `placement` and `offset` replace Quartz's default side and 4 px gap on the next open.
 *
 * Choosing an item in the submenu closes the whole menu, as on ng-primitives, wherever the submenu's
 * `<ng-template>` is declared. Quartz links a submenu to its root menu through the injector of the
 * place the template is declared, so a template declared beside the root menu's (the usual layout)
 * would close nothing; this trigger closes the root menu it belongs to instead (a no-op when Quartz
 * already has).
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
      [submenuOverlayOptions]="submenuOptions()"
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
  /** Side the submenu opens on; unbound, the inline end (left in right-to-left). */
  readonly placement = input<OverlayPlacement | undefined>(undefined);
  readonly offset = input<number>(4);
  /** Classes for the inner element, merged over the defaults with `cn()`. */
  readonly class = input<string>('');

  protected readonly submenuOptions = computed(() => {
    const placement = this.placement();
    // `placement: undefined` would erase Quartz's direction-aware default.
    return placement ? { placement, offset: this.offset() } : { offset: this.offset() };
  });

  protected readonly classes = computed(() =>
    cn(
      'relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-inset-xs py-item-y text-sm outline-hidden data-[hover]:bg-accent data-[hover]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.class()
    )
  );

  private readonly item = viewChild.required(MenuItemDirective);
  private readonly parentMenu = inject(MenuService, { optional: true });

  constructor() {
    forwardClassFromHost();
    const document = inject(DOCUMENT);
    effect(onCleanup => {
      const id = this.item().submenuPanelId();
      const panel = id ? document.getElementById(id) : null;
      const parent = this.parentMenu;
      if (!panel || !parent) return;
      onCleanup(registerSubmenuPanel(panel, () => parent.closeAll(true)));
    });
  }
}
