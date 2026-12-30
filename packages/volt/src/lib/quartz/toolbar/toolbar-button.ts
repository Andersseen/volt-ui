import { booleanAttribute, Directive, input } from '@angular/core';
import { ToolbarItemDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/**
 * Quartz-entry `voltToolbarButton`: a native `<button>` that is one stop of the toolbar's roving
 * tabindex. `disabled` is written as the native attribute (a disabled button leaves the tab order
 * and is skipped by the arrows) and as the `data-disabled` hook, as in the default entry.
 */
@Directive({
  selector: '[voltToolbarButton]',
  hostDirectives: [
    { directive: ToolbarItemDirective, inputs: ['qzToolbarItemDisabled: disabled'] },
  ],
  host: {
    type: 'button',
    '[class]': 'classes()',
    '[attr.disabled]': 'disabled() ? "" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
})
export class VoltToolbarButton {
  readonly class = input<string>('');
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex h-control-sm items-center justify-center rounded-sm px-inset-sm text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring aria-pressed:bg-primary/15 aria-pressed:text-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      this.class()
    )
  );
}
