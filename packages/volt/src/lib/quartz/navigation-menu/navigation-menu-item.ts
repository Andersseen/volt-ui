import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { NavigationMenuItemDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { VoltNavigationMenu } from './navigation-menu';
import { VoltNavigationMenuLink } from './navigation-menu-link';
import { VoltNavigationMenuTrigger } from './navigation-menu-trigger';

/**
 * Quartz 0.16 declares the item's value (`qzNavigationMenuItem`) as a required input, and Angular
 * requires a host directive's required input to be exposed — which would make Volt's optional
 * `value` mandatory. This subclass only relaxes that input (the item below always supplies a value);
 * it is provided under Quartz's token, so the trigger and the menu find it as the item. Exported
 * only because a host directive must be reachable from the entry point; not meant to be used directly.
 */
@Directive({
  providers: [
    {
      provide: NavigationMenuItemDirective,
      useExisting: forwardRef(() => VoltQuartzNavigationMenuItem),
    },
  ],
})
export class VoltQuartzNavigationMenuItem extends NavigationMenuItemDirective {
  override readonly qzNavigationMenuItem = input('');
}

/*
 * Quartz-entry top-level item. `value` is optional, as in the default backend: an item without one
 * gets a generated value. Its focus target for arrow-key navigation is its trigger, or else its
 * link (Quartz would otherwise try to focus the item element itself).
 */
@Component({
  selector: 'volt-navigation-menu-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [VoltQuartzNavigationMenuItem],
  host: {
    '[class]': 'classes()',
    '[attr.data-active]': 'menu.quartz.isActive(quartz) ? "" : null',
  },
  template: `<ng-content />`,
})
export class VoltNavigationMenuItem {
  /** @internal */
  readonly quartz = inject(NavigationMenuItemDirective, { self: true });
  protected readonly menu = inject(VoltNavigationMenu);

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('relative', this.class()));

  readonly value = input<string>();

  /** @internal The item's trigger, if it opens a submenu. */
  readonly trigger = contentChild(forwardRef(() => VoltNavigationMenuTrigger));
  private readonly link = contentChild(
    forwardRef(() => VoltNavigationMenuLink),
    {
      read: ElementRef,
    }
  );

  private readonly generatedValue = injectVoltId('volt-navigation-menu-item');
  /** @internal The value Quartz knows the item by. */
  readonly resolvedValue = computed(() => this.value() || this.generatedValue);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    overrideQuartzInput(this.quartz, 'qzNavigationMenuItem', this.resolvedValue);
    overrideQuartzInput(
      this.quartz,
      'qzNavigationMenuItemDisabled',
      computed(() => this.trigger()?.disabled() ?? false)
    );
    // Quartz focuses `element()` when arrow keys move to the item: its trigger, or else the item
    // element — which is not focusable. A link-only item is reached through its link instead.
    Object.defineProperty(this.quartz, 'element', {
      configurable: true,
      value: () =>
        (this.quartz.trigger()?.element() as HTMLElement | undefined) ??
        (this.link()?.nativeElement as HTMLElement | undefined) ??
        host,
    });
  }
}
