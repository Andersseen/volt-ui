import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { NgpMenuItem } from 'ng-primitives/menu';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-dropdown-menu-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: NgpMenuItem, inputs: ['ngpMenuItemDisabled: disabled'] }],
  host: {
    role: 'menuitem',
    '[class]': 'classes()',
    '(keydown.enter)': 'activate()',
    '(keydown.space)': 'activate(); $event.preventDefault()',
  },
  template: `<ng-content />`,
})
export class VoltDropdownMenuItem {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-inset-xs py-item-y text-sm outline-hidden data-[hover]:bg-accent data-[hover]:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.class()
    )
  );

  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  protected activate(): void {
    if (this.disabled()) return;
    this.elementRef.nativeElement.click();
  }
}
