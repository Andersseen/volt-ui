/**
 * Families the CLI installs that render nothing, so they have a guide instead of a gallery card and
 * do not count as a component. Every public figure (gallery, landing, README, npm page, docs) is the
 * CLI's families without these; "families" in the internal docs still counts them.
 */
export const RENDERLESS_FAMILIES = ['theme'];
