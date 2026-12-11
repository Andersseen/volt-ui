import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MoveHoverDirective, MoveLoopDirective, MoveTapDirective } from 'angular-movement';
import { LmnArrowRightIcon, LmnGridIcon } from 'lumen-icons';
import { VoltBadge, VoltNativeButton } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { BACKEND_ANGULAR } from '@shared/lib/backend-support.generated';
import { SITE_STATS } from '../../../lib/generated/site-stats';
import { HOVER_LIFT, TAP_PRESS } from '@shared/lib/motion';
import { InstallCommand } from './install-command';

const GITHUB_REPOSITORY = 'https://github.com/Andersseen/volt-ui';

/**
 * The hero's words: release badge, headline, lede, the two journeys and the install command.
 *
 * The two journeys are the first things a newcomer needs: a verified Quickstart that renders one
 * Button, and the catalog. Theme Studio stays one click away in the header and in the playground
 * section below, where the customisation it proves is on screen.
 */
@Component({
  selector: 'app-hero-copy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MoveHoverDirective,
    MoveLoopDirective,
    MoveTapDirective,
    VoltBadge,
    VoltNativeButton,
    LmnArrowRightIcon,
    LmnGridIcon,
    InstallCommand,
  ],
  host: { class: 'block min-w-0' },
  template: `
    <volt-badge
      variant="outline"
      class="reveal-up border-primary/30 bg-background/60 px-3 py-1.5 text-primary shadow-sm backdrop-blur"
    >
      <span
        moveLoop="pulse"
        [moveDuration]="1800"
        class="mr-2 inline-flex h-1.5 w-1.5 rounded-full bg-success"
      ></span>
      {{ t('landing.hero.release', { version, angular }) }}
    </volt-badge>

    <h1
      class="hero-title landing-display reveal-up reveal-delay-1 mt-6 text-balance text-5xl font-bold sm:text-6xl xl:text-7xl"
    >
      {{ t('landing.hero.headline') }}
    </h1>

    <p
      class="reveal-up reveal-delay-2 mt-6 max-w-xl text-balance text-lg leading-8 text-muted-foreground"
    >
      {{ t('landing.hero.lede') }}
    </p>

    <div class="reveal-up reveal-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
      <a
        voltButton
        [routerLink]="path('/docs/quickstart')"
        size="lg"
        class="group w-full min-w-44 shadow-lg shadow-primary/30 sm:w-auto"
        [moveWhileHover]="lift"
        [moveWhileTap]="press"
      >
        {{ t('landing.hero.quickstart') }}
        <lmn-arrow-right [size]="16" class="transition-transform group-hover:translate-x-1" />
      </a>
      <a
        voltButton
        [routerLink]="path('/docs/components')"
        size="lg"
        variant="outline"
        class="w-full min-w-44 bg-background/60 backdrop-blur sm:w-auto"
        [moveWhileHover]="lift"
        [moveWhileTap]="press"
      >
        <lmn-grid [size]="16" class="text-primary" />
        {{ t('landing.cta.browse') }}
      </a>
    </div>

    <app-install-command class="reveal-up reveal-delay-4 mt-7" />

    <!-- What an evaluator checks before trusting a library they have never used. -->
    <ul
      class="reveal-up reveal-delay-4 mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground"
      [attr.aria-label]="t('landing.hero.trustLabel')"
    >
      <li>
        <a class="trust-link" [href]="licenseUrl" target="_blank" rel="noreferrer">
          {{ t('landing.hero.trustLicense') }}
          <span class="sr-only">{{ t('nav.externalLink') }}</span>
        </a>
      </li>
      <li>
        <a class="trust-link" [routerLink]="path('/docs/versioning')">
          {{ t('landing.hero.trustStability', { angular }) }}
        </a>
      </li>
      <li>
        <a class="trust-link" [href]="changelogUrl" target="_blank" rel="noreferrer">
          {{ t('landing.hero.trustChangelog', { version }) }}
          <span class="sr-only">{{ t('nav.externalLink') }}</span>
        </a>
      </li>
    </ul>
  `,
  styles: `
    .trust-link {
      text-decoration: underline;
      text-decoration-color: color-mix(in oklch, currentColor 35%, transparent);
      text-underline-offset: 4px;
    }

    .trust-link:hover {
      color: var(--foreground);
      text-decoration-color: currentColor;
    }

    /* The headline catches the light: full ink at the top, fading toward the threads below. */
    .hero-title {
      background: linear-gradient(
        to bottom,
        var(--foreground) 35%,
        color-mix(in oklch, var(--foreground) 55%, var(--primary))
      );
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
  `,
})
export class HeroCopy {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  /** What npm serves as `latest`, never the source version: the badge cannot get ahead of a release. */
  protected readonly version = SITE_STATS.publishedVersion;
  /** The default backend's supported Angular releases, from the package's own peer range. */
  protected readonly angular = BACKEND_ANGULAR['ng-primitives'].strict.join(' · ');
  protected readonly licenseUrl = `${GITHUB_REPOSITORY}/blob/main/LICENSE`;
  /** The notes for the release the badge names, not a list the visitor has to search. */
  protected readonly changelogUrl = `${GITHUB_REPOSITORY}/releases/tag/components-v${SITE_STATS.publishedVersion}`;
  protected readonly lift = HOVER_LIFT;
  protected readonly press = TAP_PRESS;
}
