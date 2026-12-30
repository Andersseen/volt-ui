import {
  type AfterViewChecked,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { NavigationMenuListDirective } from '@quartz-headless/primitives';
import { injectAttributeWriter } from '../../quartz-attributes';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltNavigationMenu } from './navigation-menu';

/*
 * Quartz-entry list of top-level items. Arrow keys move between them (Quartz's roving focus,
 * mirrored in RTL); `wrap` is accepted for API parity and has no effect, as Quartz 0.16 always
 * stops at the first and last item. Quartz writes `aria-orientation` on the list, which no role it
 * has supports (the disclosure pattern has no menubar); Volt removes it. `data-orientation` stays.
 */
@Component({
  selector: 'volt-navigation-menu-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NavigationMenuListDirective],
  host: {
    '[class]': 'classes()',
    '[attr.data-orientation]': 'menu.orientation()',
  },
  template: `<ng-content />`,
})
export class VoltNavigationMenuList implements AfterViewChecked {
  protected readonly menu = inject(VoltNavigationMenu);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly writeAttributes = injectAttributeWriter();

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'group flex flex-1 list-none items-center justify-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
      this.class()
    )
  );

  readonly wrap = input<boolean, unknown>(false, { transform: booleanAttribute });

  ngAfterViewChecked(): void {
    this.writeAttributes(this.host, { 'aria-orientation': null });
  }
}
