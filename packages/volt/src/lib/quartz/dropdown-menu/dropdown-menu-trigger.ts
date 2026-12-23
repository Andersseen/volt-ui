import {
  numberAttribute,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import type { OverlayPlacement } from '@quartz-headless/core';
import { DEFAULT_MENU_TRIGGERS, MenuTriggerDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import type {
  VoltOverlayContainer,
  VoltOverlayFlip,
  VoltOverlayOffset,
  VoltOverlayShift,
} from '../../overlay-types';
import { flipEnabled, mainAxisOffset, toOverlayOptions } from '../../quartz-overlay-options';

/** Where the menu opens relative to its trigger. */
export type VoltDropdownMenuPlacement = OverlayPlacement;

/** The vocabulary of the default entry. Quartz knows the first three; see the comment below. */
type VoltMenuTriggerType = 'click' | 'hover' | 'focus' | 'enter' | 'arrowkey';

/*
 * Quartz Headless backend for `[voltDropdownMenu]`.
 *
 * `[voltDropdownMenu]` takes the menu's `TemplateRef` (required, as Quartz needs one to open).
 * Carried over: the menu template, `placement`, `offset`, `flip`, `shift`, `container`,
 * `scrollBehavior`, `disabled`, `triggers`, `showDelay` and `hideDelay`. Positioning options apply
 * on the next open.
 *
 * `triggers` picks what opens the menu besides the keyboard: `click`, `hover` (mouse and pen) and
 * `focus`. `enter` and `arrowkey` are accepted for compatibility and have no effect, because Quartz
 * never lets the keyboard be switched off: Enter, Space, ArrowDown, ArrowUp and touch taps always
 * open. A list with none of the three (`['enter']`, `[]`) therefore also opens on click. Delays
 * apply to click, hover and focus; arrow keys, Escape, an outside press, a selection, disabling and
 * destruction are immediate. A pointer leaving waits at least 100 ms, so it can reach the panel.
 * A click, Enter or Space toggles the menu and focuses its first item; ArrowDown / ArrowUp open it on
 * the first / last item; Escape, Tab, a selection or a press outside close it, and focus returns to
 * the trigger. The trigger carries `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`.
 *
 * `opened` and `closed` are Quartz's own events, with the contract of the ng-primitives trigger:
 * one `opened` per opening, one `closed` per closing, nothing for a disabled trigger or a submenu,
 * and nothing more once the trigger is being destroyed (Quartz closes an open menu then and would
 * report it).
 *
 * Differences: an unbound `scrollBehavior` closes the menu on scroll (Quartz's default; the
 * ng-primitives entry repositions); `'block'` and `alignmentAxis` have no counterpart. Not carried
 * over (no Quartz 0.20 counterpart; a template that sets one fails to compile): `cooldown`,
 * `context`, and a component type as the menu.
 */
@Directive({
  selector: '[voltDropdownMenu]',
  hostDirectives: [
    {
      directive: MenuTriggerDirective,
      inputs: ['menu: voltDropdownMenu'],
    },
  ],
  host: {
    '[attr.data-open]': "quartz.isOpen() ? '' : null",
  },
})
export class VoltDropdownMenuTrigger {
  protected readonly quartz = inject(MenuTriggerDirective, { self: true });

  readonly placement = input<VoltDropdownMenuPlacement>('bottom-start');
  readonly offset = input<VoltOverlayOffset>(4);
  readonly flip = input<VoltOverlayFlip>(true);
  readonly shift = input<VoltOverlayShift>(true);
  readonly container = input<VoltOverlayContainer>(null);
  readonly scrollBehavior = input<'reposition' | 'close' | undefined>(undefined);
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly triggers = input<VoltMenuTriggerType[]>(['click', 'enter', 'arrowkey']);
  readonly showDelay = input<number, unknown>(0, { transform: numberAttribute });
  readonly hideDelay = input<number, unknown>(0, { transform: numberAttribute });

  /** The menu opened. */
  readonly opened = output<void>();
  /** The menu closed (Escape, a press outside, a selection, Tab, or the trigger). */
  readonly closed = output<void>();

  constructor() {
    const destroyRef = inject(DestroyRef);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.quartz.opened.subscribe(() => this.opened.emit());
    // Quartz's own `ngOnDestroy` closes an open menu and emits; it runs before this directive is
    // marked destroyed but after Angular has taken the trigger out of the document.
    this.quartz.closed.subscribe(() => {
      if (!destroyRef.destroyed && host.isConnected) this.closed.emit();
    });
    overrideQuartzInput(this.quartz, 'placement', this.placement);
    const document = inject(DOCUMENT);
    overrideQuartzInput(
      this.quartz,
      'offset',
      computed(() => mainAxisOffset(this.offset(), 4))
    );
    overrideQuartzInput(
      this.quartz,
      'flip',
      computed(() => flipEnabled(this.flip()))
    );
    overrideQuartzInput(
      this.quartz,
      'overlayOptions',
      computed(() =>
        toOverlayOptions(
          {
            container: this.container(),
            offset: this.offset(),
            flip: this.flip(),
            shift: this.shift(),
            scrollBehavior: this.scrollBehavior(),
          },
          document
        )
      )
    );
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
    // Overriding replaces Quartz's input signal, so its own normalization does not run.
    overrideQuartzInput(
      this.quartz,
      'triggers',
      computed(() => {
        const modes = this.triggers().filter(
          (mode): mode is 'click' | 'hover' | 'focus' =>
            mode === 'click' || mode === 'hover' || mode === 'focus'
        );
        return modes.length ? modes : DEFAULT_MENU_TRIGGERS;
      })
    );
    overrideQuartzInput(this.quartz, 'showDelay', this.showDelay);
    overrideQuartzInput(this.quartz, 'hideDelay', this.hideDelay);
  }

  /** Whether the menu is open. */
  readonly open = computed(() => this.quartz.isOpen());
}
