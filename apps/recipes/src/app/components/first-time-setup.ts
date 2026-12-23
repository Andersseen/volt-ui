import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CopyButton } from '@shared/components/copy-button';
import { Prose } from '@shared/components/prose';
import { ScrollRegion } from '@shared/components/scroll-region';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { VoltAccordion, VoltAccordionContent, VoltAccordionItem, VoltAccordionTrigger } from 'volt';

interface SetupStep {
  readonly labelKey: PlainTranslationKey;
  readonly code: string;
}

const TAILWIND: readonly SetupStep[] = [
  {
    labelKey: 'recipes.setup.tailwind',
    code: 'npm install -D tailwindcss @tailwindcss/postcss',
  },
  {
    labelKey: 'recipes.setup.postcss',
    code: '{ "plugins": { "@tailwindcss/postcss": {} } }',
  },
];

/** The theme ships in the package, or is copied into the project like the components are. */
const THEME: Record<'package' | 'copy', readonly SetupStep[]> = {
  package: [
    {
      labelKey: 'recipes.setup.styles',
      code: "@import 'tailwindcss';\n@import '@voltui/components/themes.css';",
    },
  ],
  copy: [
    { labelKey: 'recipes.setup.themeCopy', code: 'npx @voltui/cli theme add volt-sharp' },
    {
      labelKey: 'recipes.setup.styles',
      code: "@import 'tailwindcss';\n@import './styles/volt/presets/volt-sharp.css';",
    },
  ],
};

/**
 * What a project needs before its first composition. Without it the code compiles and the page
 * comes out unstyled, with nothing to say why; so it sits above the command, folded for everyone
 * who has done it. The same steps, from an empty project, are in the "Copying a recipe" guide.
 */
@Component({
  selector: 'app-first-time-setup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CopyButton,
    Prose,
    ScrollRegion,
    VoltAccordion,
    VoltAccordionContent,
    VoltAccordionItem,
    VoltAccordionTrigger,
  ],
  host: { class: 'block' },
  template: `
    <volt-accordion collapsible>
      <volt-accordion-item value="setup">
        <volt-accordion-trigger class="text-sm">{{
          t('recipes.setup.title')
        }}</volt-accordion-trigger>
        <volt-accordion-content>
          <p class="text-sm text-muted-foreground">{{ t('recipes.setup.intro') }}</p>
          <ol class="mt-4 list-decimal space-y-4 pl-5 text-sm">
            @for (step of steps(); track step.code) {
              <li>
                <app-prose [key]="step.labelKey" />
                <div
                  class="mt-2 flex items-center gap-2 rounded-lg border border-border bg-muted/50 p-3"
                >
                  <pre
                    [appScrollRegion]="t('ui.codeWindow.unnamed')"
                    class="min-w-0 flex-1 overflow-x-auto font-mono text-sm text-foreground"
                    >{{ step.code }}</pre>
                  <app-copy-button [code]="step.code" />
                </div>
              </li>
            }
          </ol>
          <app-prose
            class="mt-4 block text-sm text-muted-foreground"
            [key]="'recipes.setup.guide'"
          />
        </volt-accordion-content>
      </volt-accordion-item>
    </volt-accordion>
  `,
})
export class FirstTimeSetup {
  protected readonly t = injectAppI18n().t;
  private readonly mode = inject(DistributionModeStore).mode;

  protected readonly steps = computed(() => [...TAILWIND, ...THEME[this.mode()]]);
}
