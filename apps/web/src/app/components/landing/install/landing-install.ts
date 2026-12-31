import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LmnArrowRightIcon } from 'lumen-icons';
import { VoltNativeButton } from 'volt';
import { Prose } from '@shared/components/prose';
import { LandingSectionHeader } from '@shared/components/section-header';
import { injectAppI18n } from '@shared/i18n/i18n';
import { BackendStore, packageSourceFor } from '@shared/services/backend-choice';
import { CodeWindow } from '../code-window';
import { HeroInstall } from '../hero/hero-install';

const STYLES = "@import 'tailwindcss';\n@import '@voltui/components/themes.css';";
const COMPONENT = [
  "import { VoltButton } from '@voltui/components';",
  '',
  '@Component({',
  '  imports: [VoltButton],',
  '  template: `<volt-button>…</volt-button>`,',
  '})',
  'export class Settings {}',
].join('\n');

/** From the command to the first component: the npm package first, the CLI copy second. */
@Component({
  selector: 'app-landing-install',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CodeWindow,
    HeroInstall,
    LandingSectionHeader,
    LmnArrowRightIcon,
    Prose,
    RouterLink,
    VoltNativeButton,
  ],
  template: `
    <section
      id="install"
      class="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 sm:py-28 lg:grid-cols-2 lg:items-center lg:gap-16"
    >
      <div>
        <app-landing-section-header
          [eyebrow]="t('landing.steps.install.label')"
          [title]="t('landing.install.title')"
          [lede]="t('landing.backends.packageBody')"
        />
        <app-hero-install copy class="mt-8" />
        <app-prose
          class="mt-4 block text-sm leading-6 text-muted-foreground"
          [text]="t('landing.backends.copyOwnBody')"
        />
        <a voltButton variant="outline" class="group mt-8" [routerLink]="path('/docs/quickstart')">
          {{ t('landing.workflow.install') }}
          <lmn-arrow-right [size]="16" class="transition-transform group-hover:translate-x-1" />
        </a>
      </div>
      <div class="min-w-0 space-y-5">
        <app-code-window file="src/styles.css">
          <pre class="font-mono"><code>{{ styles }}</code></pre>
        </app-code-window>
        <app-code-window file="src/app/settings.ts">
          <pre class="font-mono"><code>{{ component() }}</code></pre>
        </app-code-window>
      </div>
    </section>
  `,
})
export class LandingInstall {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;
  private readonly backend = inject(BackendStore).backend;

  protected readonly styles = STYLES;
  protected readonly component = computed(() => packageSourceFor(COMPONENT, this.backend()));
}
