import { isPlatformServer } from '@angular/common';
import { computed, effect, ElementRef, inject, PLATFORM_ID, type Signal } from '@angular/core';

/** Carries the classes from the server's HTML to the component that hydrates it. */
const ATTRIBUTE = 'data-volt-class';

/** On the server, every Volt component that styles the same element: they share one attribute. */
const styledBy = new WeakMap<Element, Signal<string>[]>();

/**
 * The classes a component binds to its own host: `host: { '[class]': 'classes()' }`.
 *
 * Use it instead of `computed()` for that binding. When Angular hydrates an element whose template has
 * a static `class`, it writes that text over the whole attribute and adds the bound classes only on the
 * next change detection. On a real page the browser paints in between, so `<a voltButton class="w-full">`
 * loses its background and height for a moment. The server therefore repeats the bound classes in
 * `data-volt-class`, and the component puts them back before anything is painted. Without a static
 * `class`, or without server rendering, nothing is written.
 *
 * Call it in a field initializer or a constructor.
 */
export function injectHostClasses(compute: () => string): Signal<string> {
  const classes = computed(compute);
  const host = inject<ElementRef<Element>>(ElementRef).nativeElement;

  if (isPlatformServer(inject(PLATFORM_ID))) {
    // At this point the attribute holds the static text only, and only if there is any.
    if (host.hasAttribute('class')) {
      const all = [...(styledBy.get(host) ?? []), classes];
      styledBy.set(host, all);
      effect(() => host.setAttribute(ATTRIBUTE, all.map(each => each()).join(' ')));
    }
  } else {
    const rendered = host.getAttribute(ATTRIBUTE);
    if (rendered !== null) {
      host.removeAttribute(ATTRIBUTE);
      host.classList.add(...rendered.split(/\s+/).filter(Boolean));
    }
  }

  return classes;
}
