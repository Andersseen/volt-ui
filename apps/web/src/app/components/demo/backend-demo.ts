import { NgComponentOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  type Type,
} from '@angular/core';
import { injectAppI18n } from '@shared/i18n/i18n';
import { BackendStore } from '@shared/services/backend-choice';
import { DemoMemory } from './demo-memory';
import { QUARTZ_DEMOS } from '../../demos/quartz/index.generated';

/** What is on screen: an engine, or one source that uses none. */
export type RenderedEngine = 'ng-primitives' | 'quartz' | 'shared';

/**
 * Renders a live demo with the headless backend the visitor picked.
 *
 * The two implementations of a Volt selector can never share a template, so each demo has two
 * statically compiled hosts: the one a page imports (ng-primitives, also what the server renders)
 * and its generated Quartz twin (`demos/quartz/`, `pnpm generate:quartz-demos`), fetched the first
 * time Quartz is selected. A demo that only uses engine-free families has no twin and says so.
 *
 * `data-demo-engine` names the host that is actually mounted, never the selection: it stays
 * `ng-primitives` until the Quartz chunk has arrived and its host has replaced the other. Swapping
 * destroys the previous host, and with it every overlay, portal and subscription it owned.
 */
@Component({
  selector: 'app-backend-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
  providers: [DemoMemory],
  host: {
    // The preview frame centres its direct children (`[&>*]:mx-auto` in the code panel). The demo's
    // content is now two levels down, inside its host element, so the same rule is repeated for it:
    // a demo that constrains its own width (`max-w-md`) stays centred, a full-width one is untouched.
    class: 'block [&>*>*]:mx-auto',
    '[attr.data-demo]': 'name()',
    '[attr.data-demo-engine]': 'engine()',
    // Set once the browser has rendered (and hydrated) the demo: from then on it answers input.
    '[attr.data-demo-ready]': 'ready() ? "" : null',
  },
  template: `
    <!-- w-0 + min-w-full: the label fills the demo but never widens it, so the engine's name
         cannot move what is being demonstrated. -->
    <p
      class="mb-2 w-0 min-w-full font-mono text-xs whitespace-nowrap text-muted-foreground"
      data-testid="demo-engine"
    >
      {{ label() }}
    </p>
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
  private readonly quartzHost = signal<Type<unknown> | null>(null);
  protected readonly ready = signal(false);
  private readonly loader = computed(() => QUARTZ_DEMOS[this.name()]);

  protected readonly component = computed(() =>
    this.backend() === 'quartz' ? (this.quartzHost() ?? this.host()) : this.host()
  );

  protected readonly engine = computed<RenderedEngine>(() => {
    if (!this.loader()) return 'shared';
    return this.component() === this.host() ? 'ng-primitives' : 'quartz';
  });

  protected readonly label = computed(() => {
    switch (this.engine()) {
      case 'quartz':
        return this.t('ui.demo.engineQuartz');
      case 'shared':
        return this.t('ui.demo.engineShared');
      default:
        return this.t('ui.demo.engineDefault');
    }
  });

  constructor() {
    afterNextRender(() => this.ready.set(true));
    effect(() => {
      const load = this.loader();
      if (this.backend() !== 'quartz' || !load || untracked(this.quartzHost)) return;
      // A failed chunk leaves the ng-primitives host mounted, and labelled as such.
      void load().then(
        host => this.quartzHost.set(host),
        () => undefined
      );
    });
  }
}
