/*
 * What an ng-primitives list needs to know about a virtualized collection.
 *
 * ng-primitives walks a list by position and asks the *mounted* option at that position whether it is
 * disabled; for a position that is not mounted it falls back to whichever mounted option has that rank.
 * Volt therefore gives it the enabled items alone (so the next position is always the next one a key may
 * land on) and keeps the rows it can move to in one key press mounted. Disabled rows are numbered after
 * the enabled ones, so they never answer for one. The rest of the collection stays out of the DOM.
 */
import {
  afterNextRender,
  computed,
  effect,
  inject,
  Injector,
  signal,
  untracked,
  type Signal,
} from '@angular/core';

/** The part of ng-primitives' active descendant manager this uses. */
interface ActiveRow {
  readonly index: Signal<number>;
  activateByIndex(index: number, options?: { scroll?: boolean }): void;
}

export interface NgpVirtualListOptions {
  /** The whole collection, or `undefined` while the list is not virtualized. */
  readonly items: () => readonly unknown[] | undefined;
  readonly disabled: () => (item: unknown) => boolean;
  readonly selected: () => (item: unknown) => boolean;
  readonly open: () => boolean;
  readonly active: () => ActiveRow | undefined;
}

export interface NgpVirtualList {
  /** The items to hand to the primitive: the enabled ones. */
  readonly options: Signal<unknown[] | undefined>;
  /** Rows to mount wherever the list is scrolled: where one key press can land. */
  readonly pinned: Signal<readonly number[]>;
  /** The primitive's number for the row at `index` of the collection. */
  numberOf(index: number): number;
  /** The row of the collection the primitive calls `number`. */
  rowOf(number: number): number;
}

export function ngpVirtualList(source: NgpVirtualListOptions): NgpVirtualList {
  const injector = inject(Injector);

  // One pass over the collection for each change of it, never for a key press or a scroll.
  const order = computed(() => {
    const items = source.items();
    if (!items) return null;
    const disabled = source.disabled();
    const enabled: number[] = [];
    const numbers = new Array<number>(items.length);
    items.forEach((item, row) => {
      if (disabled(item)) return;
      numbers[row] = enabled.length;
      enabled.push(row);
    });
    let next = enabled.length;
    for (let row = 0; row < items.length; row++) numbers[row] ??= next++;
    return { items, enabled, numbers, options: enabled.map(row => items[row]) };
  });

  const selected = computed(() => {
    const current = order();
    return current ? current.options.findIndex(source.selected()) : -1;
  });
  /** A row that is about to become active and has to be mounted for that. */
  const wanted = signal(-1);

  const pinned = computed<readonly number[]>(() => {
    const current = order();
    const count = current?.enabled.length ?? 0;
    if (!current || !count) return [];
    const numbers = new Set([0, count - 1]);
    const active = source.active()?.index() ?? -1;
    if (active >= 0 && active < count) {
      numbers.add(active);
      numbers.add((active + 1) % count);
      numbers.add((active - 1 + count) % count);
    }
    for (const number of [selected(), wanted()]) {
      if (number >= 0 && number < count) numbers.add(number);
    }
    return [...numbers].map(number => current.enabled[number]);
  });

  // The numbers move when a row is disabled, enabled, added or removed: follow the item, not its number.
  let known: { order: ReturnType<typeof order>; item: unknown } | null = null;
  effect(() => {
    const current = order();
    const active = source.active();
    const number = active?.index() ?? -1;
    if (!current || !active || !source.open()) {
      known = null;
      return;
    }
    if (!known || known.order === current) {
      known = number >= 0 ? { order: current, item: current.options[number] } : null;
      return;
    }
    const { item } = known;
    known = { order: current, item };
    const moved = current.options.indexOf(item);
    if (moved === -1 || moved === number) {
      known = { order: current, item: current.options[number] };
      return;
    }
    untracked(() => wanted.set(moved));
    afterNextRender(
      () => {
        if (order() === current && source.open()) active.activateByIndex(moved, { scroll: false });
        wanted.set(-1);
      },
      { injector }
    );
  });

  return {
    options: computed(() => order()?.options),
    pinned,
    numberOf: index => order()?.numbers[index] ?? index,
    rowOf: number => order()?.enabled[number] ?? number,
  };
}
