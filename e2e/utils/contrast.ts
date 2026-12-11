import type { Locator } from '@playwright/test';

/**
 * Rendered contrast, measured the way a person sees it: the computed colours of the painted element,
 * with every translucent layer composited over what is behind it, in 8-bit sRGB.
 *
 * `pnpm check:contrast` proves the token pairs; this proves the pixels. It exists because the
 * 2026-12-11 audit found a failure no token pair could show: `bg-primary/90` on hover lets the page
 * through, and white text fell from 5.20:1 to 4.35:1.
 *
 * A measurement that cannot be trusted is not a pass. Gradients, background images and a
 * `mix-blend-mode` are reported as `unresolved` with the reason, for a person to judge.
 */
export interface Measured {
  /** WCAG ratio, two decimals; `null` when `unresolved`. */
  readonly ratio: number | null;
  /** 4.5 for normal text, 3 for large text (24px, or 18.66px bold) and for non-text boundaries. */
  readonly min: number;
  readonly fg: string;
  readonly bg: string;
  /** Why the colours could not be determined, when they could not. */
  readonly unresolved?: string;
  /** The element (or an ancestor) is disabled or `aria-disabled`: SC 1.4.3 exempts it. */
  readonly inactive: boolean;
}

/** Text: the element's `color` against the composited background behind it. */
export function textContrast(locator: Locator): Promise<Measured> {
  return locator.evaluate(el => measure(el as HTMLElement, 'text'), undefined);
}

/**
 * Non-text (SC 1.4.11): the element's border colour against the composited background *around*
 * it (its parent's paint), which is what tells the control's boundary apart.
 */
export function boundaryContrast(locator: Locator): Promise<Measured> {
  return locator.evaluate(el => measure(el as HTMLElement, 'boundary'), undefined);
}

// The function below runs inside the page: no imports, no closures over Node values.
declare function measure(el: HTMLElement, kind: 'text' | 'boundary'): Measured;

/** Registers `measure` in the page. Call once per page, before the helpers above. */
export async function installContrast(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(() => {
    type Rgba = [number, number, number, number];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    /** Any CSS colour as 8-bit sRGB + alpha 0–1, resolved by the browser's own canvas. */
    const rgba = (color: string): Rgba => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = '#000';
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, bottom: Rgba): Rgba => {
      const a = top[3] + bottom[3] * (1 - top[3]);
      if (a === 0) return [0, 0, 0, 0];
      const mix = (i: number) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a;
      return [mix(0), mix(1), mix(2), a];
    };
    const luminance = ([r, g, b]: Rgba) => {
      const lin = (v: number) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const hex = ([r, g, b]: Rgba) =>
      `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

    /** The opaque colour painted behind `start` (inclusive), or why it cannot be known. */
    const backdrop = (start: Element | null): { color: Rgba; unresolved?: string } => {
      const layers: Rgba[] = [];
      for (let node = start; node; node = node.parentElement) {
        const s = getComputedStyle(node);
        if (s.backgroundImage !== 'none') {
          return { color: [0, 0, 0, 0], unresolved: `background-image on <${node.localName}>` };
        }
        if (s.mixBlendMode !== 'normal') {
          return { color: [0, 0, 0, 0], unresolved: `mix-blend-mode on <${node.localName}>` };
        }
        const layer = rgba(s.backgroundColor);
        if (layer[3] > 0) layers.push(layer);
        if (layer[3] >= 1) break;
      }
      // The canvas behind the root is white unless the root paints, which it does in Volt.
      let color: Rgba = [255, 255, 255, 1];
      for (const layer of layers.reverse()) color = over(layer, color);
      return { color };
    };

    (window as unknown as { measure: unknown }).measure = (
      el: HTMLElement,
      kind: 'text' | 'boundary'
    ) => {
      const s = getComputedStyle(el);
      const inactive = !!el.closest(
        '[disabled], [aria-disabled="true"], [data-disabled]:not([data-disabled="false"])'
      );
      const back = backdrop(kind === 'text' ? el : el.parentElement);
      let min = 3;
      let paint: Rgba;
      if (kind === 'text') {
        const size = Number.parseFloat(s.fontSize);
        const bold = Number(s.fontWeight) >= 700;
        min = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
        paint = rgba(s.color);
      } else {
        paint = rgba(s.borderTopColor);
        if (Number.parseFloat(s.borderTopWidth) === 0) {
          return { ratio: null, min, fg: 'none', bg: '', unresolved: 'no border', inactive };
        }
      }
      if (back.unresolved) {
        return { ratio: null, min, fg: hex(paint), bg: '', unresolved: back.unresolved, inactive };
      }
      // Element opacity fades text and border alike towards what is behind.
      let opacity = 1;
      for (let node: Element | null = el; node; node = node.parentElement) {
        opacity *= Number(getComputedStyle(node).opacity);
      }
      const bg = back.color;
      const fg = over([paint[0], paint[1], paint[2], paint[3] * opacity], bg);
      const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
      const ratio = Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
      return { ratio, min, fg: hex(fg), bg: hex(bg), inactive };
    };
  });
}
