import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnDestroy,
} from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_INPUT_OTP_CONTEXT } from './input-otp-context';

/**
 * Quartz-entry `volt-input-otp-slot`: one character cell of `volt-input-otp`. Quartz's component
 * renders its own cells without a way to style them, so Volt paints these from the value and the
 * caret Quartz reports; the data hooks are the ng-primitives slot's (`data-slot-index`,
 * `data-active`, `data-filled`, `data-caret`, `data-placeholder`).
 */
@Component({
  selector: 'volt-input-otp-slot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'presentation',
    '[class]': 'classes()',
    '[attr.data-slot-index]': 'index()',
    '[attr.data-active]': 'active() ? "" : null',
    '[attr.data-filled]': 'filled() ? "" : null',
    '[attr.data-caret]': 'caret() ? "" : null',
    '[attr.data-placeholder]': 'showPlaceholder() ? "" : null',
    '(click)': 'onClick($event)',
  },
  template: `{{ display() }}`,
})
export class VoltInputOtpSlot implements OnDestroy {
  private readonly context = inject(VOLT_INPUT_OTP_CONTEXT);

  readonly class = input<string>('');

  protected readonly index = computed(() => this.context.indexOf(this));
  private readonly char = computed(() => {
    const index = this.index();
    return index >= 0 ? (Array.from(this.context.value())[index] ?? null) : null;
  });
  protected readonly filled = computed(() => this.char() !== null);
  protected readonly active = computed(
    () => this.context.focused() && this.index() === this.context.activeSlot()
  );
  protected readonly caret = computed(
    () => this.active() && Array.from(this.context.value()).length < this.context.length()
  );
  protected readonly showPlaceholder = computed(
    () => !this.filled() && !!this.context.placeholder()
  );
  protected readonly display = computed(
    () => this.char() ?? (this.showPlaceholder() ? this.context.placeholder() : '')
  );

  protected readonly classes = injectHostClasses(() =>
    cn(
      'relative flex h-control-md w-control-md items-center justify-center rounded-md border-(length:--volt-control-border-width) border-input bg-background text-sm font-medium text-foreground transition-all focus-within:ring-(length:--ring-width) focus-within:ring-ring focus-within:ring-offset-(length:--ring-offset-width) data-[active]:ring-(length:--ring-width) data-[active]:ring-ring data-[active]:ring-offset-(length:--ring-offset-width) data-[filled]:border-primary data-[filled]:bg-primary/5',
      this.class()
    )
  );

  constructor() {
    this.context.register(this);
  }

  ngOnDestroy(): void {
    this.context.unregister(this);
  }

  protected onClick(event: Event): void {
    if (this.context.isDisabled()) return;
    const length = this.context.length();
    const filled = Array.from(this.context.value()).length;
    this.context.focusAt(filled < length ? filled : length - 1);
    event.preventDefault();
    event.stopPropagation();
  }
}
