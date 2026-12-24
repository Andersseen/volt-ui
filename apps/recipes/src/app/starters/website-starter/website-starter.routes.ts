import type { Routes } from '@angular/router';
import { WebsiteStarter } from './website-starter';

/**
 * The product website starter's route. Mount it where your site's home page goes:
 *
 *   // app.routes.ts
 *   import { WEBSITE_STARTER_ROUTES } from './website-starter/website-starter.routes';
 *   export const routes: Routes = [...WEBSITE_STARTER_ROUTES];
 */
export const WEBSITE_STARTER_ROUTES: Routes = [
  { path: '', component: WebsiteStarter, title: 'Harbor Roasters — coffee by subscription' },
];
