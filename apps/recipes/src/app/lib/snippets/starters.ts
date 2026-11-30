/**
 * Starter sources, read off disk with `?raw` like the other snippet modules, through the same
 * `toConsumerSource` the CLI registry uses: what a page shows is what `volt starter add` writes in
 * package mode, compositions imported from the folders beside it.
 */
import { toConsumerSource } from './consumer-source';
import adminStarter from '../../starters/admin-starter/admin-starter.ts?raw';
import adminOverview from '../../starters/admin-starter/admin-overview.ts?raw';
import adminInvoices from '../../starters/admin-starter/admin-invoices.ts?raw';
import adminSettings from '../../starters/admin-starter/admin-settings.ts?raw';
import adminData from '../../starters/admin-starter/admin-starter.data.ts?raw';
import adminRoutes from '../../starters/admin-starter/admin-starter.routes.ts?raw';
import adminTheme from '../../starters/admin-starter/admin-starter.theme.ts?raw';
import websiteStarter from '../../starters/website-starter/website-starter.ts?raw';
import websiteRoutes from '../../starters/website-starter/website-starter.routes.ts?raw';
import websiteTheme from '../../starters/website-starter/website-starter.theme.ts?raw';

export interface StarterFile {
  readonly name: string;
  readonly code: string;
}

const file = (name: string, raw: string): StarterFile => ({ name, code: toConsumerSource(raw) });

/** Main file first, then the rest in the order the CLI registry lists them. */
export const STARTER_FILES: Readonly<Record<'admin' | 'website', readonly StarterFile[]>> = {
  admin: [
    file('admin-starter.ts', adminStarter),
    file('admin-invoices.ts', adminInvoices),
    file('admin-overview.ts', adminOverview),
    file('admin-settings.ts', adminSettings),
    file('admin-starter.data.ts', adminData),
    file('admin-starter.routes.ts', adminRoutes),
    file('admin-starter.theme.ts', adminTheme),
  ],
  website: [
    file('website-starter.ts', websiteStarter),
    file('website-starter.routes.ts', websiteRoutes),
    file('website-starter.theme.ts', websiteTheme),
  ],
};

/** How each starter is connected to an application: code, so it is shown as written. */
export const STARTER_INTEGRATION: Readonly<Record<'admin' | 'website', string>> = {
  admin: `// app.routes.ts — mount the starter under a path; guards go on this parent route.
import { Routes } from '@angular/router';
import { ADMIN_STARTER_ROUTES } from './admin-starter/admin-starter.routes';

export const routes: Routes = [{ path: 'admin', children: ADMIN_STARTER_ROUTES }];

// app.config.ts — the starting theme.
import { provideAdminStarterTheme } from './admin-starter/admin-starter.theme';
// providers: [provideRouter(routes), provideAdminStarterTheme(), …]

/* styles.css — every palette and style, so the theme menu can switch at runtime:
   @import 'tailwindcss';
   @import '@voltui/components/themes/all.css';
   (before @voltui/components 1.4.1: themes.css plus each themes/colors/*.css and themes/styles/*.css)
   A Theme Studio export goes after these imports. */

/* Quartz (experimental): \`volt starter add admin --base=quartz\` installs the same files. The routes,
   provideAdminStarterTheme() and the styles above do not change; package mode imports
   @voltui/components/quartz and needs @quartz-headless/core and @quartz-headless/primitives. */`,
  website: `// app.routes.ts
import { Routes } from '@angular/router';
import { WEBSITE_STARTER_ROUTES } from './website-starter/website-starter.routes';

export const routes: Routes = [...WEBSITE_STARTER_ROUTES];

// app.config.ts
import { provideWebsiteStarterTheme } from './website-starter/website-starter.theme';
// providers: [provideRouter(routes), provideWebsiteStarterTheme(), …]

/* styles.css — one fixed preset:
   @import 'tailwindcss';
   @import '@voltui/components/themes/presets/ember-soft.css';
   A Theme Studio export goes after it. */

/* Quartz (experimental): \`volt starter add website --base=quartz\` installs the same files. The
   routes, provideWebsiteStarterTheme() and the styles above do not change; package mode imports
   @voltui/components/quartz and needs @quartz-headless/core and @quartz-headless/primitives. */`,
};
