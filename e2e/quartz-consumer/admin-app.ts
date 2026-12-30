import { type ApplicationConfig, Component, provideZonelessChangeDetection } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter, RouterOutlet } from '@angular/router';

/**
 * The admin screen is a routed page, as in a real application. The router creates a page outside
 * change detection, so the browser can paint it before its bindings run: what
 * `admin.spec.ts` checks about styles while hydrating cannot happen without it.
 */
@Component({ selector: 'app-demo', imports: [RouterOutlet], template: '<router-outlet />' })
export class AdminApp {}

export const adminProviders: ApplicationConfig['providers'] = [
  provideZonelessChangeDetection(),
  provideClientHydration(),
  provideRouter([{ path: '', loadComponent: () => import('./demo').then(m => m.Demo) }]),
];
