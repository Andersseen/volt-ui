import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  inject,
  input,
  signal,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { injectRadioGroupState, NgpRadioItem, NgpRadioIndicator } from 'ng-primitives/radio';
import { forwardAttributesFromHost } from '../../host-forwarding';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';

@Component({
  selector: 'volt-radio-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgpRadioItem, NgpRadioIndicator],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <button
      ngpRadioItem
      type="button"
      [ngpRadioItemValue]="value()"
      [ngpRadioItemDisabled]="isDisabled()"
      [attr.id]="id() || null"
      [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || null"
      [attr.aria-labelledby]="hasInlineLabel() ? labelId : null"
      (pointerdown)="deferPointerSelection($event)"
      class="peer relative flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border-(length:--volt-control-border-width) border-input bg-background transition-colors hover:bg-accent hover:border-primary focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) focus-visible:ring-offset-background data-[disabled]:cursor-not-allowed data-[disabled]:hover:bg-background data-[disabled]:hover:border-input data-[disabled]:opacity-50 data-[checked]:border-primary"
    >
      <span ngpRadioIndicator class="items-center justify-center hidden data-[checked]:flex">
        <span class="h-2.5 w-2.5 rounded-full bg-primary"></span>
      </span>
    </button>
    <span
      #inlineLabel
      [id]="labelId"
      class="text-sm font-medium leading-none text-foreground peer-data-[disabled]:cursor-not-allowed peer-data-[disabled]:opacity-70 cursor-pointer"
    >
      <ng-content />
    </span>
  `,
})
export class VoltRadioItem {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('flex items-center gap-2', this.class()));

  private readonly radioGroupState = injectRadioGroupState<string>();
  protected readonly labelId = injectVoltId('volt-radio-label');

  private readonly inlineLabel = viewChild<ElementRef<HTMLElement>>('inlineLabel');
  /**
   * The projected text names the radio. With none (an external `<label for>` or `aria-label`
   * does the naming), pointing `aria-labelledby` at the empty span would override both and
   * leave the radio unnamed.
   */
  protected readonly hasInlineLabel = signal(true);

  private readonly document = inject(DOCUMENT);
  private restore: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.restore?.());
    forwardAttributesFromHost('id', 'aria-label');
    afterNextRender(() => {
      this.hasInlineLabel.set(!!this.inlineLabel()?.nativeElement.textContent?.trim());
    });
  }

  /**
   * Pointer cancellation (WCAG 2.5.2). ng-primitives selects a radio when it gains focus — right for
   * arrow keys, wrong for a press, which focuses on pointer *down*: sliding off before release could
   * not undo the choice. For the length of a press the group's `select` ignores focus; the click
   * (release on the radio) selects as before. ng-primitives offers no option for this, so the swap is
   * local, restored after the focus it guards or when the press ends, and covered by
   * `e2e/contracts/two-engine-pointer-cancel.spec.ts`.
   */
  protected deferPointerSelection(event: PointerEvent): void {
    const button = event.currentTarget as HTMLElement;
    const group = this.radioGroupState() as { select: (value: string) => void };
    if (this.restore || this.document.activeElement === button) return;
    const select = group.select;
    group.select = () => undefined;
    const view = this.document.defaultView;
    const options = { capture: true } as const;
    const end = () => this.restore?.();
    // Registered after ng-primitives' own focus listener, so it runs once that one has ignored focus.
    button.addEventListener('focus', end);
    view?.addEventListener('pointerup', end, options);
    view?.addEventListener('pointercancel', end, options);
    this.restore = () => {
      this.restore = null;
      group.select = select;
      button.removeEventListener('focus', end);
      view?.removeEventListener('pointerup', end, options);
      view?.removeEventListener('pointercancel', end, options);
    };
  }

  readonly value = input.required<string>();
  /** Goes on the radio button, so an external `<label for>` resolves to it, not to the host. */
  readonly id = input<string>();
  readonly ariaLabel = input('');
  // eslint-disable-next-line @angular-eslint/no-input-rename -- mirrors VoltCheckbox: `ariaLabel` owns the camelCase name
  readonly ariaLabelAttribute = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  protected readonly isDisabled = computed(
    () => this.disabled() || this.radioGroupState().disabled()
  );
}
