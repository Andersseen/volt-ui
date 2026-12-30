import { ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core';
import { NgpDatePickerPreviousMonth } from 'ng-primitives/date-picker';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-date-picker-previous-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpDatePickerPreviousMonth],
  host: {
    '[class]': 'classes()',
    // A custom element, not a <button>: without these it is neither announced as a button nor
    // reachable and operable from the keyboard.
    role: 'button',
    '[attr.tabindex]': 'primitive.disabled() ? -1 : 0',
    '(keydown.enter)': 'activate($event)',
    '(keydown.space)': 'activate($event)',
  },
  template: `<ng-content />`,
})
export class VoltDatePickerPreviousMonth {
  readonly class = input<string>('');

  protected readonly primitive = inject(NgpDatePickerPreviousMonth);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  protected activate(event: Event): void {
    event.preventDefault();
    this.element.nativeElement.click();
  }

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex size-control-sm cursor-pointer select-none items-center justify-center rounded-sm border-(length:--volt-control-border-width) border-input bg-background text-sm transition-colors motion-reduce:transition-none hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring data-[disabled]:pointer-events-none data-[disabled]:cursor-default data-[disabled]:opacity-50',
      this.class()
    )
  );
}
