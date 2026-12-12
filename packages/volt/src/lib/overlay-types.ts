/*
 * Positioning options every backend understands, in Volt's own spelling. The ng-primitives entry
 * also accepts its engine's richer types, which are supersets of these.
 */

/** Gap between trigger and surface: a number, or one value per axis. */
export type VoltOverlayOffset = number | { mainAxis?: number; crossAxis?: number };

/** `true` / `false`, or the placements to try and the distance to keep from the viewport edge. */
export type VoltOverlayFlip =
  | boolean
  | {
      padding?: number;
      fallbackPlacements?: readonly (
        | 'top'
        | 'top-start'
        | 'top-end'
        | 'bottom'
        | 'bottom-start'
        | 'bottom-end'
        | 'left'
        | 'left-start'
        | 'left-end'
        | 'right'
        | 'right-start'
        | 'right-end'
      )[];
    };

/** Whether the surface slides to stay inside the viewport, and the distance it keeps from its edge. */
export type VoltOverlayShift = boolean | { padding?: number };

/** Where the surface is rendered: an element, or a CSS selector. `null` is the default layer. */
export type VoltOverlayContainer = HTMLElement | string | null;
