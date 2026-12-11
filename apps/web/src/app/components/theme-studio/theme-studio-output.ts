import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  VoltCard,
  VoltCardContent,
  VoltCardDescription,
  VoltCardHeader,
  VoltCardTitle,
  VoltNativeButton,
  VoltTabs,
  VoltTabsContent,
  VoltTabsList,
  VoltTabsTrigger,
  VoltToggleGroup,
  VoltToggleGroupItem,
} from 'volt';
import { CodeEditor, type CodeEditorLanguage } from '@shared/components/code-editor';
import { CopyButton } from '@shared/components/copy-button';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { createDistribution } from '@shared/lib/distribution';
import { VOLT_NAMES } from '@shared/lib/volt-names.generated';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { themeIntegrationSnippet } from '../../lib/theme-draft';
import { ThemeStudioStore } from '../../services/theme-studio-store';

type OutputKind = 'css' | 'json' | 'ts';

interface Output {
  readonly kind: OutputKind;
  readonly labelKey: PlainTranslationKey;
  readonly descriptionKey: PlainTranslationKey;
  readonly language: CodeEditorLanguage;
  readonly extension: string;
  readonly mime: string;
}

const OUTPUTS: readonly Output[] = [
  {
    kind: 'css',
    labelKey: 'themeStudio.output.css',
    descriptionKey: 'themeStudio.output.cssLede',
    language: 'css',
    extension: 'css',
    mime: 'text/css',
  },
  {
    kind: 'json',
    labelKey: 'themeStudio.output.json',
    descriptionKey: 'themeStudio.output.jsonLede',
    language: 'json',
    extension: 'theme.json',
    mime: 'application/json',
  },
  {
    kind: 'ts',
    labelKey: 'themeStudio.output.ts',
    descriptionKey: 'themeStudio.output.tsLede',
    language: 'typescript',
    extension: 'theme.ts',
    mime: 'text/typescript',
  },
];

/**
 * What the draft becomes: the stylesheet, the editable project, and the TypeScript that wires the
 * palette into an app. Shown, copied and downloaded from the same strings the store derives from
 * the one draft — there is no second serializer.
 *
 * The TypeScript follows the distribution the visitor chose anywhere on the site: the package names,
 * or what the CLI writes into a copied `ui/` folder, produced by the same transform the code panels
 * use. The stylesheet and the project file are the same for both, and for both headless backends.
 */
@Component({
  selector: 'app-theme-studio-output',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CodeEditor,
    CopyButton,
    VoltCard,
    VoltCardContent,
    VoltCardDescription,
    VoltCardHeader,
    VoltCardTitle,
    VoltNativeButton,
    VoltTabs,
    VoltTabsContent,
    VoltTabsList,
    VoltTabsTrigger,
    VoltToggleGroup,
    VoltToggleGroupItem,
  ],
  template: `
    <volt-card
      class="border-border/70 bg-surface/80 shadow-sm backdrop-blur transition-colors duration-200 hover:border-primary/25"
    >
      <volt-card-header>
        <!-- A real heading inside the styled title: the six panels are the page's outline (CT-05). -->
        <volt-card-title
          ><h2>{{ t('themeStudio.output.title') }}</h2></volt-card-title
        >
        <volt-card-description>{{ t('themeStudio.output.lede') }}</volt-card-description>
      </volt-card-header>
      <volt-card-content>
        <volt-tabs [value]="active()" (valueChange)="setActive($event)">
          <volt-tabs-list class="grid w-full grid-cols-3">
            @for (output of outputs; track output.kind) {
              <volt-tabs-trigger [value]="output.kind">{{ t(output.labelKey) }}</volt-tabs-trigger>
            }
          </volt-tabs-list>
          @for (output of outputs; track output.kind) {
            <volt-tabs-content [value]="output.kind">
              <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p class="text-xs text-muted-foreground">{{ t(output.descriptionKey) }}</p>
                <div class="flex flex-wrap items-center gap-2">
                  @if (output.kind === 'ts') {
                    <volt-toggle-group
                      type="single"
                      [allowDeselection]="false"
                      [value]="[mode()]"
                      (valueChange)="onMode($event)"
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
                  <app-copy-button [code]="contents()[output.kind]" />
                  <button
                    voltButton
                    size="sm"
                    variant="outline"
                    [attr.aria-label]="
                      t('themeStudio.output.downloadNamed', { file: fileName(output) })
                    "
                    (click)="download(output)"
                  >
                    {{ t('themeStudio.output.download') }}
                  </button>
                </div>
              </div>
              <div class="mt-3 overflow-hidden rounded-xl border border-border/70 bg-muted/30">
                <app-code-editor
                  [code]="contents()[output.kind]"
                  [language]="output.language"
                  [ariaLabel]="t(output.labelKey)"
                  height="420px"
                />
              </div>
            </volt-tabs-content>
          }
        </volt-tabs>
      </volt-card-content>
    </volt-card>
  `,
})
export class ThemeStudioOutput {
  private readonly translations = injectAppI18n();
  private readonly document = inject(DOCUMENT);

  protected readonly t = this.translations.t;
  protected readonly store = inject(ThemeStudioStore);
  protected readonly outputs = OUTPUTS;
  protected readonly active = signal<OutputKind>('css');

  private readonly distribution = inject(DistributionModeStore);
  private readonly transform = createDistribution(VOLT_NAMES);
  protected readonly mode = this.distribution.mode;

  /** Package names, or the names and import paths of a CLI copy, from the canonical transform. */
  private readonly integration = computed(() =>
    this.mode() === 'package'
      ? this.store.integrationSnippet()
      : this.transform.toCopyMode(
          themeIntegrationSnippet(
            this.store.theme(),
            'import it after your theme: the files `volt theme add` copied, or @voltui/components/themes.css'
          )
        )
  );

  constructor() {
    afterNextRender(() => this.distribution.restore());
  }

  protected onMode([next]: string[]): void {
    if (next === 'package' || next === 'copy') this.distribution.set(next);
  }

  protected readonly contents = computed<Record<OutputKind, string>>(() => ({
    css: this.store.generatedCss(),
    json: this.store.projectJson(),
    ts: this.integration(),
  }));

  protected setActive(value: unknown): void {
    if (value === 'css' || value === 'json' || value === 'ts') this.active.set(value);
  }

  protected fileName(output: Output): string {
    return `${this.store.normalizedName()}.${output.extension}`;
  }

  /** A click handler, so it only ever runs in a browser. */
  protected download(output: Output): void {
    const view = this.document.defaultView;
    if (!view?.URL?.createObjectURL) return;
    const url = view.URL.createObjectURL(
      new Blob([this.contents()[output.kind]], { type: `${output.mime};charset=utf-8` })
    );
    const link = this.document.createElement('a');
    link.href = url;
    link.download = this.fileName(output);
    link.click();
    view.setTimeout(() => view.URL.revokeObjectURL(url), 0);
  }
}
