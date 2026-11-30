import { provideVoltTheme } from 'volt';

/**
 * The website's theme. A marketing site usually ships one fixed look, so the starter registers a
 * single preset with `provideWebsiteStarterTheme()` in your application config and imports only that
 * pair's stylesheet in the global styles: `themes/presets/ember-soft.css` of the Volt UI package.
 *
 * To use a theme exported from Theme Studio, import its CSS after the Volt themes, declare its name
 * with `voltCustomColor('acme')` (`@voltui/components` 1.4.1 or later) and pass it as `color`.
 */
export type WebsiteStarterTheme = NonNullable<Parameters<typeof provideVoltTheme>[0]>;

export const WEBSITE_STARTER_THEME: WebsiteStarterTheme = { color: 'ember', style: 'soft' };

export function provideWebsiteStarterTheme(theme: WebsiteStarterTheme = WEBSITE_STARTER_THEME) {
  return provideVoltTheme(theme);
}
