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
import { MenuItemDirective, MenuService } from '@quartz-headless/primitives';
import { forwardClassFromHost } from '../../host-forwarding';
import { registerSubmenuPanel } from './submenu-close';
import { cn } from '../../utils';

/*
 * Quartz-entry submenu trigger: a menu item that opens `submenu` beside itself (at the inline end,
 * first item focused; ArrowRight / Enter / Space open it, ArrowLeft / Escape close it). Quartz 0.16
 * always places a submenu at the inline end with a 4 px offset, so the ng-primitives `placement` and
 * `offset` inputs are not carried over.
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
