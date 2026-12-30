import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  signal,
  numberAttribute,
} from '@angular/core';
import { NavigationMenuDirective } from '@quartz-headless/primitives';
import type { OverlayPlacement } from '@quartz-headless/core';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import {
  navigationMenuVariants,
  type VoltNavigationMenuLayout,
  type VoltNavigationMenuVariant,
} from '../../components/navigation-menu/variants';

/** What a trigger contributes to its submenu's overlay, read when that submenu opens. */
export interface VoltNavigationMenuPanelOptions {
  readonly placement: () => OverlayPlacement;
  readonly offset: () => number;
  readonly flip: () => boolean;
}

/*
 * Quartz Headless backend for `volt-navigation-menu`: same parts, inputs and outputs as the
 * ng-primitives one. Quartz's `NavigationMenuDirective` implements the APG disclosure navigation
 * pattern: each submenu is a `region` labelled by its trigger (`aria-expanded` / `aria-controls`),
 * opened by click, ArrowDown or hover (after `showDelay`), closed by Escape (focus returns to the
 * trigger), an outside pointer or leaving it (after `hideDelay`); arrow keys move between the
 * top-level items. Real anchors stay anchors. The open item is `value` (`null` when none, as in
 * the default backend; Quartz's own empty value is `''`).
 */
@Component({
  selector: 'volt-navigation-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NavigationMenuDirective],
  host: {
    '[class]': 'classes()',
    role: 'navigation',
    '[attr.data-variant]': 'variant()',
    '[attr.data-layout]': 'layout()',
    '[attr.data-orientation]': 'orientation()',
  },
  template: `<ng-content />`,
})
export class VoltNavigationMenu {
  /** @internal */
  readonly quartz = inject(NavigationMenuDirective, { self: true });

  readonly class = input<string>('');

  /**
   * How the current destination (`active` link) is marked. Links and triggers inside read it, so
   * it is set once per menu. Independent of `layout`.
   */
  readonly variant = input<VoltNavigationMenuVariant>('subtle');

  /** `inline` sits in the application's header; `contained` draws its own self-sized surface. */
  readonly layout = input<VoltNavigationMenuLayout>('inline');

  protected readonly classes = injectHostClasses(() =>
    cn(navigationMenuVariants({ layout: this.layout(), variant: this.variant() }), this.class())
  );

  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly showDelay = input<number, unknown>(200, { transform: numberAttribute });
  readonly hideDelay = input<number, unknown>(150, { transform: numberAttribute });
  readonly value = model<string | null>(null);

  /** Triggers by item value: their placement, offset and flip apply to their own submenu. */
  private readonly panels = signal<ReadonlyMap<string, VoltNavigationMenuPanelOptions>>(new Map());
  private readonly openPanel = computed(() => this.panels().get(this.value() ?? ''));

  constructor() {
    const quartz = this.quartz;
    overrideQuartzInput(quartz, 'orientation', this.orientation);
    overrideQuartzInput(quartz, 'showDelay', this.showDelay);
    overrideQuartzInput(quartz, 'hideDelay', this.hideDelay);
    // Quartz reads and writes its `value` model; Volt's `value` (null for none) is that state.
    const value = Object.assign(() => this.value() ?? '', {
      set: (next: string) => this.value.set(next === '' ? null : next),
      update: (fn: (current: string) => string) => value.set(fn(value())),
    });
    overrideQuartzInput(quartz, 'value', value as never);
    overrideQuartzInput(
      quartz,
      'placement',
      computed(() => this.openPanel()?.placement() ?? 'bottom-start')
    );
    overrideQuartzInput(
      quartz,
      'offset',
      computed(() => this.openPanel()?.offset() ?? 4)
    );
    overrideQuartzInput(
      quartz,
      'flip',
      computed(() => this.openPanel()?.flip() ?? true)
    );
  }

  /** @internal Called by a trigger for its item's value. */
  registerPanel(value: string, options: VoltNavigationMenuPanelOptions): () => void {
    this.panels.update(map => new Map(map).set(value, options));
    return () =>
      this.panels.update(map => {
        if (map.get(value) !== options) return map;
        const next = new Map(map);
        next.delete(value);
        return next;
      });
  }
}
