/*
 * Submenu panels opened by a Volt submenu trigger, and how to close the whole menu each belongs to.
 * Quartz links a submenu to its root menu through the injector of the place its `<ng-template>` is
 * declared; a template declared beside the root menu's has no link, and choosing one of its items
 * closes nothing. The trigger registers its panel here when Quartz mounts it; an item of that panel,
 * once Quartz has handled its selection, closes the root menu (a no-op when Quartz already has).
 */
const roots = new WeakMap<Element, () => void>();

export function registerSubmenuPanel(panel: Element, closeRoot: () => void): () => void {
  roots.set(panel, closeRoot);
  return () => {
    if (roots.get(panel) === closeRoot) roots.delete(panel);
  };
}

export function closeRootOf(item: Element): void {
  const panel = item.closest('[role="menu"]');
  if (panel) roots.get(panel)?.();
}
