/*
 * The one place Volt's overlay inputs become Quartz `overlayOptions`. It positions nothing: Quartz
 * does. An input left unbound produces no option, so Quartz's own defaults stay as they were.
 */
import {
  calculateArrowGeometry,
  type OverlayOptions,
  type OverlayPlacement,
} from '@quartz-headless/core';
import type {
  VoltOverlayContainer,
  VoltOverlayFlip,
  VoltOverlayOffset,
  VoltOverlayShift,
} from './overlay-types';

export interface VoltOverlayInputs {
  readonly container?: VoltOverlayContainer;
  readonly offset?: VoltOverlayOffset;
  readonly flip?: VoltOverlayFlip;
  readonly shift?: VoltOverlayShift;
  readonly scrollBehavior?: 'reposition' | 'close';
}

/** The element a `container` input names; `undefined` keeps Quartz's own body-level layer. */
export function resolveContainer(
  container: VoltOverlayContainer | undefined,
  document: Document
): HTMLElement | undefined {
  if (typeof container !== 'string') return container ?? undefined;
  if (container === 'body') return undefined;
  return document.querySelector<HTMLElement>(container) ?? undefined;
}

export function mainAxisOffset(offset: VoltOverlayOffset, fallback: number): number {
  return typeof offset === 'number' ? offset : (offset.mainAxis ?? fallback);
}

export function toOverlayOptions(inputs: VoltOverlayInputs, document: Document): OverlayOptions {
  const options: OverlayOptions = {};
  const portalContainer = resolveContainer(inputs.container, document);
  if (portalContainer) options.portalContainer = portalContainer;
  if (typeof inputs.offset === 'object') options.axisOffset = inputs.offset;
  if (typeof inputs.shift === 'boolean') options.shift = inputs.shift;
  else if (inputs.shift) {
    options.shift = true;
    if (inputs.shift.padding !== undefined) options.collisionPadding = inputs.shift.padding;
  }
  if (typeof inputs.flip === 'object') {
    const { padding, fallbackPlacements } = inputs.flip;
    if (padding !== undefined) options.collisionPadding = padding;
    if (fallbackPlacements) options.fallbackPlacements = fallbackPlacements;
  }
  if (inputs.scrollBehavior) options.scrollPolicy = inputs.scrollBehavior;
  return options;
}

/** `flip` accepted as a boolean, its string form or an options object, reduced to on/off. */
export function flipEnabled(flip: VoltOverlayFlip | string): boolean {
  return typeof flip === 'string' ? flip !== 'false' : flip !== false;
}

interface ArrowGeometry {
  readonly placement: OverlayPlacement;
}

/**
 * Quartz places the arrow with the padding the trigger gave it when the overlay opened. A padding
 * set on the arrow element itself is only known once the content exists, so the geometry is asked
 * for again with it.
 */
export function arrowWithOwnPadding<T extends ArrowGeometry>(
  geometry: T | null,
  anchor: HTMLElement,
  surface: HTMLElement,
  arrow: Element | null,
  size: number
): T | ReturnType<typeof calculateArrowGeometry> | null {
  const padding = Number.parseFloat(arrow?.getAttribute('data-padding') ?? '');
  if (!geometry || Number.isNaN(padding)) return geometry;
  return calculateArrowGeometry(
    anchor.getBoundingClientRect(),
    surface.getBoundingClientRect(),
    geometry.placement,
    { size, padding }
  );
}
