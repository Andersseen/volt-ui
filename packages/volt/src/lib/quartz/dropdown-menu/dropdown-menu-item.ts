import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { MenuItemDirective } from '@quartz-headless/primitives';
import { injectVoltInteractions } from '../../interactions';
import { overrideQuartzInput } from '../../quartz-ids';
import { cn } from '../../utils';
import { closeRootOf } from './submenu-close';

/*
 * Quartz-entry menu item. Quartz's `MenuItemDirective` owns `role="menuitem"`, the roving
 * `tabindex`, `aria-disabled` and closing the menu on selection. A click selects it; so do Enter and
 * Space, which Volt turns into a DOM `click` so a consumer's `(click)` handler runs for every
 * activation, as with the ng-primitives backend (Quartz alone would only emit its `selected`).
 * In a submenu, the selection closes the whole menu (see `submenu-close.ts`).
 */
@Component({
  selector: 'volt-dropdown-menu-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [MenuItemDirective],
  host: {
    '[class]': 'classes()',
    '[attr.data-disabled]': "disabled() ? '' : null",
    '(keydown)': 'onKeydown($event)',
    '(click)': 'onSelected()',
  },
  template: `<ng-content />`,
})
export class VoltDropdownMenuItem {
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-inset-xs py-item-y text-sm outline-hidden data-[hover]:bg-accent data-[hover]:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.class()
    )
  );

  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  constructor() {
    overrideQuartzInput(inject(MenuItemDirective, { self: true }), 'disabled', this.disabled);
    injectVoltInteractions({
      hover: true,
      press: true,
      focusVisible: true,
      disabled: this.disabled,
    });
  }

  // Runs after Quartz's own click handler on this element has activated the item.
  protected onSelected(): void {
    if (!this.disabled()) closeRootOf(this.elementRef.nativeElement);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    if (!this.disabled()) this.elementRef.nativeElement.click();
  }
}
