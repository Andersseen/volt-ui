import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { SITE_STATS } from '../../lib/generated/site-stats';
import { MOTION } from '@shared/lib/motion';
import { Reveal } from '@shared/components/reveal';

/**
 * Four facts under the hero, each one something an evaluator can check.
 *
 * Static on purpose. The figures used to count up, and the NgModules cell counted down through
 * made-up nonzero values before settling on zero: a number that is wrong for most of its animation
 * is a poor way to earn trust. A test count says little to someone choosing a library, so the cells
 * are what they ask instead — how much there is, how far it themes, what Angular it is, the license.
 */
interface ProofPoint {
  readonly id: string;
  /** A figure or a symbol that needs no translation (`44`, `MIT`)… */
  readonly value?: string;
  /** …or a word that does. */
  readonly valueKey?: PlainTranslationKey;
  /** Typed, so a renamed key breaks the build rather than one language's page. */
  readonly key: PlainTranslationKey;
}

@Component({
  selector: 'app-landing-proof-points',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal],
  template: `
    <section class="border-y border-border/60 bg-background">
      <ul
        class="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-border/60 px-4 sm:grid-cols-4 sm:divide-y-0 sm:px-6"
      >
        @for (proof of proofPoints; track proof.id; let i = $index) {
          <li [appReveal]="i * stagger" class="px-4 py-9 sm:px-6" [attr.data-proof]="proof.id">
            <div class="@container">
              <p class="landing-display text-4xl font-bold sm:text-5xl">
                @if (proof.valueKey; as key) {
                  <!-- A word is wider than a figure: it takes the size its own cell allows. -->
                  <span class="text-[length:min(17cqw,1em)]">{{ t(key) }}</span>
                } @else {
                  {{ proof.value }}
                }
              </p>
              <p class="mt-1 text-sm wrap-break-word hyphens-auto text-muted-foreground">
                {{ t(proof.key) }}
              </p>
            </div>
          </li>
        }
      </ul>
    </section>
  `,
})
export class LandingProofPoints {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  protected readonly stagger = MOTION.stagger;

  // The counts are derived from the repo by scripts/generate-site-stats.mjs, never hand-edited.
  protected readonly proofPoints: readonly ProofPoint[] = [
    { id: 'components', value: String(SITE_STATS.components), key: 'landing.proof.components' },
    { id: 'themes', value: String(SITE_STATS.themeCombos), key: 'landing.proof.themes' },
    {
      id: 'standalone',
      valueKey: 'landing.proof.standalone',
      key: 'landing.proof.standaloneBody',
    },
    { id: 'license', value: 'MIT', key: 'landing.proof.license' },
  ];
}
