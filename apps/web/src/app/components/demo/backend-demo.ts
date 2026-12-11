import { NgComponentOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  input,
  signal,
  untracked,
  type Type,
} from '@angular/core';
import { injectAppI18n } from '@shared/i18n/i18n';
import { BackendStore } from '@shared/services/backend-choice';
import { VoltNativeButton } from 'volt';
import { DemoMemory } from './demo-memory';
import { QUARTZ_RETRY_DELAY_MS, QuartzHostLoader } from './quartz-host-loader';

/** What is on screen: an engine, or one source that uses none. */
export type RenderedEngine = 'ng-primitives' | 'quartz' | 'shared';

/**
 * Where the Quartz host of this demo is. `idle`: not requested (ng-primitives selected, or a
 * shared demo). `loading`: requested, the chunk has not arrived (the first attempt or the one
 * automatic retry). `ready`: mounted. `failed`: both attempts failed; the ng-primitives host stays
 * on screen, named as a fallback, until the visitor retries or reloads.
 */
export type QuartzLoadState = 'idle' | 'loading' | 'ready' | 'failed';

/** One automatic retry (after `QUARTZ_RETRY_DELAY_MS`) for a request that failed in passing. */
const AUTO_RETRIES = 1;

/**
 * Renders a live demo with the headless backend the visitor picked.
 *
 * The two implementations of a Volt selector can never share a template, so each demo has two
 * statically compiled hosts: the one a page imports (ng-primitives, also what the server renders)
 * and its generated Quartz twin (`demos/quartz/`, `pnpm generate:quartz-demos`), fetched the first
 * time Quartz is selected. A demo that only uses engine-free families has no twin and says so.
 *
 * `data-demo-engine` names the host that is actually mounted, never the selection;
 * `data-demo-requested` names the selection and `data-demo-load` the Quartz request. While Quartz
 * loads, and if it cannot be loaded, the label says that the preview is ng-primitives. Swapping
 * destroys the previous host, and with it every overlay, portal and subscription it owned.
 *
 * Every request carries a number: a result that arrives after the visitor changed backend, after the
 * demo changed, or after this component was destroyed is ignored, so a stale import never replaces
 * a newer choice.
 */
@Component({
  selector: 'app-backend-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet, VoltNativeButton],
  providers: [DemoMemory],
  host: {
    // The preview frame centres its direct children (`[&>*]:mx-auto` in the code panel). The demo's
    // content is now two levels down, inside its host element, so the same rule is repeated for it:
    // a demo that constrains its own width (`max-w-md`) stays centred, a full-width one is untouched.
    class: 'block [&>*>*]:mx-auto',
    '[attr.data-demo]': 'name()',
    '[attr.data-demo-engine]': 'engine()',
    '[attr.data-demo-requested]': 'requested()',
    '[attr.data-demo-load]': 'state()',
    // Set once the browser has rendered (and hydrated) the demo: from then on it answers input.
    '[attr.data-demo-ready]': 'ready() ? "" : null',
  },
  template: `
    <!-- w-0 + min-w-full: the label fills the demo but never widens it, so the engine's name
         cannot move what is being demonstrated. -->
    <div class="mb-2 w-0 min-w-full">
      <p
        class="font-mono text-xs whitespace-nowrap text-muted-foreground"
        data-testid="demo-engine"
      >
        {{ label() }}
      </p>
      @if (state() === 'failed') {
        <div
          role="alert"
          class="mt-1 flex flex-wrap items-center gap-2 text-xs text-foreground"
          data-testid="demo-engine-failed"
        >
          <span>{{ t('ui.demo.engineFailed') }}</span>
          <button voltButton type="button" size="sm" variant="outline" (click)="retry()">
            {{ t('ui.demo.retry') }}
          </button>
          <button voltButton type="button" size="sm" variant="ghost" (click)="reload()">
            {{ t('ui.demo.reload') }}
          </button>
        </div>
      }
    </div>
    <ng-container *ngComponentOutlet="component()" />
  `,
})
export class BackendDemo {
  protected readonly t = injectAppI18n().t;

  /** The demo's name: its file in `demos/` and its key in the generated Quartz registry. */
  readonly name = input.required<string>();
  /** The ng-primitives host (or the only one, for an engine-free demo). */
  readonly host = input.required<Type<unknown>>();

  private readonly backend = inject(BackendStore).backend;
  private readonly loader = inject(QuartzHostLoader);
  private readonly document = inject(DOCUMENT);
  private readonly retryDelay = inject(QUARTZ_RETRY_DELAY_MS);
  /** The Quartz host this component mounted, with the demo it belongs to. */
  private readonly quartz = signal<{ readonly name: string; readonly host: Type<unknown> } | null>(
    null
  );
  private readonly status = signal<QuartzLoadState>('idle');
  protected readonly ready = signal(false);

  /** Bumped by every new request and every change that makes one stale. */
  private request = 0;
  private attempts = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  private readonly shared = computed(() => !this.loader.has(this.name()));

  protected readonly requested = computed(() => (this.shared() ? 'shared' : this.backend()));

  protected readonly state = computed<QuartzLoadState>(() =>
    this.shared() || this.backend() !== 'quartz' ? 'idle' : this.status()
  );

  protected readonly component = computed(() => {
    const quartz = this.quartz();
    return this.backend() === 'quartz' && quartz?.name === this.name() ? quartz.host : this.host();
  });

  protected readonly engine = computed<RenderedEngine>(() => {
    if (this.shared()) return 'shared';
    return this.component() === this.host() ? 'ng-primitives' : 'quartz';
  });

  protected readonly label = computed(() => {
    if (this.engine() === 'shared') return this.t('ui.demo.engineShared');
    if (this.engine() === 'quartz') return this.t('ui.demo.engineQuartz');
    // ng-primitives is on screen: say whether it is the choice or a stand-in for Quartz.
    switch (this.state()) {
      case 'loading':
        return this.t('ui.demo.engineLoading');
      case 'failed':
        return this.t('ui.demo.engineFallback');
      default:
        return this.t('ui.demo.engineDefault');
    }
  });

  constructor() {
    afterNextRender(() => this.ready.set(true));
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.cancel();
    });
    effect(() => {
      const name = this.name();
      const wanted = this.backend() === 'quartz' && this.loader.has(name);
      untracked(() => {
        // Any change of demo or backend makes the request in flight stale.
        this.cancel();
        this.attempts = 0;
        if (!wanted) {
          this.status.set('idle');
          return;
        }
        const loaded = this.loader.loaded(name);
        if (loaded) {
          this.mount(name, loaded);
          return;
        }
        this.start(name);
      });
    });
  }

  /** Asks again, after a failure. The visitor's action: never repeated by itself. */
  protected retry(): void {
    if (this.state() !== 'failed') return;
    this.cancel();
    this.attempts = AUTO_RETRIES;
    this.start(this.name());
  }

  /**
   * A chunk that no longer exists (the site was deployed again) or a failed import the browser keeps
   * failed can only be recovered by loading the page again. Only on the visitor's request.
   */
  protected reload(): void {
    this.document.defaultView?.location.reload();
  }

  private start(name: string): void {
    const request = ++this.request;
    this.status.set('loading');
    this.loader.load(name).then(
      host => {
        if (request !== this.request || this.destroyed) return;
        this.mount(name, host);
      },
      () => {
        if (request !== this.request || this.destroyed) return;
        if (this.attempts < AUTO_RETRIES) {
          this.attempts++;
          this.retryTimer = setTimeout(() => {
            this.retryTimer = null;
            if (request === this.request && !this.destroyed) this.start(name);
          }, this.retryDelay);
          return;
        }
        this.status.set('failed');
      }
    );
  }

  private mount(name: string, host: Type<unknown>): void {
    this.quartz.set({ name, host });
    this.status.set('ready');
  }

  private cancel(): void {
    this.request++;
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }
}
