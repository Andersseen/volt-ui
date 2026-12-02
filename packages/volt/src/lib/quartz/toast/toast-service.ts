import { isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  computed,
  createComponent,
  DestroyRef,
  DOCUMENT,
  effect,
  EnvironmentInjector,
  inject,
  Injectable,
  PLATFORM_ID,
  type Provider,
  type TemplateRef,
  type Type,
} from '@angular/core';
import { ToastService, type ToastType } from '@quartz-headless/primitives';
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
 * keeps the queue, the durations, pause on hover and the per-placement limit; Volt renders the
 * notifications. No setup is required; add `provideVoltToast()` only to change defaults.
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
  readonly toasts = this.quartz.toasts;

  private readonly messages = new Map<string, VoltToastMessageData>();
  private readonly contents = new Map<string, TemplateRef<void> | Type<unknown>>();
  private container: ReturnType<typeof createComponent<VoltToastContainer>> | null = null;

  constructor() {
    // A notification Quartz drops (expired, or past the per-placement limit) takes its content along.
    effect(() => {
      const live = new Set(this.toasts().map(toast => toast.id));
      for (const id of [...this.messages.keys(), ...this.contents.keys()]) {
        if (!live.has(id)) {
          this.messages.delete(id);
          this.contents.delete(id);
        }
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.container?.destroy();
      this.container?.location.nativeElement.remove();
      this.container = null;
    });
  }

  show(options: VoltToastOptions): VoltToastRef {
    if (!this.isBrowser) return NOOP_REF;

    const variant = options.variant ?? 'default';
    const dismissible = options.dismissible ?? true;
    const id = this.quartz.show({
      type: QUARTZ_TYPE[variant],
      title: options.title,
      message: options.description,
      duration: options.duration ?? this.config.duration,
      position: QUARTZ_POSITION[options.placement ?? this.config.placement],
      closable: dismissible,
      // Pausing is Volt's (hover and focus on the rendered toast); Quartz's own toast is not used.
      pauseOnHover: false,
      showProgress: false,
      maxVisible: this.config.maxToasts,
    });
    this.messages.set(id, {
      title: options.title ?? '',
      description: options.description ?? '',
      variant,
      dismissible,
      class: options.class ?? '',
    });
    this.contents.set(id, VoltToastMessage);
    return this.attach(id);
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

    const id = this.quartz.show({
      type: 'info',
      duration: options.duration ?? this.config.duration,
      position: QUARTZ_POSITION[options.placement ?? this.config.placement],
      pauseOnHover: false,
      showProgress: false,
      maxVisible: this.config.maxToasts,
    });
    this.contents.set(id, content);
    return this.attach(id);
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

  private attach(id: string): VoltToastRef {
    this.ensureContainer();
    // Repeated dismissal is harmless: Quartz ignores an id it no longer tracks.
    return { dismiss: () => Promise.resolve(this.dismiss(id)) };
  }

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
    this.container = ref;
  }
}
