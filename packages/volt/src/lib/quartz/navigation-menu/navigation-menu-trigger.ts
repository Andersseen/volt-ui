import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  type TemplateRef,
  untracked,
  numberAttribute,
} from '@angular/core';
import { NavigationMenuTriggerDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { navigationMenuItemVariants } from '../../components/navigation-menu/variants';
import { VoltNavigationMenu } from './navigation-menu';
import { VoltNavigationMenuItem } from './navigation-menu-item';

export type NavigationMenuPlacement =
  | 'bottom-start'
  | 'bottom-end'
  | 'top-start'
  | 'top-end'
  | 'left-start'
  | 'left-end'
  | 'right-start'
  | 'right-end';

/*
 * Quartz-entry trigger: a real `<button>` that discloses its item's panel (`aria-expanded`,
 * `aria-controls` while open). The panel is the `content` template, handed to Quartz as the
 * item's content. A disabled trigger is natively disabled and announced with `aria-disabled`, as
 * in the default backend.
 */
@Component({
  selector: 'volt-navigation-menu-trigger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NavigationMenuTriggerDirective],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <button
      type="button"
      qzNavigationMenuTrigger
      [id]="buttonId"
      [class]="buttonClasses()"
      [attr.data-open]="open() ? '' : null"
      [attr.data-disabled]="disabled() ? '' : null"
    >
      <ng-content />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="h-4 w-4 transition-transform duration-200 group-data-[open]/trigger:rotate-180"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  `,
})
export class VoltNavigationMenuTrigger {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('inline-flex', this.class()));

  private readonly menu = inject(VoltNavigationMenu, { optional: true });
  private readonly item = inject(VoltNavigationMenuItem);

  /** Same shape, hover and focus as a sibling link; `data-open` is the open-submenu state. */
  protected readonly buttonClasses = computed(() =>
    cn('group/trigger', navigationMenuItemVariants({ variant: this.menu?.variant() ?? 'subtle' }))
  );

  readonly content = input.required<TemplateRef<unknown>>();
  readonly placement = input<NavigationMenuPlacement>('bottom-start');
  readonly offset = input<number, unknown>(4, { transform: numberAttribute });
  readonly flip = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  protected readonly open = computed(() => this.menu?.quartz.isActive(this.item.quartz) ?? false);

  /** Quartz only names a trigger when its panel first opens; Volt gives it an id from the start. */
  protected readonly buttonId = injectVoltId('volt-navigation-menu-trigger');

  constructor() {
    effect(() => {
      const template = this.content();
      untracked(() => this.item.quartz.setContent(template));
    });
    effect(onCleanup => {
      const value = this.item.resolvedValue();
      const unregister = untracked(() =>
        this.menu?.registerPanel(value, {
          placement: this.placement,
          offset: this.offset,
          flip: this.flip,
        })
      );
      onCleanup(() => unregister?.());
    });
    inject(DestroyRef).onDestroy(() => this.item.quartz.setContent(null));
  }
}
