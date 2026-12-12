import { isPlatformBrowser, NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  createComponent,
  DestroyRef,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  Injectable,
  InjectionToken,
  Injector,
  PLATFORM_ID,
  signal,
  type Signal,
  type TemplateRef,
  type Type,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { DialogService, DrawerService, type DialogRef } from '@quartz-headless/primitives';
import { VoltIdSource } from '../../volt-ids';

export type VoltDialogRole = 'dialog' | 'alertdialog';

export interface VoltDialogOptions<T = unknown> {
  /** Available to template content as `data` in its context, and to component content as `inject(VoltDialogRef).data`. */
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
  /** Close on router navigation. */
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

/** What the parts of one open dialog (`voltDialogContent`, title, overlay) read. */
export interface VoltDialogInstance {
  readonly role: VoltDialogRole;
  readonly initialFocus: string | undefined;
  readonly closeOnClick: boolean;
  /** Ids Quartz names the dialog after (`aria-labelledby` / `aria-describedby`). */
  readonly titleId: string;
  readonly descriptionId: string;
  /** True from the moment the dialog starts closing: the content plays its exit animation. */
  readonly exiting: Signal<boolean>;
  readonly ref: VoltDialogRef<unknown>;
  /** A user dismissal (Escape, overlay click): ignored while the dialog is not dismissible. */
  dismiss(): void;
}

export const VOLT_DIALOG_INSTANCE = new InjectionToken<VoltDialogInstance>('VOLT_DIALOG_INSTANCE');

/** Handle to an open dialog. */
export class VoltDialogRef<R = unknown> {
  /** Resolves with the result passed to `close()` (or `undefined`) once the dialog is closed. */
  readonly closed: Promise<R | undefined>;
  /** Whether Escape and overlay clicks may dismiss the dialog (see `VoltDialogOptions.dismissible`). */
  dismissible = true;

  private resolve!: (result: R | undefined) => void;
  private closing: Promise<void> | null = null;

  /** @internal Created by `VoltDialogService`. */
  constructor(
    readonly id: string,
    /** The `data` passed to `open()`. */
    readonly data: unknown,
    private readonly finish: (result: R | undefined) => Promise<void>
  ) {
    this.closed = new Promise(resolve => (this.resolve = resolve));
  }

  close(result?: R): Promise<void> {
    this.closing ??= this.finish(result).then(() => this.resolve(result));
    return this.closing;
  }
}

/**
 * Renders the consumer's content inside the template Quartz's `DialogService` instantiates, with
 * Volt's context (`close`) and the dialog's injector. Created detached by the service; not public.
 */
@Component({
  selector: 'volt-dialog-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NgComponentOutlet],
  template: `
    <ng-template #frame let-quartzRef>
      @let entry = claim(quartzRef);
      @if (entry.template) {
        <ng-container
          [ngTemplateOutlet]="entry.template"
          [ngTemplateOutletContext]="entry.context"
          [ngTemplateOutletInjector]="entry.injector"
        />
      } @else if (entry.component) {
        <ng-container
          [ngComponentOutlet]="entry.component"
          [ngComponentOutletInjector]="entry.injector"
        />
      }
    </ng-template>
  `,
})
export class VoltDialogFrame {
  readonly frame = viewChild.required<TemplateRef<unknown>>('frame');
  private pending: FrameEntry | null = null;
  private readonly entries = new WeakMap<object, FrameEntry>();

  /** The next dialog's content, claimed by the view Quartz creates synchronously inside `open()`. */
  stage(entry: FrameEntry): void {
    this.pending = entry;
  }

  protected claim(quartzRef: object): FrameEntry {
    let entry = this.entries.get(quartzRef);
    if (!entry) {
      entry = this.pending ?? EMPTY_ENTRY;
      this.pending = null;
      this.entries.set(quartzRef, entry);
    }
    return entry;
  }
}

interface FrameEntry {
  readonly template: TemplateRef<unknown> | null;
  readonly component: Type<unknown> | null;
  readonly context: object;
  readonly injector: Injector;
}

const EMPTY_ENTRY: FrameEntry = {
  template: null,
  component: null,
  context: {},
  injector: Injector.NULL,
};

/**
 * Opens dialogs without a trigger element — from a keyboard shortcut, a table row action or
 * application state (Quartz entry; same contract as the ng-primitives one). Content is the markup a
 * `[voltDialog]` template uses:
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
 * Quartz's `DialogService` makes the dialog modal: the rest of the page is `inert`, focus is trapped
 * in the dialog and returns to the element that had it, and the page does not scroll. Its panel is
 * the element with `role="dialog"` (or `alertdialog`), `aria-modal` and the accessible name — in the
 * ng-primitives backend that is the `voltDialogContent` element itself.
 */
@Injectable({ providedIn: 'root' })
export class VoltDialogService {
  private readonly ids = inject(VoltIdSource);
  private readonly quartz = inject(DialogService);
  private readonly drawers = inject(DrawerService);
  private readonly appRef = inject(ApplicationRef);
  private readonly environment = inject(EnvironmentInjector);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router, { optional: true });
  private readonly open$ = signal<readonly VoltDialogRef<unknown>[]>([]);
  private readonly closeOnEscape = new WeakMap<VoltDialogRef<unknown>, boolean>();
  private frame: VoltDialogFrame | null = null;

  constructor() {
    // Escape is Volt's (not Quartz's) so `dismissible` can change while the dialog is open.
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const onKeydown = (event: KeyboardEvent) => this.onKeydown(event);
    this.document.addEventListener('keydown', onKeydown);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('keydown', onKeydown);
      this.closeAll();
    });
  }

  /**
   * @param surface `'drawer'` opens the same dialog through Quartz's `DrawerService` (the panel
   * carries `data-qz-drawer`); only `VoltDrawer` passes it. Internal: not part of the contract.
   */
  open<R = unknown, T = unknown>(
    content: TemplateRef<VoltDialogContext<R>> | Type<unknown>,
    options: VoltDialogOptions<T> = {},
    surface: 'dialog' | 'drawer' = 'dialog'
  ): VoltDialogRef<R> {
    const id = options.id ?? this.ids.next('volt-dialog');
    const exiting = signal(false);
    let quartzRef: DialogRef | null = null;
    let content$: HTMLElement | null = null;

    const ref: VoltDialogRef<R> = new VoltDialogRef<R>(id, options.data, async () => {
      exiting.set(true);
      await waitForExit(() => content$);
      this.open$.update(list => list.filter(r => r !== ref));
      quartzRef?.close();
    });
    ref.dismissible = options.dismissible !== false;

    const instance: VoltDialogInstance = {
      role: options.role ?? 'dialog',
      initialFocus: options.initialFocus,
      closeOnClick: options.closeOnClick !== false,
      titleId: `${id}-title`,
      descriptionId: `${id}-description`,
      exiting,
      ref: ref as VoltDialogRef<unknown>,
      dismiss: () => {
        if (ref.dismissible) void ref.close();
      },
    };
    this.closeOnEscape.set(ref as VoltDialogRef<unknown>, options.closeOnEscape !== false);

    const vcr = this.rootViewContainer() ?? options.viewContainerRef;
    if (!vcr) {
      throw new Error(
        'VoltDialogService: no root view to attach the dialog to. Pass `viewContainerRef` (Angular Elements, tests).'
      );
    }
    const isTemplate = !(typeof content === 'function');
    const injector = Injector.create({
      parent: options.injector ?? (isTemplate ? vcr.injector : this.environment),
      providers: [
        { provide: VOLT_DIALOG_INSTANCE, useValue: instance },
        { provide: VoltDialogRef, useValue: ref },
      ],
    });
    const frame = this.ensureFrame();
    frame.stage({
      template: isTemplate ? (content as TemplateRef<unknown>) : null,
      component: isTemplate ? null : (content as Type<unknown>),
      context: {
        close: (result?: R) => void ref.close(result),
        data: options.data,
      } satisfies VoltDialogContext<R> & { data?: T },
      injector,
    });

    const config = {
      backdrop: false,
      closeOnBackdropClick: false,
      closeOnEscape: false,
      // Quartz writes each reference only when an element with that id is in the dialog.
      ariaLabelledBy: instance.titleId,
      ariaDescribedBy: instance.descriptionId,
      panelAttributes: { role: instance.role, id },
      // The overlay and the content are `position: fixed`, so the panel (the element with the dialog
      // role) would have no box of its own: it fills Quartz's full-viewport wrapper instead, so it is
      // rendered and hit-testable where the dialog is. Clicks outside the content land on the overlay.
      width: '100%',
      height: '100%',
    };
    // The side is the content's (`voltDrawerContent side`), and the content positions itself with
    // `position: fixed`; `voltDrawerContent` writes the physical side on the panel once rendered.
    quartzRef =
      surface === 'drawer'
        ? this.drawers.open(frame.frame(), vcr, { ...config, side: 'inline-end', presence: false })
        : this.quartz.open(frame.frame(), vcr, config);
    // The panel's descendants exist now (Quartz renders synchronously); the content is the
    // `voltDialogContent` element, whose exit animation `close()` waits for.
    content$ =
      this.document.getElementById(id)?.querySelector<HTMLElement>('[data-volt-dialog-content]') ??
      null;
    quartzRef.closed$.subscribe(() => {
      // Closed by Quartz itself (its host view destroyed by a navigation): settle Volt's ref too.
      this.open$.update(list => list.filter(r => r !== ref));
      void ref.close();
    });
    this.open$.update(list => [...list, ref as VoltDialogRef<unknown>]);

    if (options.closeOnNavigation && this.router) {
      const subscription = this.router.events.subscribe(event => {
        if (event instanceof NavigationStart) void ref.close();
      });
      void ref.closed.then(() => subscription.unsubscribe());
    }
    return ref;
  }

  /** Closes every open dialog, innermost first. */
  closeAll(): void {
    for (const ref of [...this.open$()].reverse()) void ref.close();
  }

  private onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const top = this.open$().at(-1);
    if (!top || this.closeOnEscape.get(top) === false || !top.dismissible) return;
    event.preventDefault();
    void top.close();
  }

  private rootViewContainer(): ViewContainerRef | null {
    const root = this.appRef.components[0];
    return root ? root.injector.get(ViewContainerRef, null) : null;
  }

  private ensureFrame(): VoltDialogFrame {
    if (!this.frame) {
      const ref = createComponent(VoltDialogFrame, { environmentInjector: this.environment });
      ref.changeDetectorRef.detectChanges();
      this.frame = ref.instance;
    }
    return this.frame;
  }
}

/**
 * Puts focus on a trigger before it opens a modal. The dialog returns focus to what had it, and
 * Safari does not focus a button that is clicked: without this it would return to `<body>`.
 */
export function focusTrigger(host: HTMLElement): void {
  if (host.contains(host.ownerDocument.activeElement)) return;
  const selector = 'button, a[href], input, [tabindex]';
  const control = host.matches(selector) ? host : host.querySelector<HTMLElement>(selector);
  control?.focus({ preventScroll: true });
}

/** Resolves when the content's exit animation (if any) has finished. */
function waitForExit(content: () => HTMLElement | null): Promise<void> {
  return new Promise(resolve => {
    // Two frames: the `data-exit` attribute must be rendered before an animation can start.
    const view = content()?.ownerDocument.defaultView;
    if (!view?.requestAnimationFrame) return resolve();
    view.requestAnimationFrame(() =>
      view.requestAnimationFrame(() => {
        const element = content();
        const running = element?.getAnimations?.() ?? [];
        if (!running.length) return resolve();
        const timeout = view.setTimeout(resolve, 400);
        void Promise.allSettled(running.map(a => a.finished)).then(() => {
          view.clearTimeout(timeout);
          resolve();
        });
      })
    );
  });
}
