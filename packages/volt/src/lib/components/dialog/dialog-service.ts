import {
  inject,
  Injectable,
  type Injector,
  type TemplateRef,
  type Type,
  type ViewContainerRef,
} from '@angular/core';
import { NgpDialogManager, type NgpDialogRef } from 'ng-primitives/dialog';

export type VoltDialogRole = 'dialog' | 'alertdialog';

export interface VoltDialogOptions<T = unknown> {
  /** Available to the content as `ref.data` (template) or `injectDialogRef().data` (component). */
  data?: T;
  /** `alertdialog` for confirmations that interrupt the user. Defaults to `dialog`. */
  role?: VoltDialogRole;
  /** Defaults to `true`. */
  closeOnEscape?: boolean;
  /** Close when the overlay (`voltDialogOverlay`) is clicked. Defaults to `true`. */
  closeOnClick?: boolean;
  /**
   * CSS selector, relative to the dialog content, of the element that receives focus on open —
   * `[data-cancel]` for a destructive confirmation. Without it focus goes to the first tabbable
   * element. Falls back to that default when nothing matches.
   */
  initialFocus?: string;
  /**
   * Start with user dismissal (Escape, overlay click) disabled. Toggle later through
   * `VoltDialogRef.dismissible`. Defaults to `true`.
   */
  dismissible?: boolean;
  /** Close on router navigation and browser back/forward. */
  closeOnNavigation?: boolean;
  /** Unique dialog id. Generated when omitted. */
  id?: string;
  /** Injector for component content. Defaults to the application injector. */
  injector?: Injector;
  /**
   * Where to attach the dialog when the app has no bootstrapped root component (Angular
   * Elements, tests). Ignored otherwise: dialogs attach to the root so they outlive their opener.
   */
  viewContainerRef?: ViewContainerRef;
}

/**
 * Template context of dialog content. Declare `let-close="close"` to get the close function.
 */
export interface VoltDialogContext<R = unknown> {
  close: (result?: R) => void;
}

/** Handle to an open dialog. */
export class VoltDialogRef<R = unknown> {
  /**
   * Resolves with the result passed to `close()` (or `undefined`) once the dialog is closed: out
   * of the page, with focus returned, so a handler may move focus somewhere else.
   */
  readonly closed: Promise<R | undefined>;

  /** @internal Resolves as soon as the dialog starts to close, for state that must not lag. */
  readonly closing: Promise<void>;

  constructor(private readonly ref: NgpDialogRef<unknown, R>) {
    // `afterClosed` follows the exit animation and the manager's focus restoration, which it
    // subscribed to when the dialog opened; `closed` precedes both.
    this.closed = new Promise(resolve => {
      ref.afterClosed.subscribe(result => resolve(result));
    });
    this.closing = new Promise(resolve => {
      ref.closed.subscribe(() => resolve());
    });
  }

  get id(): string {
    return this.ref.id;
  }

  /**
   * Whether Escape and overlay clicks may dismiss the dialog. Set it to `false` while an async
   * operation is pending and back to `true` once the outcome is known. Only user dismissal is
   * affected: `close()` always works, so the owner stays in control.
   */
  get dismissible(): boolean {
    return !this.ref.disableClose;
  }

  set dismissible(value: boolean) {
    this.ref.disableClose = !value;
  }

  close(result?: R): Promise<void> {
    return this.ref.close(result);
  }
}

/**
 * Opens dialogs without a trigger element — from a keyboard shortcut, a table row action or
 * application state. Content is the same markup a `[voltDialog]` template uses:
 *
 * ```html
 * <ng-template #confirm let-close="close">
 *   <div voltDialogOverlay></div>
 *   <div voltDialogContent role="alertdialog">
 *     <h2 voltDialogTitle>Delete project?</h2>
 *     <button voltButton (click)="close(true)">Delete</button>
 *   </div>
 * </ng-template>
 * ```
 *
 * ```ts
 * const confirmed = await this.dialog.open<boolean>(this.confirm(), { role: 'alertdialog' }).closed;
 * ```
 *
 * Focus moves into the dialog and returns to the element that had it when `open()` was called.
 * For state-driven dialogs, `<ng-template voltDialogRoot [(open)]="…">` wraps this service.
 */
@Injectable({ providedIn: 'root' })
export class VoltDialogService {
  private readonly manager = inject(NgpDialogManager);

  open<R = unknown, T = unknown>(
    content: TemplateRef<VoltDialogContext<R>> | Type<unknown>,
    options: VoltDialogOptions<T> = {}
  ): VoltDialogRef<R> {
    const { dismissible, ...rest } = options;
    const ref = this.manager.open(content as TemplateRef<never>, {
      ...rest,
      data: options.data as T,
    }) as NgpDialogRef<unknown, R>;

    const voltRef = new VoltDialogRef<R>(ref);
    if (dismissible === false) voltRef.dismissible = false;
    return voltRef;
  }

  /** Closes every open dialog, innermost first. */
  closeAll(): void {
    this.manager.closeAll();
  }
}
