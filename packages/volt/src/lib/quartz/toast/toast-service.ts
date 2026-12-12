import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  computed,
  createComponent,
  DestroyRef,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  Injectable,
  PLATFORM_ID,
  type Provider,
  type TemplateRef,
  type Type,
} from '@angular/core';
import { ToastService, type ToastPosition, type ToastType } from '@quartz-headless/primitives';
import type {
  VoltToastConfig,
  VoltToastOptions,
  VoltToastRef,
  VoltToastTemplateOptions,
  VoltToastVariant,
} from '../../components/toast/toast-types';
import { VoltToastDescription } from '../../components/toast/toast-description';
import { VoltToastTitle } from '../../components/toast/toast-title';
import { VoltToast } from './toast';
import { VoltToastClose } from './toast-close';
import { DEFAULT_VOLT_TOAST_CONFIG, VOLT_TOAST_CONFIG, VOLT_TOAST_CONTEXT } from './toast-context';
import { QUARTZ_POSITION, VoltToastContainer, type VoltToastHost } from './toast-container';

export type {
  VoltToastConfig,
  VoltToastOptions,
  VoltToastPlacement,
  VoltToastRef,
  VoltToastTemplateOptions,
  VoltToastVariant,
} from '../../components/toast/toast-types';

/**
 * App-wide defaults for `VoltToastService`. Optional — the service works without it.
 *
 * ```ts
 * bootstrapApplication(App, { providers: [provideVoltToast({ placement: 'top-end' })] });
 * ```
 */
export function provideVoltToast(config: Partial<VoltToastConfig> = {}): Provider[] {
  return [{ provide: VOLT_TOAST_CONFIG, useValue: { ...DEFAULT_VOLT_TOAST_CONFIG, ...config } }];
}

interface VoltToastMessageData {
  readonly title: string;
  readonly description: string;
  readonly variant: VoltToastVariant;
  readonly dismissible: boolean;
  readonly class: string;
}

const NOOP_REF: VoltToastRef = { dismiss: () => Promise.resolve() };

/** What each Volt variant is to Quartz, which has no `default`. */
const QUARTZ_TYPE: Record<VoltToastVariant, ToastType> = {
  default: 'info',
  success: 'success',
  error: 'error',
  warning: 'warning',
  info: 'info',
};

/** The toast `VoltToastService` renders for `show()` and its shorthands. Internal. */
@Component({
  selector: 'volt-toast-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToast, VoltToastTitle, VoltToastDescription, VoltToastClose],
  host: { class: 'block' },
  template: `
    @let message = data();
    <volt-toast [variant]="message.variant" [class]="message.class">
      <div class="grid min-w-0 gap-1">
        @if (message.title) {
          <volt-toast-title>{{ message.title }}</volt-toast-title>
        }
        @if (message.description) {
          <volt-toast-description>{{ message.description }}</volt-toast-description>
        }
      </div>
      @if (message.dismissible) {
        <volt-toast-close />
      }
    </volt-toast>
  `,
})
export class VoltToastMessage {
  private readonly toast = inject(VOLT_TOAST_CONTEXT);
  private readonly service = inject(VoltToastService);
  protected readonly data = computed(() => this.service.messageFor(this.toast.id));
}

/**
 * Shows Volt toasts (Quartz entry; same contract as the ng-primitives one). Quartz's `ToastService`
 * keeps the queue, the durations, the timers and the `maxToasts` capacity of each placement
 * (`retain-newest`: an older notification waits hidden instead of being evicted); Volt renders
 * them. No setup is required; add `provideVoltToast()` only to change defaults.
 *
 * Call it from event handlers, not from `effect()` or on the server: toasts render into the
 * document body, so on the server every call is a no-op that returns an inert ref.
 */
@Injectable({ providedIn: 'root' })
export class VoltToastService implements VoltToastHost {
  private readonly quartz = inject(ToastService);
  private readonly environment = inject(EnvironmentInjector);
  private readonly appRef = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly config: VoltToastConfig =
    inject(VOLT_TOAST_CONFIG, { optional: true }) ?? DEFAULT_VOLT_TOAST_CONFIG;
  /** Every notification Quartz retains, the hidden ones included. */
  readonly toasts = computed(() => this.quartz.queue().map(entry => entry.toast));
  /** The same, with whether Quartz shows each one. */
  readonly queue = this.quartz.queue;
  /** The `maxToasts` last handed to Quartz, per placement. */
  private readonly capacities = new Map<ToastPosition, number>();

  private readonly messages = new Map<string, VoltToastMessageData>();
  private readonly contents = new Map<string, TemplateRef<void> | Type<unknown>>();
  private container: ReturnType<typeof createComponent<VoltToastContainer>> | null = null;

  constructor() {
    // The six live regions are in the page from the first render after the service exists, as
    // with ng-primitives, not from the first `show()`: a region announced into as it is created may
    // stay silent. (`show()` still creates them itself if it comes first.)
    if (this.isBrowser) {
      afterNextRender({ write: () => this.ensureContainer() });
    }
    // A notification's message and content stay until the container has finished its exit and
    // calls `release()`: Quartz drops it from `toasts` before that (dismissed, expired, or past
    // the per-placement limit).
    inject(DestroyRef).onDestroy(() => {
      this.container?.destroy();
      this.container?.location.nativeElement.remove();
      this.container = null;
      this.messages.clear();
      this.contents.clear();
    });
  }

  show(options: VoltToastOptions): VoltToastRef {
    if (!this.isBrowser) return NOOP_REF;

    const variant = options.variant ?? 'default';
    const dismissible = options.dismissible ?? true;
    this.ensureContainer();
    const position = this.prepare(options.placement);
    const id = this.quartz.show({
      type: QUARTZ_TYPE[variant],
      title: options.title,
      message: options.description,
      duration: options.duration ?? this.config.duration,
      position,
      closable: dismissible,
      // Pausing is Volt's (hover and focus on the rendered toast); Quartz's own toast is not used.
      pauseOnHover: false,
      showProgress: false,
    });
    this.messages.set(id, {
      title: options.title ?? '',
      description: options.description ?? '',
      variant,
      dismissible,
      class: options.class ?? '',
    });
    this.contents.set(id, VoltToastMessage);
    return this.refFor(id);
  }

  success(title: string, options: Omit<VoltToastOptions, 'title' | 'variant'> = {}): VoltToastRef {
    return this.show({ ...options, title, variant: 'success' });
  }

  error(title: string, options: Omit<VoltToastOptions, 'title' | 'variant'> = {}): VoltToastRef {
    return this.show({ ...options, title, variant: 'error' });
  }

  warning(title: string, options: Omit<VoltToastOptions, 'title' | 'variant'> = {}): VoltToastRef {
    return this.show({ ...options, title, variant: 'warning' });
  }

  info(title: string, options: Omit<VoltToastOptions, 'title' | 'variant'> = {}): VoltToastRef {
    return this.show({ ...options, title, variant: 'info' });
  }

  /**
   * Shows custom content. The template or component must render a `<volt-toast>`; put a
   * `<volt-toast-close>` inside it to let the user dismiss it.
   */
  showTemplate(
    content: TemplateRef<void> | Type<unknown>,
    options: VoltToastTemplateOptions = {}
  ): VoltToastRef {
    if (!this.isBrowser) return NOOP_REF;

    this.ensureContainer();
    const id = this.quartz.show({
      type: 'info',
      duration: options.duration ?? this.config.duration,
      position: this.prepare(options.placement),
      pauseOnHover: false,
      showProgress: false,
    });
    this.contents.set(id, content);
    return this.refFor(id);
  }

  /** Dismisses every visible toast. */
  async dismissAll(): Promise<void> {
    this.quartz.dismissAll();
  }

  // VoltToastHost — what the container asks
  content(id: string): TemplateRef<void> | Type<unknown> | undefined {
    return this.contents.get(id);
  }

  messageFor(id: string): VoltToastMessageData {
    return (
      this.messages.get(id) ?? {
        title: '',
        description: '',
        variant: 'default',
        dismissible: true,
        class: '',
      }
    );
  }

  pause(id: string): void {
    this.quartz.pause(id);
  }

  resume(id: string): void {
    this.quartz.resume(id);
  }

  dismiss(id: string): void {
    this.quartz.dismiss(id);
  }

  release(id: string): void {
    this.messages.delete(id);
    this.contents.delete(id);
  }

  held(): Iterable<string> {
    return new Set([...this.messages.keys(), ...this.contents.keys()]);
  }

  /**
   * The Quartz position of a placement, with its capacity set before anything is queued there. Only
   * placements Volt uses are touched: the same Quartz service serves an application's own toasts.
   */
  private prepare(placement = this.config.placement): ToastPosition {
    const position = QUARTZ_POSITION[placement];
    const max = Number.isFinite(this.config.maxToasts)
      ? Math.max(1, Math.floor(this.config.maxToasts))
      : Number.MAX_SAFE_INTEGER;
    if (this.capacities.get(position) !== max) {
      this.capacities.set(position, max);
      this.quartz.setCapacity(position, { policy: 'retain-newest', maxVisible: max });
    }
    return position;
  }

  private refFor(id: string): VoltToastRef {
    // Repeated dismissal is harmless: Quartz ignores an id it no longer tracks, and the container
    // starts one exit per notification.
    return { dismiss: () => Promise.resolve(this.dismiss(id)) };
  }

  /**
   * The layer and its six live regions are in the page, rendered and empty, before the first
   * notification is added to one of them: a region created together with its content may not be
   * announced.
   */
  private ensureContainer(): void {
    if (this.container) return;
    const host = this.document.createElement('volt-toast-container');
    this.document.body.appendChild(host);
    const ref = createComponent(VoltToastContainer, {
      environmentInjector: this.environment,
      hostElement: host,
    });
    ref.setInput('owner', this);
    this.appRef.attachView(ref.hostView);
    ref.changeDetectorRef.detectChanges();
    this.container = ref;
  }
}
