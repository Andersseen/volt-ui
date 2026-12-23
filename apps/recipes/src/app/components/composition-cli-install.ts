import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { AvailabilityNote } from '@shared/components/availability-note';
import { CopyButton } from '@shared/components/copy-button';
import { Prose } from '@shared/components/prose';
import { injectAppI18n } from '@shared/i18n/i18n';
import { BACKEND_STATUS } from '@shared/lib/backend-support.generated';
import {
  COMPOSITIONS,
  type CompositionBackend,
  STARTERS,
} from '@shared/lib/compositions.generated';
import { RELEASE_CAPABILITIES } from '@shared/lib/release-capabilities';
import { BackendStore, isBackend } from '@shared/services/backend-choice';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { VoltToggleGroup, VoltToggleGroupItem } from 'volt';
import { ScrollRegion } from '@shared/components/scroll-region';

/**
 * "Install with the CLI": the one command that installs a composition (or a starter) with every
 * file it ships and, in CLI-copy mode, the components it imports — in the distribution mode and
 * headless backend the visitor picked. The manual source below it stays available.
 *
 * Which backends an entry supports is the generated metadata (compositions.generated.ts, from the
 * complete closure); an unsupported backend is never offered as installable — the panel says which
 * component blocks it instead. The commands need a CLI version npm may not serve yet, so the
 * availability notes sit next to them; they disappear once npm's latest has the capability.
 */
@Component({
  selector: 'app-composition-cli-install',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ScrollRegion,
    AvailabilityNote,
    CopyButton,
    Prose,
    VoltToggleGroup,
    VoltToggleGroupItem,
  ],
  template: `
    <section class="space-y-3" [attr.aria-labelledby]="headingId()">
      <h2 [id]="headingId()" class="text-lg font-semibold">{{ t('gallery.cli.title') }}</h2>
      <app-availability-note [capabilities]="capabilities()" />
      <app-prose
        class="block text-sm text-muted-foreground"
        [text]="t('gallery.cli.id', { id: id() })"
      />
      @if (supportsQuartz()) {
        <volt-toggle-group
          type="single"
          [allowDeselection]="false"
          [value]="[backend()]"
          (valueChange)="onBackendChange($event)"
          [attr.aria-label]="t('gallery.cli.backendLabel')"
        >
          <volt-toggle-group-item value="ng-primitives" size="sm">{{
            t('gallery.cli.backendDefault')
          }}</volt-toggle-group-item>
          <volt-toggle-group-item value="quartz" size="sm">{{
            t('gallery.cli.backendQuartz')
          }}</volt-toggle-group-item>
        </volt-toggle-group>
      } @else {
        <app-prose
          class="block text-sm text-muted-foreground"
          [text]="t('gallery.cli.quartzUnsupported', { components: quartzBlockers() })"
        />
      }
      <div class="flex items-center gap-2 rounded-lg border border-border bg-muted/50 p-3">
        <code
          [appScrollRegion]="t('ui.codeWindow.unnamed')"
          class="min-w-0 flex-1 overflow-x-auto font-mono text-sm text-foreground"
          >{{ command() }}</code
        >
        <app-copy-button [code]="command()" [label]="t('ui.copy.command')" />
      </div>
      <app-prose
        class="block text-sm text-muted-foreground"
        [text]="
          t('gallery.cli.selection', { mode: mode(), backend: backend(), version: cliVersion() })
        "
      />
      @if (backend() === 'quartz') {
        @if (mode() === 'package') {
          <code class="block break-words font-mono text-sm text-muted-foreground"
            >import … from '{{ quartzEntry }}';</code
          >
        }
        <!-- The preview above is compiled once, with ng-primitives: the choice changes the command. -->
        <p class="text-sm text-muted-foreground" data-testid="preview-engine-note">
          {{ t('gallery.cli.previewEngine') }}
        </p>
      }
      <app-prose
        class="block text-sm text-muted-foreground"
        [text]="t('gallery.cli.destination')"
      />
      <app-prose
        class="block text-sm text-muted-foreground"
        [text]="t('gallery.cli.track', { diff: diffCommand() })"
      />
    </section>
  `,
})
export class CompositionCliInstall {
  protected readonly t = injectAppI18n().t;
  protected readonly mode = inject(DistributionModeStore).mode;
  protected readonly quartzEntry = BACKEND_STATUS.quartz.entryPoint;

  /** Catalog id: `blocks/hero`, `recipes/settings-form`, `starters/admin`. */
  readonly id = input.required<string>();

  private readonly isStarter = computed(() => this.id().startsWith('starters/'));
  private readonly entry = computed(() =>
    [...COMPOSITIONS, ...STARTERS].find(entry => entry.id === this.id())
  );
  protected readonly supportsQuartz = computed(
    () => this.entry()?.backends.includes('quartz') ?? false
  );
  /** The component families that keep this entry ng-primitives-only, as shown to the visitor. */
  protected readonly quartzBlockers = computed(() =>
    [
      ...new Set(
        (this.entry()?.unsupported.quartz ?? []).map(b => b.component ?? b.composition ?? '')
      ),
    ]
      .filter(Boolean)
      .join(', ')
  );

  private readonly store = inject(BackendStore);
  /** The visitor's backend; never Quartz for an entry that does not support it. */
  protected readonly backend = computed<CompositionBackend>(() =>
    this.supportsQuartz() ? this.store.backend() : 'ng-primitives'
  );

  constructor() {
    const mode = inject(DistributionModeStore);
    afterNextRender(() => {
      this.store.restore();
      mode.restore();
    });
  }

  protected readonly capabilities = computed(() => [
    this.isStarter() ? 'cli.starter' : 'cli.composition',
    ...(this.backend() === 'quartz' ? ['cli.composition-backends', ...this.quartzCoverage()] : []),
  ]);
  /** The later Quartz families (Progress, Slider, …) this entry's closure reaches, if any. */
  private readonly quartzCoverage = computed(() => {
    const coverage = RELEASE_CAPABILITIES.find(c => c.id === 'cli.composition-quartz-coverage');
    const closure = this.entry()?.componentClosure ?? [];
    return coverage?.components?.some(name => closure.includes(name)) ? [coverage.id] : [];
  });
  /** The first @voltui/cli version that runs the command shown. */
  protected readonly cliVersion = computed(
    () =>
      this.capabilities()
        .map(id => RELEASE_CAPABILITIES.find(c => c.id === id)?.since ?? '1.0.0')
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0]
  );
  protected readonly headingId = computed(() => `cli-install-${this.id().replace('/', '-')}`);

  private readonly target = computed(() =>
    this.isStarter() ? `starter ${this.id().split('/')[1]}` : `composition ${this.id()}`
  );

  protected readonly command = computed(
    () =>
      `npx @voltui/cli ${this.target().replace(' ', ' add ')} --mode=${this.mode()}` +
      (this.backend() === 'quartz' ? ' --base=quartz' : '')
  );

  protected readonly diffCommand = computed(() => `volt ${this.target().replace(' ', ' diff ')}`);

  protected onBackendChange(value: string[]): void {
    const next = value[0];
    if (isBackend(next)) this.store.set(next);
  }
}
