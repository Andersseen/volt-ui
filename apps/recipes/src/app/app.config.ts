import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideFileRouter, withExtraRoutes } from '@analogjs/router';
import { withInMemoryScrolling } from '@angular/router';
import { provideEtymaAnalog, withLocalizedRoutes } from '@etyma/analog';
import { provideEtyma } from '@etyma/angular';
import { provideMovement } from 'angular-movement';
import { appI18n } from '@shared/i18n/i18n';
import { DOCS_REGION_ROUTE } from './docs/docs-region';
import { MOTION } from '@shared/lib/motion';
import { SITE_IDENTITY } from '@shared/seo/seo.service';
import { provideSeo } from './lib/seo/seo.provider';
import { SITE_IDENTITY_VALUE, SITE_ORIGIN } from './lib/site';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    provideClientHydration(withEventReplay()),
    // The guides first: Analog also turns every Markdown file into a route, and a catch-all such as
    // the locale wrapper registered ahead of them would answer with the raw page and no navigation.
    provideFileRouter(
      withExtraRoutes([DOCS_REGION_ROUTE]),
      withLocalizedRoutes(),
      // A new page starts at its top and Back returns to where the visitor was. Without this the
      // router kept the previous scroll offset: on a phone a block page opened about 585 px down,
      // with its title already off screen. Filtering a listing opts out (catalog-browser.ts).
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })
    ),
    provideAnimationsAsync(),
    provideEtyma(appI18n),
    // Canonical and hreflang are written against this app's own origin, never the docs site's.
    provideEtymaAnalog({ origin: SITE_ORIGIN }),
    { provide: SITE_IDENTITY, useValue: SITE_IDENTITY_VALUE },
    provideSeo(),
    // Blocks animate with angular-movement; the docs site's motion signature applies here too.
    provideMovement({
      duration: MOTION.duration,
      easing: MOTION.easing,
      delay: 0,
      disabled: false,
    }),
  ],
};
