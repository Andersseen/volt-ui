import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LmnCheckIcon } from 'lumen-icons';
import { ImplementationPicker } from '@shared/components/implementation-picker';
import { LandingSectionHeader } from '@shared/components/section-header';
import { injectAppI18n } from '@shared/i18n/i18n';
import { BACKEND_ANGULAR, BACKEND_COVERAGE } from '@shared/lib/backend-support.generated';
import { installsFor } from '@shared/lib/install-commands';
import { BackendStore } from '@shared/services/backend-choice';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { InstallCommand } from '../hero/install-command';
import { ChoiceCard } from './choice-card';

/** Proper nouns: the same word in every language. */
const NG_PRIMITIVES = 'ng-primitives';
const QUARTZ = 'Quartz Headless';
const ANGULAR = 'Angular';

/**
 * One design system, two headless backends: the two independent choices a consumer makes (the
 * backend and the distribution), the picker that makes them for the whole site, and the install
 * command they produce.
 *
 * Every number comes from the generated backend classification (`pnpm generate:backend-support`):
 * the family counts from what the library's code imports, the Angular versions from the peer
 * ranges of the package and of the pinned Quartz release.
 */
@Component({
  selector: 'app-landing-backends',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChoiceCard, ImplementationPicker, InstallCommand, LandingSectionHeader, LmnCheckIcon],
  template: `
    <section id="backends" class="border-b border-border/60 bg-muted/20">
      <div class="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <app-landing-section-header
          [eyebrow]="t('landing.backends.eyebrow')"
          [title]="t('landing.backends.title')"
          [lede]="t('landing.backends.lead')"
        />

        <div class="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div>
            <h3 class="font-mono text-sm text-primary">
              {{ t('landing.backends.backendHeading') }}
            </h3>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <app-choice-card
                [name]="ngPrimitives"
                [badge]="t('landing.backends.defaultBadge')"
                [body]="defaultBody()"
                [selected]="backend() === 'ng-primitives'"
              />
              <app-choice-card
                [name]="quartz"
                [badge]="t('landing.backends.experimentalBadge')"
                [body]="quartzBody()"
                [selected]="backend() === 'quartz'"
              />
            </div>
          </div>
          <div>
            <h3 class="font-mono text-sm text-primary">
              {{ t('landing.backends.distributionHeading') }}
            </h3>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <app-choice-card
                [name]="t('landing.backends.packageLabel')"
                [body]="t('landing.backends.packageBody')"
                [selected]="mode() === 'package'"
              />
              <app-choice-card
                [name]="t('landing.backends.copyLabel')"
                [body]="t('landing.backends.copyOwnBody')"
                [selected]="mode() === 'copy'"
              />
            </div>
          </div>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start">
          <div class="min-w-0 space-y-4">
            <app-implementation-picker />
            <p class="text-sm font-medium">{{ t('landing.backends.commandLabel') }}</p>
            @for (install of installs(); track install.command) {
              @if (install.angular) {
                <p class="font-mono text-xs text-muted-foreground">
                  {{ angular }} {{ install.angular }}
                </p>
              }
              <app-install-command [command]="install.command" data-testid="backends-command" />
            }
          </div>
          <ul class="min-w-0 space-y-3 text-sm leading-6 text-muted-foreground">
            @for (point of points; track point) {
              <li class="flex gap-3">
                <lmn-check [size]="16" class="mt-1 shrink-0 text-primary" />
                <span>{{ t(point) }}</span>
              </li>
            }
          </ul>
        </div>
      </div>
    </section>
  `,
})
export class LandingBackends {
  protected readonly t = injectAppI18n().t;

  protected readonly ngPrimitives = NG_PRIMITIVES;
  protected readonly quartz = QUARTZ;
  protected readonly angular = ANGULAR;
  protected readonly backend = inject(BackendStore).backend;
  protected readonly mode = inject(DistributionModeStore).mode;

  protected readonly points = [
    'landing.backends.sameTokens',
    'landing.backends.differences',
    'landing.backends.liveDemos',
  ] as const;

  protected readonly installs = computed(() => installsFor(this.backend(), this.mode()));

  protected readonly defaultBody = computed(() =>
    this.t('landing.backends.ngpBody', {
      total: BACKEND_COVERAGE.components,
      angular: BACKEND_ANGULAR['ng-primitives'].strict.join(', '),
    })
  );

  protected readonly quartzBody = computed(() => {
    const { components, quartzImplementations, shared } = BACKEND_COVERAGE;
    const { strict } = BACKEND_ANGULAR.quartz;
    const coverage = this.t('landing.backends.quartzCoverage', {
      covered: quartzImplementations + shared,
      total: components,
      own: quartzImplementations,
      shared,
    });
    const angular = this.t('landing.backends.quartzAngular', { strict: strict.join(', ') });
    return `${coverage} ${angular}`;
  });
}
