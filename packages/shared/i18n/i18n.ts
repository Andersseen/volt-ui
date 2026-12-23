import { createHttpMessageLoader, defineRemoteI18n, type MessageLoader } from '@etyma/core';
import { injectI18n } from '@etyma/angular';

import { storedCatalog } from './catalog-cache';
import contract from './etyma.generated';
import { catalogUrl, I18N_PROJECT } from './project';

export const LOCALES = I18N_PROJECT.locales;

export type Locale = (typeof LOCALES)[number];

export const SOURCE_LOCALE: Locale = I18N_PROJECT.sourceLocale;

export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  en: 'English',
  es: 'Español',
  uk: 'Українська',
};

export const LOCALE_SHORT: Readonly<Record<Locale, string>> = {
  en: 'EN',
  es: 'ES',
  uk: 'UA',
};

// Translation content is owned by Glossa, not this repo. See AGENTS.md "Site copy and
// translations" for the agent workflow (Glossa MCP) and how to refresh `etyma.generated.ts`.
const fromGlossa = createHttpMessageLoader(catalogUrl);

// On the server the middleware has already put the catalog in memory (catalog-cache.ts), so a render
// never waits for Glossa. A browser has no such store: it hydrates from the page and asks Glossa only
// when the visitor switches language. The dev server has none either, so an edit shows on reload.
const remoteLoader: MessageLoader = async locale =>
  (storedCatalog(locale) as Awaited<ReturnType<typeof fromGlossa>> | undefined) ??
  fromGlossa(locale);

export const appI18n = defineRemoteI18n({
  locales: LOCALES,
  sourceLocale: SOURCE_LOCALE,
  contract,
  loaders: {
    en: remoteLoader,
    es: remoteLoader,
    uk: remoteLoader,
  },
});

export type TranslationKey = (typeof appI18n.keys)[number];

/**
 * The params each parameterized message needs, from the generated contract: its
 * `{$variables}` by name, and their value types where an MF2 function proves one
 * (`{$year :number}` takes a number, not a `Date`). Keys without variables are absent.
 */
type TranslationParamsMap = NonNullable<(typeof appI18n)['messageParams']>;

/**
 * A key whose message has no variables, so `t(key)` needs nothing else.
 *
 * Static data — the sidebar, the component catalog, block and layout metadata — holds
 * labels, and a label never takes params. Typing those fields as every `TranslationKey`
 * would let one hold `language.current`, which `t()` cannot be called with on its own;
 * this type is the honest one, and it follows the contract when Glossa adds a variable.
 */
export type PlainTranslationKey = Exclude<TranslationKey, keyof TranslationParamsMap>;

// No return annotation: `EtymaI18n<TranslationKey>` would default its second type
// argument and silently erase every per-key param type the contract carries.
export const injectAppI18n = () => injectI18n(appI18n);
