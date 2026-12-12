import {
  booleanAttribute,
  ChangeDetectorRef,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  model,
  output,
  PLATFORM_ID,
  TemplateRef,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  VoltDialogService,
  type VoltDialogContext,
  type VoltDialogRef,
  type VoltDialogRole,
} from './dialog-service';

/**
 * A dialog whose open state belongs to your component instead of a trigger element:
 *
 * ```html
 * <button voltButton (click)="editing.set(true)">Edit</button>
 *
 * <ng-template voltDialogRoot [(open)]="editing" (closed)="onClosed($event)" let-close="close">
 *   <div voltDialogOverlay></div>
 *   <div voltDialogContent>
 *     <h2 voltDialogTitle>Edit profile</h2>
 *     …
 *     <button voltButton (click)="close('saved')">Save</button>
 *   </div>
 * </ng-template>
 * ```
 *
 * Setting `open` to `true` opens the dialog and `false` closes it. When the user closes it (Escape,
 * overlay click, `close()`), `open` becomes `false` and `closed` emits the result. Works with
 * `voltDrawerContent` as well.
 *
 * Setting `open` back to `true` from a `(closed)` handler reopens the dialog. From an
 * `(openChange)` handler a boolean cannot say "closed, then open again" within one turn: call
 * `reopen()` on the exported reference (`#root="voltDialogRoot"`) there instead.
 *
 * Opening and closing are deferred to a microtask: views are never created during change
 * detection (where the `effect()` runs), and nothing happens on the server. A render hook is not
 * used on purpose — the dialog's focus trap moves focus in its own `afterNextRender`, which does
 * not run when registered from inside another render hook.
 */
@Directive({
  selector: 'ng-template[voltDialogRoot]',
  exportAs: 'voltDialogRoot',
})
export class VoltDialogRoot<R = unknown> {
  private readonly template = inject<TemplateRef<VoltDialogContext<R>>>(TemplateRef);
  private readonly dialog = inject(VoltDialogService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly open = model(false);
  readonly role = input<VoltDialogRole>('dialog');
  readonly closeOnEscape = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly closeOnClick = input<boolean, unknown>(true, { transform: booleanAttribute });
  /** CSS selector of the element to focus on open (see {@link VoltDialogOptions.initialFocus}). */
  readonly initialFocus = input<string | undefined>(undefined);
  /**
   * Live switch for user dismissal (Escape, overlay click). Bind it to your pending flag —
   * `[dismissible]="!saving()"` — and the dialog stays put until the outcome is known. Unlike
   * `closeOnEscape`/`closeOnClick` (read once when the dialog opens) it applies while open.
   * `close()` and `[(open)]` still close it.
   */
  readonly dismissible = input<boolean, unknown>(true, { transform: booleanAttribute });
  /** Emits the close result (or `undefined`) every time the dialog closes. */
  readonly closed = output<R | undefined>();

  private ref: VoltDialogRef<R> | null = null;
  private destroyed = false;

  constructor() {
    effect(() => {
      this.open();
      if (this.isBrowser) {
        untracked(() => queueMicrotask(() => this.sync()));
      }
    });

    effect(() => {
      const dismissible = this.dismissible();
      if (this.ref) this.ref.dismissible = dismissible;
    });

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      const ref = this.ref;
      this.ref = null;
      void ref?.close();
    });
  }

  /** Sets `open` to `true` and opens the dialog, even when the binding saw no change. */
  reopen(): void {
    this.open.set(true);
    if (this.isBrowser) queueMicrotask(() => this.sync());
  }

  private sync(): void {
    if (this.destroyed) return;
    const shouldOpen = this.open();

    if (shouldOpen && !this.ref) {
      const ref = this.dialog.open<R>(this.template, {
        role: this.role(),
        closeOnEscape: this.closeOnEscape(),
        closeOnClick: this.closeOnClick(),
        dismissible: this.dismissible(),
        initialFocus: this.initialFocus(),
        viewContainerRef: this.viewContainerRef,
      });
      this.ref = ref;

      // The state follows at once, so a `true` written during the exit animation opens again;
      // `closed` is emitted when the dialog is gone.
      void ref.closing.then(() => {
        if (this.destroyed || this.ref !== ref) return;
        this.ref = null;
        this.open.set(false);
        // Let the parent's `[open]` binding record this `false` before `closed` is emitted.
        // Without it a handler writing `true` back changes nothing Angular can see.
        this.changeDetector.detectChanges();
      });
      void ref.closed.then(result => {
        if (!this.destroyed) this.closed.emit(result);
      });
    } else if (!shouldOpen && this.ref) {
      const ref = this.ref;
      this.ref = null;
      void ref.close();
    }
  }
}
