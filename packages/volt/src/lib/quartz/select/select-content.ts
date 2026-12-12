import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { SelectDirective, SelectListboxDirective } from '@quartz-headless/primitives';
import { forwardClassFromHost } from '../../host-forwarding';
import { cn } from '../../utils';

/*
 * The popup panel. Quartz positions the first element of the template it is given and sets its
 * width to the trigger's, so this host element is the panel (and the `listbox`), not an inner
 * `div` as in the ng-primitives version. `class` is merged over the defaults with `cn()`.
 */
@Component({
  selector: 'volt-select-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [SelectListboxDirective],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <div class="p-1 w-full flex flex-col">
      <ng-content />
    </div>
  `,
})
export class VoltSelectContent {
  /** Classes for the panel, merged over the defaults with `cn()`. */
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'block z-50 w-full overflow-hidden rounded-md border-(length:--border-width) border-border bg-popover text-popover-foreground shadow-md animate-in fade-in-80 zoom-in-95',
      this.class()
    )
  );

  constructor() {
    forwardClassFromHost();
    // Quartz forgets the list when the popup closes and expects the next one to be a new element.
    // This one is projected, so it is the same element every time and has to be handed back, or a
    // virtualized list never takes focus again. Remove once Quartz re-reads it on open.
    const select = inject<SelectDirective<unknown>>(SelectDirective);
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const reopened = select.opened.subscribe(() => select.setListboxElement(element));
    inject(DestroyRef).onDestroy(() => reopened.unsubscribe());
  }
}
