import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';
import type { OverlayPlacement } from '@quartz-headless/core';
import { MenuTriggerDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';

/** Where the menu opens relative to its trigger. */
export type VoltDropdownMenuPlacement = OverlayPlacement;

/*
 * Quartz Headless backend for `[voltDropdownMenu]`.
 *
 * `[voltDropdownMenu]` takes the menu's `TemplateRef` (required, as Quartz needs one to open).
 * Carried over: the menu template, `placement`, `offset` (a number), `flip` (a boolean) and `disabled`.
 * A click, Enter or Space toggles the menu and focuses its first item; ArrowDown / ArrowUp open it on
 * the first / last item; Escape, Tab, a selection or a press outside close it, and focus returns to
 * the trigger. The trigger carries `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`.
 *
 * Not carried over (no Quartz 0.16 counterpart; a template that sets one fails to compile): `shift`,
 * `container`, `scrollBehavior`, `cooldown`, `context`, `triggers` (hover / focus opening),
 * `showDelay`, `hideDelay`, and a component type as the menu.
 */
@Directive({
  selector: '[voltDropdownMenu]',
  hostDirectives: [
    {
      directive: MenuTriggerDirective,
      inputs: ['menu: voltDropdownMenu'],
      outputs: ['opened', 'closed'],
    },
  ],
  host: {
    '[attr.data-open]': "quartz.isOpen() ? '' : null",
  },
})
export class VoltDropdownMenuTrigger {
  protected readonly quartz = inject(MenuTriggerDirective, { self: true });

  readonly placement = input<VoltDropdownMenuPlacement>('bottom-start');
  readonly offset = input<number>(4);
  readonly flip = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  constructor() {
    overrideQuartzInput(this.quartz, 'placement', this.placement);
    overrideQuartzInput(this.quartz, 'offset', this.offset);
    overrideQuartzInput(this.quartz, 'flip', this.flip);
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
  }

  /** Whether the menu is open. */
  readonly open = computed(() => this.quartz.isOpen());
}
