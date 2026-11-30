import type { Routes } from '@angular/router';
import { AdminInvoices } from './admin-invoices';
import { AdminOverview } from './admin-overview';
import { AdminSettings } from './admin-settings';
import { AdminStarter } from './admin-starter';

/**
 * The admin starter's routes. Mount them under the path of your choice — nothing else in your
 * application changes:
 *
 *   // app.routes.ts
 *   import { ADMIN_STARTER_ROUTES } from './admin-starter/admin-starter.routes';
 *   export const routes: Routes = [{ path: 'admin', children: ADMIN_STARTER_ROUTES }];
 *
 * Guards (authentication, roles) belong on that parent route, in your application.
 */
export const ADMIN_STARTER_ROUTES: Routes = [
  {
    path: '',
    component: AdminStarter,
    children: [
      { path: '', component: AdminOverview, title: 'Overview' },
      { path: 'invoices', component: AdminInvoices, title: 'Invoices' },
      { path: 'settings', component: AdminSettings, title: 'Settings' },
    ],
  },
];
