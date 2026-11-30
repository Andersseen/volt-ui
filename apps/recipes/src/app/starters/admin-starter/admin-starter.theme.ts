import { DOCUMENT, inject, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { applyVoltTheme, provideVoltTheme } from 'volt';

/**
 * The admin starter's theme, in one place.
 *
 * `ADMIN_STARTER_THEME` is what the application starts with; register it once in your
 * `app.config.ts` with `provideAdminStarterTheme()`. The header's theme menu changes it at runtime
 * through `injectApplyAdminStarterTheme()`. Switching at runtime needs the stylesheet that defines
 * every palette and style: `themes/all.css` of the Volt UI package (or of your copied `themes/`),
 * imported in your global styles.
 *
 * A theme exported from Theme Studio is a stylesheet plus a name: import its CSS after the Volt
 * themes, declare the name with `voltCustomColor('acme')` (`@voltui/components` 1.4.1 or later),
 * and pass it as `color`.
 */
export type AdminStarterTheme = NonNullable<Parameters<typeof applyVoltTheme>[0]>;

export const ADMIN_STARTER_THEME: AdminStarterTheme = {
  color: 'volt',
  style: 'sharp',
  dark: false,
};

export const ADMIN_STARTER_COLORS = ['volt', 'ember', 'sage', 'dusk', 'glacier'] as const;
export const ADMIN_STARTER_STYLES = ['sharp', 'soft', 'brutal', 'ghost', 'retro'] as const;

/** The theme the application started with; the header's theme menu starts from it. */
export const ADMIN_STARTER_INITIAL_THEME = new InjectionToken<AdminStarterTheme>(
  'ADMIN_STARTER_INITIAL_THEME',
  { factory: () => ADMIN_STARTER_THEME }
);

/** Environment providers: put `provideAdminStarterTheme()` in your application config. */
export function provideAdminStarterTheme(theme: AdminStarterTheme = ADMIN_STARTER_THEME) {
  const initial = { ...ADMIN_STARTER_THEME, ...theme };
  return makeEnvironmentProviders([
    { provide: ADMIN_STARTER_INITIAL_THEME, useValue: initial },
    provideVoltTheme(initial),
  ]);
}

/** Applies a theme change to the page; call it from an injection context. */
export function injectApplyAdminStarterTheme(): (theme: AdminStarterTheme) => void {
  const document = inject(DOCUMENT);
  return theme => applyVoltTheme(theme, document);
}
