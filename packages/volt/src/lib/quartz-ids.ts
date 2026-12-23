import { isDevMode, type Signal } from '@angular/core';

/*
 * The only two ways a Volt wrapper reaches into a Quartz directive it hosts (the list of what goes
 * through them, and what Quartz would have to offer to drop each, is in
 * docs/quartz-upstream-requirements.md). Both are typed by Quartz's public declarations, so a field
 * that is renamed, made private or changes type stops the build; the development check covers a
 * CLI copy built against another Quartz version, where writing to a field nobody reads would
 * otherwise fail silently.
 */

/**
 * The value of a Quartz signal field. `null` is added: Quartz is compiled without strict null checks,
 * so its declarations drop the `null` its own code handles (`overlayAnchor() ?? element`).
 */
type ValueOf<Field> = Field extends Signal<infer Value> ? Value | null : never;

function assertField(directive: object, name: PropertyKey): void {
  if (isDevMode() && !(name in directive)) {
    throw new Error(
      `Volt UI: ${directive.constructor.name} has no "${String(name)}". This version of ` +
        `@quartz-headless/primitives is not one this component supports; check the peer range.`
    );
  }
}

/**
 * Replaces the ids a Quartz directive generated for itself. Tabs, Accordion, Listbox and Select
 * cross-reference their parts (`aria-controls`, `aria-labelledby`, `aria-activedescendant`)
 * through fields (`id`, `panelId`, `labelId`) that Quartz fills with its own `qz-*` ids. Volt's
 * ids stay `volt-*` (`injectVoltId`), the ones consumers' selectors and tests know. Assigning here,
 * in the wrapper's constructor, runs before Quartz registers the part (`ngOnInit`) and before any
 * host binding is evaluated, so the replaced id is the only one that ever reaches the DOM or the
 * other parts — nothing is patched after render. The fields are `readonly` in Quartz's typings only.
 */
export function replaceQuartzIds<Directive extends object>(
  directive: Directive,
  ids: { readonly [Name in keyof Directive]?: string }
): void {
  for (const name of Object.keys(ids)) assertField(directive, name);
  Object.assign(directive, ids);
}

/**
 * Replaces a signal input of a Quartz host directive that the wrapper deliberately does not expose
 * (its Volt input has another name or shape, e.g. `mode: 'single' | 'multiple'` for Quartz's
 * `multiple: boolean`). Angular never writes an unexposed host-directive input, so the field is
 * free to be a Volt-owned signal; the directive reads it as it would its own input.
 */
export function overrideQuartzInput<Directive extends object, Name extends keyof Directive>(
  directive: Directive,
  name: Name,
  source: Signal<ValueOf<Directive[Name]>>
): void {
  assertField(directive, name);
  Object.defineProperty(directive, name, { value: source, configurable: true, writable: true });
}
