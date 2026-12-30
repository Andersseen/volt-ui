import { isPlatformBrowser } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  Renderer2,
  signal,
} from '@angular/core';
import { NavigationMenuLinkDirective } from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { navigationMenuItemVariants } from '../../components/navigation-menu/variants';
import { VoltNavigationMenu } from './navigation-menu';
import { VoltNavigationMenuContent } from './navigation-menu-content';
import { VoltNavigationMenuItem } from './navigation-menu-item';

/** The `aria-current` tokens an active navigation link can carry. */
export type VoltNavigationMenuCurrent = 'page' | 'location' | 'step' | 'date' | 'time' | 'true';

/*
 * Quartz-entry link: a real anchor. Quartz's `NavigationMenuLinkDirective` closes the open submenu
 * when it is followed. Volt owns the "current destination" mark (`aria-current` of the `current`
 * kind and `data-active`), a disabled link (`aria-disabled`, `data-disabled`, navigation
 * cancelled) and, for a top-level link, its place in the arrow-key navigation between items.
 */
@Component({
  // Tag-scoped attribute selector (matches ng-primitives' own convention). ESLint's
  // component-selector rule treats `a[...]` as an element selector and checks it
  // against `style: 'kebab-case'`, which a camelCase attribute name never satisfies.
  // eslint-disable-next-line @angular-eslint/component-selector -- tag-scoped attribute selector, not a mistake
  selector: 'a[voltNavigationMenuLink]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NavigationMenuLinkDirective],
  host: {
    '[class]': 'classes()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '(click)': 'onClick($event)',
    '(focus)': 'onFocus()',
    '(keydown)': 'onKeydown($event)',
  },
  template: `<ng-content />`,
})
export class VoltNavigationMenuLink {
  readonly class = input<string>('');

  private readonly menu = inject(VoltNavigationMenu, { optional: true });
  /** The top-level item this link is, or `null` inside a submenu panel. */
  private readonly item = inject(VoltNavigationMenuContent, { optional: true })
    ? null
    : inject(VoltNavigationMenuItem, { optional: true });

  protected readonly classes = injectHostClasses(() =>
    cn(navigationMenuItemVariants({ variant: this.menu?.variant() ?? 'subtle' }), this.class())
  );

  /** Marks the link as the current destination: `aria-current` (of the `current` kind) and `data-active`. */
  readonly active = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * What kind of "current" an `active` link is, written to `aria-current`: `page` (default) for the
   * route on screen, `location` for an in-page section (`#about`), `step` for a step in a flow.
   */
  readonly current = input<VoltNavigationMenuCurrent>('page');
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  constructor() {
    // Quartz can only write `aria-current="page"`; Volt writes the `current` kind itself. Quartz's
    // binding is held at `null` (it clears the attribute once, on the first render), and this
    // writer is scheduled after that render — as in the ng-primitives backend — so it is the only
    // writer from then on.
    overrideQuartzInput(
      inject(NavigationMenuLinkDirective, { self: true }),
      'current',
      signal(false).asReadonly()
    );
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    const schedule = isPlatformBrowser(inject(PLATFORM_ID)) ? afterRenderEffect : effect;
    schedule(() => {
      if (this.active()) {
        renderer.setAttribute(element, 'aria-current', this.current());
        renderer.setAttribute(element, 'data-active', '');
      } else {
        renderer.removeAttribute(element, 'aria-current');
        renderer.removeAttribute(element, 'data-active');
      }
    });
  }

  protected onClick(event: MouseEvent): void {
    if (!this.disabled()) return;
    event.preventDefault();
  }

  protected onFocus(): void {
    if (this.item && this.menu) this.menu.quartz.focusTrigger(this.item.quartz);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // A top-level link moves through the items like a trigger does; ArrowDown has no panel to open.
    if (!this.item || !this.menu || event.key === 'ArrowDown') return;
    this.menu.quartz.handleTriggerKeydown(this.item.quartz, event);
  }
}
