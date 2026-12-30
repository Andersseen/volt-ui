import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  afterRenderEffect,
  effect,
  ElementRef,
  inject,
  PLATFORM_ID,
  Renderer2,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { VoltNavigationMenu } from './navigation-menu';
import {
  NgpNavigationMenuList,
  provideNavigationMenuListState,
} from 'ng-primitives/navigation-menu';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-navigation-menu-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideNavigationMenuListState()],
  host: {
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: NgpNavigationMenuList,
      inputs: ['ngpNavigationMenuListWrap: wrap'],
    },
  ],
  template: `<ng-content />`,
})
export class VoltNavigationMenuList {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'group flex flex-1 list-none items-center justify-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
      this.class()
    )
  );

  readonly wrap = input<boolean, unknown>(false, { transform: booleanAttribute });

  constructor() {
    // The primitive writes `role="menubar"` here, but the top-level triggers and links are not menu
    // items, so the bar owned nothing a menubar may own (axe aria-required-children). Site
    // navigation is a list of disclosures inside the `navigation` landmark, as on the Quartz entry;
    // `aria-orientation` goes with the role. Scheduled after the primitive's own writes.
    const menu = inject(VoltNavigationMenu);
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    const schedule = isPlatformBrowser(inject(PLATFORM_ID)) ? afterRenderEffect : effect;
    schedule(() => {
      menu.orientation();
      renderer.removeAttribute(element, 'role');
      renderer.removeAttribute(element, 'aria-orientation');
    });
  }
}
