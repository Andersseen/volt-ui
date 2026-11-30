import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet, type Routes } from '@angular/router';
import { voltCustomColor } from '@voltui/components';
import { ADMIN_STARTER_ROUTES } from './admin-starter/admin-starter.routes';
import { WEBSITE_STARTER_ROUTES } from './website-starter/website-starter.routes';

/**
 * A disposable consumer application made of the two starters, installed by the INSTALLED CLI
 * (`volt starter add admin website`, scripts/check-consumer.mjs) and integrated by hand exactly as
 * the starter pages say: the routes below, the theme provider in main.ts, the stylesheets in
 * styles.css. Nothing here is generated; nothing the CLI wrote is edited.
 */
export const routes: Routes = [
  { path: 'admin', children: ADMIN_STARTER_ROUTES },
  ...WEBSITE_STARTER_ROUTES,
];

/** `acme.css`, a stylesheet exported by Theme Studio (e2e/consumer/src/themes/acme.theme.json). */
export const acme = voltCustomColor('acme');

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {}
