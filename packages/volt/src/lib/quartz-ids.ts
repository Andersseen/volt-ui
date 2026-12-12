import type { Signal } from '@angular/core';

/**
 * Replaces the ids a Quartz directive generated for itself. Tabs, Accordion, Listbox and Select
 * cross-reference their parts (`aria-controls`, `aria-labelledby`, `aria-activedescendant`)
 * through fields (`id`, `panelId`, `labelId`) that Quartz fills with its own `qz-*` ids. Volt's
 * ids stay `volt-*` (`injectVoltId`), the ones consumers' selectors and tests know. Assigning here, in the wrapper's constructor, runs before Quartz registers the part (`ngOnInit`)
 * and before any host binding is evaluated, so the replaced id is the only one that ever reaches
 * the DOM or the other parts — nothing is patched after render. The fields are `readonly` in
 * Quartz's typings only.
 */
export function replaceQuartzIds(directive: object, ids: Readonly<Record<string, string>>): void {
  Object.assign(directive, ids);
}

/**
 * Replaces a signal input of a Quartz host directive that the wrapper deliberately does not expose
 * (its Volt input has another name or shape, e.g. `mode: 'single' | 'multiple'` for Quartz's
 * `multiple: boolean`). Angular never writes an unexposed host-directive input, so the field is
 * free to be a Volt-owned signal; the directive reads it as it would its own input.
 */
export function overrideQuartzInput<T>(directive: object, name: string, source: Signal<T>): void {
  Object.defineProperty(directive, name, { value: source, configurable: true, writable: true });
}
