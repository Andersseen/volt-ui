import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { VoltBadge, VoltToggleGroup, VoltToggleGroupItem } from 'volt';
import { CodeEditor } from '@shared/components/code-editor';
import { CopyButton } from '@shared/components/copy-button';
import { copyCommandFor, packageInstalls } from '@shared/lib/install-commands';
import { injectAppI18n } from '@shared/i18n/i18n';
import { QUARTZ_ENTRY_POINT } from '@shared/lib/backend-support.generated';
import { BackendStore } from '@shared/services/backend-choice';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { COMPONENT_SOURCES } from '../lib/component-source';

/**
 * A component's source for the selected backend and distribution mode. CLI-copy mode shows every
 * file `volt add` writes (the whole dependency closure, transformed by the CLI's own function);
 * package mode shows the library files the package is built from.
 */
@Component({
  selector: 'app-component-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltBadge, VoltToggleGroup, VoltToggleGroupItem, CodeEditor, CopyButton],
  template: `
    <section class="space-y-3" [attr.aria-label]="t('ui.codePanel.componentSource')">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-semibold">{{ t('ui.codePanel.componentSource') }}</h2>
        <div class="flex flex-wrap items-center gap-2">
          @if (source.value()?.shared) {
            <volt-badge variant="outline">{{ sharedEngines }}</volt-badge>
          } @else {
            <volt-badge variant="outline">{{ backendName() }}</volt-badge>
          }
          <volt-badge variant="secondary">{{
            copy() ? t('ui.codePanel.modeCopy') : t('guide.intro.librarySource')
          }}</volt-badge>
        </div>
      </div>

      @for (install of installs(); track install.command) {
        <div
          class="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 p-3"
        >
          @if (install.angular) {
            <span class="font-mono text-xs text-muted-foreground"
              >{{ angular }} {{ install.angular }}</span
            >
          }
          <code
            class="min-w-0 flex-1 break-words font-mono text-sm"
            data-testid="install-command"
            >{{ install.command }}</code
          >
          <app-copy-button [code]="install.command" [label]="t('ui.copy.command')" />
        </div>
      }
      @if (!copy()) {
        <code class="block break-words font-mono text-sm text-muted-foreground"
          >import … from '{{ entryPoint() }}';</code
        >
      }

      @if (current(); as file) {
        <volt-toggle-group
          type="single"
          class="flex-wrap justify-start"
          [allowDeselection]="false"
          [value]="[file.path]"
          (valueChange)="onFile($event)"
          [attr.aria-label]="t('ui.codePanel.componentSource')"
        >
          @for (entry of files(); track entry.path) {
            <volt-toggle-group-item [value]="entry.path" size="sm">{{
              entry.path
            }}</volt-toggle-group-item>
          }
        </volt-toggle-group>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <code class="break-all font-mono text-xs text-muted-foreground">{{
            copy() ? file.path : file.libraryPath
          }}</code>
          <div class="flex items-center gap-2">
            <app-copy-button [code]="code()" [label]="t('ui.copy.file')" />
            <span class="font-mono text-xs text-muted-foreground">*.ts ({{ files().length }})</span>
            <app-copy-button
              data-testid="copy-all"
              [code]="allFiles()"
              [label]="t('ui.copy.allFiles')"
            />
          </div>
        </div>
        <div class="overflow-hidden rounded-lg border border-border bg-muted/30">
          @if (plain()) {
            <!-- The Markdown pages hold <main> to axe, which the code editor does not pass. -->
            <pre
              class="max-h-[28rem] overflow-auto p-4 font-mono text-xs text-foreground"
              tabindex="0"
              role="region"
              [attr.aria-label]="file.path"
            ><code>{{ code() }}</code></pre>
          } @else {
            <app-code-editor [code]="code()" [ariaLabel]="t('ui.codePanel.componentSource')" />
          }
        </div>
      }
    </section>
  `,
})
export class ComponentSourceViewer {
  readonly name = input.required<string>();
  /** Plain focusable code instead of the editor. */
  readonly plain = input<boolean, unknown>(false, { transform: booleanAttribute });

  protected readonly t = injectAppI18n().t;
  private readonly loaders = inject(COMPONENT_SOURCES);
  private readonly backend = inject(BackendStore).backend;
  private readonly mode = inject(DistributionModeStore).mode;

  protected readonly source = resource({
    params: () => this.name(),
    loader: async ({ params }) => (await this.loaders[params]()).default,
  });

  /** Product names, not copy: one implementation serves both. */
  protected readonly sharedEngines = ['ng-primitives', 'Quartz Headless'].join(' = ');
  protected readonly copy = computed(() => this.mode() === 'copy');
  protected readonly backendName = computed(() =>
    this.backend() === 'quartz' ? 'Quartz Headless' : 'ng-primitives'
  );
  protected readonly entryPoint = computed(() =>
    this.backend() === 'quartz' ? QUARTZ_ENTRY_POINT : '@voltui/components'
  );
  protected readonly angular = 'Angular';
  /** One command to copy, or one for each Angular major the package supports. */
  protected readonly installs = computed(() =>
    this.copy()
      ? [{ angular: '', command: copyCommandFor(this.backend(), [this.name()]) }]
      : packageInstalls(this.backend(), [], 'pnpm add')
  );

  private readonly implementation = computed(() =>
    this.source.hasValue() ? this.source.value().backends[this.backend()] : undefined
  );
  protected readonly files = computed(() => {
    const files = this.implementation()?.files ?? [];
    // Package mode is about this component: its dependencies come inside the package.
    return this.copy() ? files : files.filter(file => file.path.startsWith(`${this.name()}/`));
  });

  private readonly chosen = signal('');
  protected readonly current = computed(
    () =>
      this.files().find(file => file.path === this.chosen()) ??
      this.files().find(file => file.path === `${this.name()}/${this.name()}.ts`) ??
      this.files()[0]
  );
  protected readonly code = computed(
    () => this.current()?.[this.copy() ? 'copy' : 'original'] ?? ''
  );
  protected readonly allFiles = computed(() =>
    this.files()
      .map(file =>
        this.copy() ? `// ${file.path}\n${file.copy}` : `// ${file.libraryPath}\n${file.original}`
      )
      .join('\n')
  );

  protected onFile([next]: string[]): void {
    if (next) this.chosen.set(next);
  }
}
