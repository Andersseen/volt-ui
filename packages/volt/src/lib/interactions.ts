import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import {
  afterNextRender,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  type Signal,
  untracked,
} from '@angular/core';

export interface VoltInteractionOptions {
  /** `data-hover` while a mouse or pen is over the element (never for touch). */
  readonly hover?: boolean;
  /** `data-press` while a pointer is down on it, or Enter / Space is held on it. */
  readonly press?: boolean;
  /** `data-focus-visible="keyboard"` while it has keyboard focus. */
  readonly focusVisible?: boolean;
  /** While true no hook is written and any present one is cleared. */
  readonly disabled?: Signal<boolean>;
  /** The element to observe; the host element when omitted. Resolved after the first render. */
  readonly element?: () => HTMLElement | null | undefined;
}

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && !NON_TEXT_INPUT_TYPES.has(target.type.toLowerCase());
}

/**
 * The hover / press / focus-visible styling hooks (`data-hover`, `data-press`,
 * `data-focus-visible`) that Volt's classes key on — `voltButton`'s `data-[hover]:bg-primary-hover`,
 * `data-[press]:scale-…`.
 *
 * Volt owns these hooks so components that need them do not depend on a particular headless
 * engine: the Quartz entry point uses this helper, and so do the engine-free parts shared by both
 * entry points (breadcrumb links). The rules are those the ng-primitives backend applies — touch
 * never hovers, a press ends on `pointerup` / `pointercancel` anywhere or when the pointer leaves
 * the element, Enter / Space press until released (not in a text field), and focus is "visible"
 * when it came from the keyboard — so the two backends paint the same states.
 *
 * Browser-only: nothing is attached on the server, so the hooks are absent from server HTML (as
 * they are before any interaction). Call from an injection context.
 */
export function injectVoltInteractions(options: VoltInteractionOptions): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const destroyRef = inject(DestroyRef);
  const injector = inject(Injector);
  const focusMonitor = options.focusVisible ? inject(FocusMonitor) : null;
  const disabled = options.disabled ?? signal(false);
  const cleanups: (() => void)[] = [];
  let destroyed = false;
  destroyRef.onDestroy(() => {
    destroyed = true;
    cleanups.splice(0).forEach(cleanup => cleanup());
  });

  afterNextRender(
    () => {
      if (destroyed) return;
      const element = options.element ? options.element() : host;
      if (!element) return;
      const doc = element.ownerDocument;
      const set = (name: string, value: string | null) =>
        value === null ? element.removeAttribute(name) : element.setAttribute(name, value);
      const on = <K extends keyof HTMLElementEventMap>(
        target: HTMLElement | Document,
        type: K,
        handler: (event: HTMLElementEventMap[K]) => void
      ) => {
        const listener = handler as EventListener;
        target.addEventListener(type, listener);
        const off = () => target.removeEventListener(type, listener);
        cleanups.push(off);
        return off;
      };

      const resets: (() => void)[] = [];

      if (options.hover) {
        let hovered = false;
        const end = () => {
          hovered = false;
          set('data-hover', null);
        };
        on(element, 'pointerenter', event => {
          if (disabled() || hovered || event.pointerType === 'touch') return;
          hovered = true;
          set('data-hover', '');
        });
        on(element, 'pointerleave', event => {
          if (event.pointerType !== 'touch' && hovered) end();
        });
        resets.push(end);
      }

      if (options.press) {
        let pressed = false;
        let releases: (() => void)[] = [];
        const end = () => {
          releases.splice(0).forEach(release => release());
          if (!pressed) return;
          pressed = false;
          set('data-press', null);
        };
        const start = () => {
          pressed = true;
          set('data-press', '');
        };
        on(element, 'pointerdown', () => {
          if (disabled()) return;
          end();
          start();
          releases = [
            on(doc, 'pointerup', end),
            on(doc, 'pointercancel', end),
            on(doc, 'pointermove', event => {
              if (event.target !== element && !element.contains(event.target as Node)) end();
            }),
          ];
        });
        on(element, 'keydown', event => {
          if (disabled() || pressed || event.repeat || isEditable(event.target)) return;
          if (event.key !== 'Enter' && event.key !== ' ') return;
          const key = event.key;
          start();
          releases = [
            on(doc, 'keyup', up => {
              if (up.key === key) end();
            }),
            on(element, 'blur', end),
          ];
        });
        resets.push(end);
      }

      if (focusMonitor) {
        const subscription = focusMonitor.monitor(element).subscribe((origin: FocusOrigin) =>
          untracked(() => {
            if (origin === null) set('data-focus-visible', null);
            else if (!disabled() && origin === 'keyboard') set('data-focus-visible', 'keyboard');
          })
        );
        cleanups.push(() => {
          subscription.unsubscribe();
          focusMonitor.stopMonitoring(element);
        });
        resets.push(() => set('data-focus-visible', null));
      }

      // Becoming disabled clears whatever hook is showing, as a disabled control has no state.
      const watcher = effect(
        () => {
          if (disabled()) untracked(() => resets.forEach(reset => reset()));
        },
        { injector }
      );
      cleanups.push(() => watcher.destroy());
    },
    { injector }
  );
}
