import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import {
  NgpTabButton,
  injectTabButtonState,
  injectTabsetState,
  provideTabButtonState,
} from 'ng-primitives/tabs';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-tabs-trigger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideTabButtonState()],
  host: {
    '[class]': 'classes()',
    '[attr.data-state]': "tabButtonState().active() ? 'active' : 'inactive'",
    // WAI-ARIA tabs, manual activation: Enter / Space activate the focused tab. ng-primitives only
    // selects on click and (with activateOnFocus) on focus; the trigger is not a native button.
    '(keydown.enter)': 'activate($event)',
    '(keydown.space)': 'activate($event)',
    // Pointer cancellation (WCAG 2.5.2): pressing a tab focuses it, and ng-primitives selects a
    // focused tab when `activateOnFocus` is on, so the panel used to switch on pointer *down* and
    // sliding off before release could not undo it. Focus by pointer no longer selects; the click
    // (pointer up on the same tab) does. Keyboard focus still activates as before.
    '(pointerdown)': 'deferPointerActivation()',
  },
  hostDirectives: [
    {
      directive: NgpTabButton,
      inputs: ['ngpTabButtonValue: value'],
    },
  ],
  template: ` <ng-content /> `,
})
export class VoltTabsTrigger {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-inset-sm py-item-y text-sm font-medium ring-offset-background transition-all focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) disabled:pointer-events-none disabled:opacity-50 cursor-pointer data-[state=active]:border data-[state=active]:border-input data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm',
      this.class()
    )
  );

  readonly value = input.required<string>();
  protected readonly tabButtonState = injectTabButtonState();
  private readonly tabButton = inject(NgpTabButton);
  private readonly tabset = injectTabsetState();
  private readonly document = inject(DOCUMENT);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private restore: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.restore?.());
  }

  /**
   * Turns focus activation off for the press that is starting, and back on once it ends: after the
   * focus it causes (mouse), or at pointer up or cancel (touch focuses after pointer up, and a press
   * that never focuses ends there too). The tabset's own value is restored, so a consumer's
   * `activateOnFocus` is never changed.
   */
  protected deferPointerActivation(): void {
    const tabset = this.tabset();
    if (this.restore || !tabset.activateOnFocus()) return;
    tabset.setActivateOnFocus(false);
    const host = this.host;
    const view = this.document.defaultView;
    const end = () => {
      // Runs after ng-primitives' own focus listener, which was registered first.
      this.restore?.();
    };
    const options = { capture: true } as const;
    host.addEventListener('focus', end);
    view?.addEventListener('pointerup', end, options);
    view?.addEventListener('pointercancel', end, options);
    this.restore = () => {
      this.restore = null;
      host.removeEventListener('focus', end);
      view?.removeEventListener('pointerup', end, options);
      view?.removeEventListener('pointercancel', end, options);
      tabset.setActivateOnFocus(true);
    };
  }

  protected activate(event: Event): void {
    event.preventDefault(); // Space would scroll the page.
    if (this.tabButton.disabled() || this.tabButton.active()) return;
    this.tabButton.select();
  }
}
