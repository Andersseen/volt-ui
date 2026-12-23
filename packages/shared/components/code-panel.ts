import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  VoltAccordion,
  VoltAccordionContent,
  VoltAccordionItem,
  VoltAccordionTrigger,
  VoltNativeButton,
  VoltTabs,
  VoltTabsContent,
  VoltTabsList,
  VoltTabsTrigger,
  VoltToggleGroup,
  VoltToggleGroupItem,
} from 'volt';
import { createDistribution } from '../lib/distribution';
import { DistributionModeStore } from '../services/distribution-mode';
import { BackendStore, copySourceFor, packageSourceFor } from '../services/backend-choice';
import { VOLT_NAMES } from '../lib/volt-names.generated';
import { LmnCheckIcon, LmnCopyIcon } from 'lumen-icons';
import { CodeEditor } from './code-editor';
import { CopyButton } from './copy-button';
import { injectAppI18n } from '../i18n/i18n';
import type { AngularInstall } from '../lib/install-commands';

@Component({
  selector: 'app-code-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltNativeButton,
    CommonModule,
    CodeEditor,
    CopyButton,
    LmnCheckIcon,
    LmnCopyIcon,
    VoltAccordion,
    VoltAccordionContent,
    VoltAccordionItem,
    VoltAccordionTrigger,
    VoltTabs,
    VoltTabsList,
    VoltTabsTrigger,
    VoltTabsContent,
    VoltToggleGroup,
    VoltToggleGroupItem,
  ],
  template: `
    <div class="space-y-3">
      <!-- Header with title and copy button -->
      <div class="flex items-center justify-between">
        <h2 class="font-semibold text-lg">{{ heading() }}</h2>
        @if (!tabbed() || activeTab() === 'code') {
          <app-copy-button [code]="shownCode()" [label]="shownCopyLabel()" />
        }
      </div>
      <!-- Package or CLI copy: the code shown and the code copied are the same text. -->
      @if (distribution() && showModeToggle()) {
        <volt-toggle-group
          type="single"
          [allowDeselection]="false"
          [value]="[mode()]"
          (valueChange)="onModeChange($event)"
          [attr.aria-label]="t('ui.codePanel.modeLabel')"
        >
          <volt-toggle-group-item value="package" size="sm">{{
            t('ui.codePanel.modePackage')
          }}</volt-toggle-group-item>
          <volt-toggle-group-item value="copy" size="sm">{{
            t('ui.codePanel.modeCopy')
          }}</volt-toggle-group-item>
        </volt-toggle-group>
      }

      @if (!foldNotes()) {
        <ng-container [ngTemplateOutlet]="installs" />
      }

      @if (tabbed()) {
        <volt-tabs [value]="activeTab()" (valueChange)="onTabChange($event)">
          <volt-tabs-list class="grid w-full grid-cols-2">
            <volt-tabs-trigger value="preview">{{ t('ui.codePanel.preview') }}</volt-tabs-trigger>
            <volt-tabs-trigger value="code">{{ t('ui.codePanel.code') }}</volt-tabs-trigger>
          </volt-tabs-list>

          <volt-tabs-content value="preview">
            <!-- Grid + min-height rather than a fixed height: short demos stay
                 vertically centered, tall ones grow the box instead of hiding
                 their overflow behind an inner scrollbar. -->
            <div
              class="grid min-h-[400px] w-full items-center overflow-x-auto rounded-lg border border-border bg-background/50 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] p-6"
            >
              <!-- [&>*]:mx-auto centers demos that constrain their own width
                   (max-w-md and friends) without shrinking full-width demos.
                   min-w-0 stops a wide demo from stretching the whole frame on
                   mobile — the demo's own scroll container handles it instead. -->
              <div class="w-full min-w-0 [&>*]:mx-auto" data-toc-ignore>
                <ng-content />
              </div>
            </div>
          </volt-tabs-content>

          <volt-tabs-content value="code">
            <div class="relative rounded-lg border border-border bg-muted/30 overflow-hidden">
              <div class="absolute top-0 right-0 p-2 z-10">
                <span class="text-xs text-muted-foreground px-2 py-1 bg-muted rounded"
                  >TypeScript</span
                >
              </div>
              <app-code-editor [code]="shownCode()" [ariaLabel]="heading()" />
            </div>
          </volt-tabs-content>
        </volt-tabs>
      } @else {
        <!-- Code Block with fixed height and scroll -->
        <div class="relative rounded-lg border border-border bg-muted/30 overflow-hidden">
          <div class="absolute top-0 right-0 p-2 z-10">
            <span class="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">TypeScript</span>
          </div>
          <app-code-editor [code]="shownCode()" [ariaLabel]="heading()" />
        </div>
      }

      @if (foldNotes()) {
        <volt-accordion collapsible>
          <volt-accordion-item value="notes">
            <volt-accordion-trigger class="text-sm">{{
              t('recipes.install.manual')
            }}</volt-accordion-trigger>
            <volt-accordion-content>
              <div class="space-y-3">
                <ng-container [ngTemplateOutlet]="installs" />
                <ng-container [ngTemplateOutlet]="note" />
                <ng-content select="[panelNote]" />
              </div>
            </volt-accordion-content>
          </volt-accordion-item>
        </volt-accordion>
      } @else {
        <ng-container [ngTemplateOutlet]="note" />
      }
    </div>

    <ng-template #note>
      @if (description()) {
        <p class="text-sm text-muted-foreground">{{ description() }}</p>
      }
    </ng-template>

    <ng-template #installs>
      <!-- Install commands for the selected mode, one row each, each copyable on its own. -->
      @for (row of shownInstalls(); track row.command; let i = $index) {
        <!-- Wraps: a translated label and a long command do not fit one row on a phone. -->
        <div
          class="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border"
        >
          <span class="text-sm text-muted-foreground">{{
            isCliCommand(row.command)
              ? t('ui.codePanel.installCli')
              : t('ui.codePanel.installPackage')
          }}</span>
          @if (row.angular) {
            <span class="font-mono text-xs text-muted-foreground"
              >{{ angular }} {{ row.angular }}</span
            >
          }
          <code class="min-w-0 break-words text-sm font-mono text-foreground">{{
            row.command
          }}</code>
          <button
            voltButton
            variant="ghost"
            size="sm"
            type="button"
            (click)="copyCliCommand(i)"
            class="ml-auto h-7 gap-1 px-2 text-muted-foreground"
          >
            @if (copiedIndex() === i) {
              <lmn-check [size]="14" class="text-success" />
              <span class="text-success">{{ t('ui.copy.copied') }}</span>
            } @else {
              <lmn-copy [size]="14" />
              <span>{{ t('ui.copy.action') }}</span>
            }
          </button>
        </div>
      }
    </ng-template>
  `,
})
export class CodePanel {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  /*
   * Display text, not a key: the caller already holds `t`, and the sentences these panels
   * carry are mostly one shared parameterised note rather than one string per page. An
   * empty title means "the usual one", so the forty pages that show component source do
   * not each repeat it.
   */
  readonly title = input<string>('');
  readonly code = input.required<string>();
  readonly cliCommand = input<string>('');
  /** Package mode: one command for each Angular major the package supports (`packageInstalls`). */
  readonly packageCommands = input<readonly AngularInstall[]>([]);
  readonly description = input<string>('');
  /**
   * The main copy button's text (`Copy source`). Empty means the usual one: "Copy example" for a
   * consumer example (`distribution`), "Copy code" otherwise.
   */
  readonly copyLabel = input<string>('');
  readonly tabbed = input<boolean>(false);
  /**
   * The code is a complete consumer example in package mode (`@voltui/components`): offer the
   * CLI-copy version too (`Ui*`, `ui-*`, `./ui/<component>` imports), produced by the same
   * transform scripts/check-examples.mjs compiles, with the `volt add` command for it.
   */
  readonly distribution = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Copy mode: where the source imports the copied components from, relative to the file. A
   * component example sits beside `ui/` (`./ui`); a Recipes composition in `src/app/<folder>/`
   * imports `../ui`, the folder `volt add` writes by default.
   */
  readonly uiDir = input<string>('./ui');
  /** npm packages the source needs besides Volt UI (`lumen-icons`), installed in either mode. */
  readonly installPackages = input<readonly string[]>([]);
  /** Off for a composition's supporting files: the main panel's toggle drives them. */
  readonly showModeToggle = input<boolean, unknown>(true, { transform: booleanAttribute });

  /**
   * Fold the install commands and the description under the code. For a page that already shows one
   * command to install everything: these are for whoever takes the source by hand.
   */
  readonly foldNotes = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly modeStore = inject(DistributionModeStore);
  protected readonly mode = this.modeStore.mode;
  protected readonly backend = inject(BackendStore).backend;
  private readonly transform = createDistribution(VOLT_NAMES);
  /** What the editor shows and what the copy button writes to the clipboard: one value. */
  protected readonly shownCode = computed(() =>
    this.distribution()
      ? this.mode() === 'package'
        ? packageSourceFor(this.code(), this.backend())
        : copySourceFor(
            this.transform.sourceFor(this.code(), this.mode(), this.uiDir()),
            this.backend()
          )
      : this.code()
  );
  /**
   * Package mode: the caller's command (`pnpm add @voltui/components …`). Copy mode: `volt add` for
   * every component the source imports (the CLI resolves their own dependencies and lists the npm
   * packages they need), then any other package the source imports.
   */
  protected readonly angular = 'Angular';
  protected readonly shownInstalls = computed<readonly AngularInstall[]>(() => {
    const packageMode = !this.distribution() || this.mode() === 'package';
    if (packageMode && this.packageCommands().length) return this.packageCommands();
    return this.shownCliCommands().map(command => ({ angular: '', command }));
  });
  private readonly shownCliCommands = computed(() => {
    if (!this.distribution() || this.mode() === 'package') {
      return this.cliCommand() ? [this.cliCommand()] : [];
    }
    const base = this.transform.cliAddCommand(this.code());
    const add = base && this.backend() === 'quartz' ? `${base} --base=quartz` : base;
    const extra = this.installPackages().length
      ? `pnpm add ${this.installPackages().join(' ')}`
      : null;
    const commands = [add, extra].filter((c): c is string => !!c);
    return commands.length ? commands : this.cliCommand() ? [this.cliCommand()] : [];
  });

  protected readonly shownCopyLabel = computed(
    () => this.copyLabel() || (this.distribution() ? this.t('ui.copy.example') : '')
  );

  protected readonly heading = computed(
    () => this.title() || this.t('ui.codePanel.componentSource')
  );

  /** Index of the install command whose copy button just succeeded, or -1. */
  readonly copiedIndex = signal(-1);
  readonly cliCopied = computed(() => this.copiedIndex() !== -1);
  activeTab = signal<'preview' | 'code'>('preview');

  /** A `volt` CLI command, as opposed to a package manager installing npm packages. */
  protected isCliCommand(command: string): boolean {
    return /^npx @voltui\/cli\b/.test(command);
  }

  async copyCliCommand(index = 0) {
    const command = this.shownInstalls()[index]?.command;
    if (!command) return;

    try {
      await navigator.clipboard.writeText(command);
      this.copiedIndex.set(index);
      setTimeout(() => this.copiedIndex.set(-1), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }

  onModeChange(value: string[]) {
    const [next] = value;
    if (next === 'package' || next === 'copy') this.modeStore.set(next);
  }

  onTabChange(value: string | undefined) {
    if (value === 'preview' || value === 'code') {
      this.activeTab.set(value);
    }
  }
}
