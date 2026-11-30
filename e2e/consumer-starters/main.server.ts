import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import type { BootstrapContext } from '@angular/platform-browser';
import { provideServerRendering } from '@angular/platform-server';
import { provideRouter } from '@angular/router';
import { provideAdminStarterTheme } from './admin-starter/admin-starter.theme';
import { acme, App, routes } from './app';

export default (context: BootstrapContext) =>
  bootstrapApplication(
    App,
    {
      providers: [
        provideZonelessChangeDetection(),
        provideClientHydration(),
        provideServerRendering(),
        provideRouter(routes),
        provideAdminStarterTheme({ color: acme, style: 'soft', dark: false }),
      ],
    },
    context
  );
