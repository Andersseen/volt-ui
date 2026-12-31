import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltNativeButton } from 'volt';
import { LandingSectionHeader } from '@shared/components/section-header';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { SettingsScreen } from './settings-screen';

/** The components the screen is made of, each a link to its page. */
const PARTS: readonly { readonly labelKey: PlainTranslationKey; readonly path: string }[] = [
  { labelKey: 'components.formField.title', path: '/docs/components/form-field' },
  { labelKey: 'components.select.title', path: '/docs/components/select' },
  { labelKey: 'components.switch.title', path: '/docs/components/switch' },
  { labelKey: 'components.dialog.title', path: '/docs/components/dialog' },
  { labelKey: 'components.toast.title', path: '/docs/components/toast' },
];

/** A screen to use, right after the hero: what a visitor would otherwise install the library to find out. */
@Component({
  selector: 'app-landing-live',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LandingSectionHeader, RouterLink, SettingsScreen, VoltNativeButton],
  template: `
    <section
      class="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16"
    >
      <div>
        <app-landing-section-header
          [eyebrow]="t('landing.live.eyebrow')"
          [title]="t('landing.live.title')"
          [lede]="t('landing.live.lede')"
        />
        <p class="mt-8 text-sm text-muted-foreground">{{ t('landing.live.builtWith') }}</p>
        <ul class="mt-2 -ml-3 flex flex-wrap">
          @for (part of parts; track part.path) {
            <li>
              <a voltButton variant="link" size="sm" [routerLink]="path(part.path)">{{
                t(part.labelKey)
              }}</a>
            </li>
          }
        </ul>
      </div>
      <app-settings-screen />
    </section>
  `,
})
export class LandingLive {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;
  protected readonly parts = PARTS;
}
