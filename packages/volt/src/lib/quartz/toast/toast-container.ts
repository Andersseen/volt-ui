import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  type Signal,
  type TemplateRef,
  type Type,
} from '@angular/core';
import type { ToastPosition, ToastQueueEntry } from '@quartz-headless/primitives';
import type { VoltToastConfig, VoltToastPlacement } from '../../components/toast/toast-types';
import { VOLT_TOAST_CONTEXT } from './toast-context';

/** What the service tells the container about the notifications Quartz is tracking. */
export interface VoltToastHost {
  /** Quartz's queue: every retained notification and whether its placement shows it. */
  readonly queue: Signal<readonly ToastQueueEntry[]>;
  readonly config: VoltToastConfig;
  content(id: string): TemplateRef<void> | Type<unknown> | undefined;
  pause(id: string): void;
  resume(id: string): void;
  dismiss(id: string): void;
  /** The notification has left the page: its content and message can go. */
  release(id: string): void;
  /** Every notification whose content and message the host still holds. */
  held(): Iterable<string>;
}

const POSITIONS: readonly ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

/** Quartz names the horizontal edges physically; Volt's placements say start / end. */
export const QUARTZ_POSITION: Record<VoltToastPlacement, ToastPosition> = {
  'top-start': 'top-left',
  'top-center': 'top-center',
  'top-end': 'top-right',
  'bottom-start': 'bottom-left',
  'bottom-center': 'bottom-center',
  'bottom-end': 'bottom-right',
};

/** The ng-primitives defaults, so a swipe dismisses at the same distance and speed on both engines. */
const SWIPE_THRESHOLD = 45;
const SWIPE_VELOCITY = 0.11;
/** Extra time after the longest exit animation before a stuck one is given up (ng-primitives' rule). */
const EXIT_FALLBACK_BUFFER = 50;

/** A notification on screen: one Quartz is tracking, or one playing its exit after Quartz dropped it. */
interface Rendered {
  readonly id: string;
  readonly position: ToastPosition;
  readonly closable: boolean;
  readonly leaving: boolean;
  /** Quartz's last word on it: shown, or retained behind the placement's capacity. */
  readonly shown: boolean;
}

interface Swipe {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startTime: number;
  axis: 'x' | 'y' | null;
  x: number;
  y: number;
}

/**
 * The layer the notifications render in, appended to the body by the service on first use (never on
 * the server). Quartz's `ToastService` keeps the queue, durations and pausing; this renders them
 * with Volt's toast and owns what Volt owns, to the same contract as the ng-primitives backend:
 *
 * - **Stack.** Oldest first in every placement, `gap` px apart, as wide as the widest notification up
 *   to the toast's own `max-w-sm`. Start / end follow the page's direction (`themes/tokens.css`
 *   gives the ng-primitives layer the same rule); a centred stack may use the width between the
 *   two offsets, not half the viewport.
 * - **Queue.** Quartz owns it (`retain-newest`): past `maxToasts` the older notifications of a
 *   placement stay retained and rendered, `data-visible="false"` and hidden, with their timers
 *   running, and show again when newer ones leave. Volt adds one presentation rule, ng-primitives'
 *   own: a notification still playing its exit keeps its slot, so the promoted one waits for it.
 * - **Pause.** The pointer over a placement pauses every notification in it, hidden ones included
 *   (ng-primitives' `expanded`); focus inside a notification pauses that one.
 * - **Live regions.** One polite region per placement, all six in the page before the first
 *   notification, so the first one is announced too.
 * - **Swipe.** A notification the user may dismiss follows the pointer in its locked axis and is
 *   dismissed past 45 px or a fast flick; otherwise it snaps back. A cancelled pointer snaps back.
 * - **Exit.** A notification Quartz drops — dismissed, swiped or expired — stays
 *   in the page, marked `data-exit` on its rendered root, until that element's finite animations
 *   have finished (none: it leaves at once). Only then are its view, injector and content released.
 * - **Focus.** A notification that holds focus as it leaves hands it to its neighbour for a keyboard
 *   user, otherwise back to where focus was before it entered the notifications.
 * - **F6.** F6 moves focus to the region of the newest notification and, after such an entry, F6
 *   again or Escape takes it back to where it was (before an open dialog sees that Escape), so the
 *   notifications stay reachable from the keyboard while a dialog traps focus.
 */
@Component({
  selector: 'volt-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NgComponentOutlet],
  host: { class: 'qz-toast-portal' },
  template: `
    @for (group of groups(); track group.position) {
      <div
        role="status"
        aria-live="polite"
        aria-atomic="false"
        tabindex="-1"
        [attr.data-volt-toast-container]="group.position"
        [style]="group.style"
      >
        @for (toast of group.toasts; track toast.id) {
          <div
            class="pointer-events-auto touch-none select-none"
            style="pointer-events: auto"
            [attr.data-volt-toast]="toast.id"
            [attr.data-leaving]="toast.leaving ? '' : null"
            [attr.data-visible]="hidden().has(toast.id) ? 'false' : 'true'"
            [style.display]="hidden().has(toast.id) ? 'none' : null"
            [attr.data-swiping]="swiping() === toast.id ? 'true' : 'false'"
            [style.translate]="offset(toast.id)"
            [style.transition]="swiping() === toast.id ? 'none' : null"
            (mouseenter)="hover(toast.position, true)"
            (mouseleave)="hover(toast.position, false)"
            (focusin)="focusWithin(toast.id, true)"
            (focusout)="focusWithin(toast.id, false)"
            (pointerdown)="onPointerDown($event, toast)"
            (pointermove)="onPointerMove($event, toast)"
            (pointerup)="onPointerUp($event, toast)"
            (pointercancel)="onPointerCancel(toast)"
            (lostpointercapture)="onPointerCancel(toast)"
          >
            @let content = owner().content(toast.id);
            @if (isTemplate(content)) {
              <ng-container
                [ngTemplateOutlet]="$any(content)"
                [ngTemplateOutletInjector]="injectorFor(toast.id)"
              />
            } @else if (content) {
              <ng-container
                [ngComponentOutlet]="$any(content)"
                [ngComponentOutletInjector]="injectorFor(toast.id)"
              />
            }
          </div>
        }
      </div>
    }
  `,
  styles: `
    [data-volt-toast] {
      transition: translate 200ms ease-out;
    }
    /* Start / end are logical: in a right-to-left page a start stack sits at the right edge. */
    [data-volt-toast-container$='-left']:dir(rtl) {
      left: auto !important;
      right: var(--volt-toast-offset-right) !important;
      max-width: min(24rem, calc(100vw - var(--volt-toast-offset-right))) !important;
    }
    [data-volt-toast-container$='-right']:dir(rtl) {
      right: auto !important;
      left: var(--volt-toast-offset-left) !important;
      max-width: min(24rem, calc(100vw - var(--volt-toast-offset-left))) !important;
    }
    @media (prefers-reduced-motion: reduce) {
      [data-volt-toast] {
        transition: none;
      }
    }
  `,
})
export class VoltToastContainer {
  readonly owner = input.required<VoltToastHost>();
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injectors = new Map<string, Injector>();
  private readonly rendered = signal<readonly Rendered[]>([]);
  /** Exits under way, so a second removal of the same notification is not started. */
  private readonly exits = new Map<string, () => void>();
  private readonly swipes = new Map<string, Swipe>();
  /** Notifications dismissed by a swipe: a pointer close gives focus back to the page. */
  private readonly swipedOut = new Set<string>();
  private readonly offsets = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly swiping = signal<string | null>(null);
  /** Where focus was before it entered the notifications, to give it back when they leave. */
  private returnFocusTo: HTMLElement | null = null;
  /** Whether F6 moved focus to the notifications, so that F6 again or Escape takes it back. */
  private enteredWithF6 = false;
  private destroyed = false;
  /** Placements under the pointer, and the notification holding focus: what pauses timers. */
  private readonly hovered = new Set<ToastPosition>();
  private focused: string | null = null;
  /** Notifications this layer has paused in Quartz, so each pause is matched by one resume. */
  private readonly paused = new Set<string>();

  /** What is not on screen: Quartz's hidden notifications, and promotions waiting out an exit. */
  protected readonly hidden = computed(() => {
    const max = Math.max(1, Math.floor(this.owner().config.maxToasts));
    const rendered = this.rendered();
    const hidden = new Set(rendered.filter(toast => !toast.shown).map(toast => toast.id));
    for (const position of POSITIONS) {
      const shown = rendered.filter(toast => toast.position === position && toast.shown);
      const live = shown.filter(toast => !toast.leaving);
      for (const toast of live.slice(0, Math.max(0, shown.length - max))) hidden.add(toast.id);
    }
    return hidden;
  });

  protected readonly groups = computed(() => {
    const { config } = this.owner();
    const rendered = this.rendered();
    return POSITIONS.map(position => ({
      position,
      toasts: rendered.filter(toast => toast.position === position),
      style: containerStyle(position, config),
    }));
  });

  constructor() {
    effect(() => {
      const queue = this.owner().queue();
      untracked(() => this.sync(queue));
    });
    const stopKeys = this.listenForKeys();
    inject(DestroyRef).onDestroy(() => {
      stopKeys();
      this.destroyed = true;
      for (const cancel of this.exits.values()) cancel();
      this.exits.clear();
      this.injectors.clear();
      this.swipes.clear();
      this.hovered.clear();
      this.paused.clear();
    });
  }

  /**
   * How many notifications are on screen (live or leaving) and the per-notification resources this
   * layer holds. @internal For the resource-lifecycle regression test only.
   */
  resources(): {
    rendered: number;
    injectors: number;
    exits: number;
    swipes: number;
    paused: number;
  } {
    return {
      rendered: this.rendered().length,
      injectors: this.injectors.size,
      exits: this.exits.size,
      swipes: this.swipes.size,
      paused: this.paused.size,
    };
  }

  protected isTemplate(content: unknown): boolean {
    return typeof content === 'object' && content !== null;
  }

  protected offset(id: string): string | null {
    return this.offsets().get(id) ?? null;
  }

  protected hover(position: ToastPosition, inside: boolean): void {
    if (inside) this.hovered.add(position);
    else this.hovered.delete(position);
    this.applyPause();
  }

  protected focusWithin(id: string, inside: boolean): void {
    if (inside) this.focused = id;
    else if (this.focused === id) this.focused = null;
    this.applyPause();
  }

  /** Pauses what the pointer or focus holds and resumes the rest, once per change. */
  private applyPause(): void {
    if (this.destroyed) return;
    for (const toast of this.rendered()) {
      if (toast.leaving) continue;
      const hold = this.hovered.has(toast.position) || this.focused === toast.id;
      if (hold && !this.paused.has(toast.id)) {
        this.paused.add(toast.id);
        this.owner().pause(toast.id);
      } else if (!hold && this.paused.has(toast.id)) {
        this.paused.delete(toast.id);
        this.owner().resume(toast.id);
      }
    }
  }

  protected injectorFor(id: string): Injector {
    let injector = this.injectors.get(id);
    if (!injector) {
      injector = Injector.create({
        parent: this.injector,
        providers: [
          {
            provide: VOLT_TOAST_CONTEXT,
            useValue: { id, dismiss: () => this.owner().dismiss(id) },
          },
        ],
      });
      this.injectors.set(id, injector);
    }
    return injector;
  }

  // ---- keyboard: F6 into the notifications and back, as with ng-primitives ----

  private listenForKeys(): () => void {
    const view = this.host.ownerDocument.defaultView;
    if (!view) return () => undefined;
    const document = this.host.ownerDocument;
    const onF6 = (event: KeyboardEvent) => {
      if (event.key !== 'F6' || event.defaultPrevented) return;
      const focused = this.regionOf(document.activeElement);
      // Back out only from a region that still shows notifications, and only after an F6 entry.
      // After a Tab entry, F6 is left to the browser.
      if (focused && this.hasLive(focused)) {
        if (this.enteredWithF6) {
          event.preventDefault();
          this.returnFocus();
        }
        return;
      }
      const newest = [...this.rendered()].reverse().find(toast => !toast.leaving);
      const region = newest ? this.regionAt(newest.position) : null;
      if (!region) return;
      event.preventDefault();
      region.focus({ preventScroll: true });
      // From nothing focused there is no related target to record: keep the body, so F6 again
      // leaves the notifications.
      if (!focused) this.returnFocusTo ??= document.body;
      this.enteredWithF6 = this.returnFocusTo !== null;
    };
    // Capture on the window runs before an open dialog's Escape handling on the document.
    const onEscape = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.isComposing ||
        !this.enteredWithF6 ||
        !this.regionOf(document.activeElement)
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.returnFocus();
    };
    // Focus entering the notifications by any way (Tab, a click, F6) records where it came from;
    // focus anywhere else ends the round trip.
    const onFocusIn = (event: FocusEvent) => {
      if (!this.regionOf(event.target)) {
        this.returnFocusTo = null;
        this.enteredWithF6 = false;
        return;
      }
      const from = event.relatedTarget;
      if (from && !this.regionOf(from)) {
        this.returnFocusTo = from instanceof HTMLElement ? from : null;
        this.enteredWithF6 = false;
      }
    };
    // Focus leaving the notifications forgets where it came from; switching window does not.
    const onFocusOut = (event: FocusEvent) => {
      if (
        document.hasFocus() &&
        this.regionOf(event.target) &&
        !this.regionOf(event.relatedTarget)
      ) {
        this.returnFocusTo = null;
        this.enteredWithF6 = false;
      }
    };
    view.addEventListener('keydown', onF6);
    view.addEventListener('keydown', onEscape, { capture: true });
    view.addEventListener('focusin', onFocusIn);
    view.addEventListener('focusout', onFocusOut);
    return () => {
      view.removeEventListener('keydown', onF6);
      view.removeEventListener('keydown', onEscape, { capture: true });
      view.removeEventListener('focusin', onFocusIn);
      view.removeEventListener('focusout', onFocusOut);
    };
  }

  private regionOf(node: EventTarget | null): HTMLElement | null {
    if (!(node instanceof Node) || !this.host.contains(node)) return null;
    const element = node instanceof Element ? node : node.parentElement;
    return element?.closest<HTMLElement>('[data-volt-toast-container]') ?? null;
  }

  private regionAt(position: ToastPosition): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(`[data-volt-toast-container="${position}"]`);
  }

  private hasLive(region: HTMLElement): boolean {
    const position = region.getAttribute('data-volt-toast-container');
    return this.rendered().some(toast => toast.position === position && !toast.leaving);
  }

  private returnFocus(): void {
    const target = this.returnFocusTo;
    this.returnFocusTo = null;
    this.enteredWithF6 = false;
    const active = this.host.ownerDocument.activeElement;
    // Nothing had focus before: `body.focus()` would leave focus where it is, so blur instead.
    if (target === this.host.ownerDocument.body || !target?.isConnected) {
      if (active instanceof HTMLElement && this.host.contains(active)) active.blur();
    } else {
      target.focus({ preventScroll: true });
    }
  }

  // ---- queue: Quartz's live list, plus the notifications still leaving ----

  private sync(queue: readonly ToastQueueEntry[]): void {
    const live = new Map(queue.map(entry => [entry.toast.id, entry]));
    const current = this.rendered();
    const known = new Set(current.map(toast => toast.id));
    const next: Rendered[] = current.map(toast => {
      if (toast.leaving) return toast;
      const entry = live.get(toast.id);
      if (!entry) return { ...toast, leaving: true };
      const shown = entry.state === 'visible';
      return shown === toast.shown ? toast : { ...toast, shown };
    });
    for (const { toast, state } of queue) {
      if (!known.has(toast.id)) {
        next.push({
          id: toast.id,
          position: toast.position,
          closable: toast.closable,
          leaving: false,
          shown: state === 'visible',
        });
      }
    }
    this.rendered.set(next);
    for (const toast of next) {
      if (toast.leaving) this.paused.delete(toast.id);
      if (toast.leaving && !this.exits.has(toast.id)) this.leave(toast);
    }
    // A notification added under the pointer is paused like its neighbours.
    this.applyPause();
    // Shown and dropped between two renders (shown and dismissed in one task): never on screen, so
    // no exit will release it.
    const rendered = new Set(next.map(toast => toast.id));
    for (const id of [...this.owner().held()]) {
      if (!live.has(id) && !rendered.has(id)) this.owner().release(id);
    }
  }

  /** Plays the exit of a notification Quartz has dropped, then releases it. */
  private leave(toast: Rendered): void {
    const wrapper = this.wrapperOf(toast.id);
    const root =
      wrapper?.firstElementChild instanceof HTMLElement ? wrapper.firstElementChild : null;
    if (wrapper) this.moveFocusOutOf(toast, wrapper);
    let settled = false;
    let fallback: ReturnType<typeof setTimeout> | null = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (fallback !== null) clearTimeout(fallback);
      this.exits.delete(toast.id);
      if (!this.destroyed) this.remove(toast.id);
    };
    this.exits.set(toast.id, () => {
      settled = true;
      if (fallback !== null) clearTimeout(fallback);
    });
    if (!root) {
      finish();
      return;
    }
    root.removeAttribute('data-enter');
    root.setAttribute('data-exit', '');
    const animations =
      typeof root.getAnimations === 'function'
        ? root.getAnimations().filter(animation => !isInfinite(animation))
        : [];
    if (animations.length === 0) {
      finish();
      return;
    }
    // `finished` is the signal; the fallback only covers an animation that never settles.
    fallback = setTimeout(finish, exitFallback(animations));
    void Promise.allSettled(animations.map(animation => animation.finished)).then(finish);
  }

  private remove(id: string): void {
    this.rendered.update(list => list.filter(toast => toast.id !== id));
    this.injectors.delete(id);
    this.swipes.delete(id);
    this.swipedOut.delete(id);
    this.paused.delete(id);
    if (this.focused === id) this.focused = null;
    if (this.offsets().has(id)) {
      this.offsets.update(map => {
        const next = new Map(map);
        next.delete(id);
        return next;
      });
    }
    if (this.swiping() === id) this.swiping.set(null);
    this.owner().release(id);
  }

  private moveFocusOutOf(toast: Rendered, wrapper: HTMLElement): void {
    const document = this.host.ownerDocument;
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) return;
    // Focus on a region itself (after F6, or a click on a notification's text) stays while
    // notifications remain, so F6 can go on to them, and goes back to the page with the last one.
    if (active.hasAttribute('data-volt-toast-container') && this.host.contains(active)) {
      if (!this.rendered().some(other => !other.leaving)) this.returnFocus();
      return;
    }
    if (!wrapper.contains(active)) return;
    const byPointer = this.swipedOut.has(toast.id);
    const neighbour =
      !byPointer && active.matches(':focus-visible') ? this.neighbourOf(toast) : null;
    if (neighbour) focusToast(neighbour);
    else this.returnFocus();
  }

  /** The next older notification at the same placement, or the next newer one when it was the oldest. */
  private neighbourOf(toast: Rendered): HTMLElement | null {
    const siblings = this.rendered().filter(other => other.position === toast.position);
    const index = siblings.findIndex(other => other.id === toast.id);
    const candidates = [...siblings.slice(0, index).reverse(), ...siblings.slice(index + 1)];
    // A hidden notification (past `maxToasts`) cannot take focus.
    const hidden = this.hidden();
    const next = candidates.find(other => !other.leaving && !hidden.has(other.id));
    const element = next ? this.wrapperOf(next.id)?.querySelector('volt-toast') : null;
    return element instanceof HTMLElement ? element : null;
  }

  private wrapperOf(id: string): HTMLElement | null {
    // Quartz ids are `qz-toast-<n>`: nothing to escape in an attribute selector.
    return this.host.querySelector<HTMLElement>(`[data-volt-toast="${id}"]`);
  }

  // ---- swipe to dismiss: the ng-primitives gesture, rendered by Volt ----

  protected onPointerDown(event: PointerEvent, toast: Rendered): void {
    if (event.button === 2 || !toast.closable || toast.leaving) return;
    if (isInteractive(event.target, event.currentTarget as HTMLElement)) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.swipes.set(toast.id, {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: event.timeStamp,
      axis: null,
      x: 0,
      y: 0,
    });
  }

  protected onPointerMove(event: PointerEvent, toast: Rendered): void {
    const swipe = this.swipes.get(toast.id);
    if (!swipe || swipe.pointerId !== event.pointerId || toast.leaving) return;
    if ((this.host.ownerDocument.getSelection()?.toString().length ?? 0) > 0) return;
    const dx = event.clientX - swipe.startX;
    const dy = event.clientY - swipe.startY;
    if (!swipe.axis && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
      swipe.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    // Every direction is allowed (ng-primitives' default), so the toast follows the pointer along
    // the locked axis.
    swipe.x = swipe.axis === 'x' ? dx : 0;
    swipe.y = swipe.axis === 'y' ? dy : 0;
    if (swipe.x || swipe.y) {
      this.swiping.set(toast.id);
      this.setOffset(toast.id, `${swipe.x}px ${swipe.y}px`);
    }
  }

  protected onPointerUp(event: PointerEvent, toast: Rendered): void {
    const swipe = this.swipes.get(toast.id);
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    this.swipes.delete(toast.id);
    const amount = swipe.axis === 'x' ? swipe.x : swipe.y;
    const elapsed = Math.max(1, event.timeStamp - swipe.startTime);
    const dismissed =
      swipe.axis !== null &&
      (Math.abs(amount) >= SWIPE_THRESHOLD || Math.abs(amount) / elapsed > SWIPE_VELOCITY);
    this.swiping.set(null);
    if (dismissed && !toast.leaving) {
      // Leaves from where the pointer let go.
      this.swipedOut.add(toast.id);
      this.owner().dismiss(toast.id);
    } else {
      this.setOffset(toast.id, null);
    }
  }

  protected onPointerCancel(toast: Rendered): void {
    if (!this.swipes.has(toast.id)) return;
    this.swipes.delete(toast.id);
    if (this.swiping() === toast.id) this.swiping.set(null);
    this.setOffset(toast.id, null);
  }

  private setOffset(id: string, value: string | null): void {
    this.offsets.update(map => {
      const next = new Map(map);
      if (value === null) next.delete(id);
      else next.set(id, value);
      return next;
    });
  }
}

function containerStyle(position: ToastPosition, config: VoltToastConfig): Record<string, string> {
  const style: Record<string, string> = {
    position: 'fixed',
    'z-index': String(config.zIndex),
    display: 'flex',
    'flex-direction': 'column',
    gap: `${config.gap}px`,
    // As wide as the widest notification, up to 24rem (the toast's own `max-w-sm`), within the
    // space the offsets leave on the side it is anchored to: the box the ng-primitives layer gives
    // its stack, which is shrink-to-fit from that edge.
    width: 'fit-content',
    'max-width': `min(24rem, ${maxWidth(position, config)})`,
    'pointer-events': 'none',
    // Read by the right-to-left rule in the component styles, which moves start / end.
    '--volt-toast-offset-left': `${config.offsetLeft}px`,
    '--volt-toast-offset-right': `${config.offsetRight}px`,
  };
  const [vertical, horizontal] = position.split('-');
  style[vertical] = `${vertical === 'top' ? config.offsetTop : config.offsetBottom}px`;
  if (horizontal === 'center') {
    // Between the two offsets, centred by its margins: the stack may use the whole width the
    // offsets leave (a `left: 50%` box can only grow to half the viewport).
    style['left'] = `${config.offsetLeft}px`;
    style['right'] = `${config.offsetRight}px`;
    style['margin-inline'] = 'auto';
  } else {
    style[horizontal] = `${horizontal === 'left' ? config.offsetLeft : config.offsetRight}px`;
  }
  return style;
}

function maxWidth(position: ToastPosition, config: VoltToastConfig): string {
  if (position.endsWith('center')) {
    return `calc(100vw - ${config.offsetLeft + config.offsetRight}px)`;
  }
  // The right-to-left rule in the component styles swaps this with the other edge's offset.
  return `calc(100vw - ${position.endsWith('left') ? config.offsetLeft : config.offsetRight}px)`;
}

function isInfinite(animation: Animation): boolean {
  return animation.effect?.getComputedTiming().endTime === Infinity;
}

function exitFallback(animations: readonly Animation[]): number {
  let longest = 0;
  for (const animation of animations) {
    const end = animation.effect?.getComputedTiming().endTime;
    if (typeof end === 'number' && Number.isFinite(end)) longest = Math.max(longest, end);
  }
  return longest + EXIT_FALLBACK_BUFFER;
}

/** A press on a control inside the notification (its close button, an action) is not a swipe. */
function isInteractive(target: EventTarget | null, wrapper: HTMLElement): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest(
    'button, a[href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])'
  );
  return control !== null && wrapper.contains(control);
}

/** Focuses a notification, which is not focusable by itself, holding a tabindex only while focused. */
function focusToast(element: HTMLElement): void {
  if (!element.hasAttribute('tabindex')) {
    element.setAttribute('tabindex', '-1');
    const onBlur = () => {
      if (element.ownerDocument.activeElement === element) return;
      element.removeAttribute('tabindex');
      element.removeEventListener('blur', onBlur);
    };
    element.addEventListener('blur', onBlur);
  }
  element.focus({ preventScroll: true });
}
