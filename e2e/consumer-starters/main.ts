import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideAdminStarterTheme } from './admin-starter/admin-starter.theme';
import { acme, App, routes } from './app';

bootstrapApplication(App, {
  providers: [
    provideZonelessChangeDetection(),
    provideClientHydration(),
    provideRouter(routes),
    // The Theme Studio export, through the starter's own theme entry point.
    provideAdminStarterTheme({ color: acme, style: 'soft', dark: false }),
  ],
}).catch(e => console.error(e));
