import type { Page } from '@playwright/test';

/**
 * What a person can tell apart between two renderings of the same demo: the box each contract
 * element occupies and the computed styles that paint it.
 *
 * A "contract element" is one a consumer wrote or that carries meaning: a `volt-*` element, an
 * element with a `volt*` directive attribute, anything with a `role`, and native controls. Wrapper
 * elements an engine adds for its own positioning are skipped on purpose, so that a different
 * portal structure is not reported as a visual difference — where the wrapped element ends up on
 * screen is.
 */
export interface Captured {
  /** `demo` for the element tree of a live demo, `overlay` for content portalled to the body. */
  readonly scope: string;
  readonly key: string;
  readonly role: string | null;
  /** x, y, width, height in CSS pixels, to half a pixel: demo-relative, or viewport for overlays. */
  readonly rect: readonly number[];
  readonly style: Readonly<Record<string, string>>;
}

export const STYLE_PROPERTIES = [
  'display',
  'visibility',
  'color',
  'background-color',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-color',
  'border-top-style',
  'border-top-left-radius',
  'border-bottom-right-radius',
  'box-shadow',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'gap',
  'opacity',
  'cursor',
  'outline-style',
  'outline-width',
  'outline-color',
  'outline-offset',
  'text-align',
  'text-decoration-line',
  'z-index',
] as const;

/**
 * @param ignore a selector for elements that are engine plumbing, not part of what is compared
 *   (a live-region container, say). Their descendants are still captured.
 */
export function capture(page: Page, ignore = ''): Promise<Captured[]> {
  return page.evaluate(
    ({ properties, ignore }) => {
      const out: {
        scope: string;
        key: string;
        role: string | null;
        rect: number[];
        style: Record<string, string>;
      }[] = [];
      const NATIVE = ['button', 'input', 'textarea', 'a', 'label', 'select'];
      const round = (value: number) => Math.round(value * 2) / 2;

      const visit = (
        root: Element,
        scope: string,
        origin: { x: number; y: number },
        self = false
      ) => {
        for (const element of [...(self ? [root] : []), ...root.querySelectorAll('*')]) {
          const tag = element.tagName.toLowerCase();
          const directives = element
            .getAttributeNames()
            .filter(name => /^volt/i.test(name))
            .sort();
          const role = element.getAttribute('role');
          if (!tag.startsWith('volt-') && !directives.length && !role && !NATIVE.includes(tag)) {
            continue;
          }
          if (ignore && element.matches(ignore)) continue;
          const computed = getComputedStyle(element);
          // Visually hidden on purpose (`sr-only`): present for assistive technology, never painted.
          const box = element.getBoundingClientRect();
          if (
            computed.position === 'absolute' &&
            (computed.clip === 'rect(0px, 0px, 0px, 0px)' ||
              (box.width <= 1 && box.height <= 1 && computed.overflow !== 'visible'))
          ) {
            continue;
          }
          const style = Object.fromEntries(properties.map(p => [p, computed.getPropertyValue(p)]));
          // An outline that is not drawn has no width, colour or offset anyone can see.
          // A shadow whose every layer is transparent or has no extent paints nothing either
          // (Tailwind composes `box-shadow` from ring and shadow layers that are often all empty).
          const layers = style['box-shadow'].split(/,(?![^(]*\))/).map(layer => layer.trim());
          const empty = (layer: string) =>
            /rgba\(0, 0, 0, 0\)|\/ 0\)|transparent/.test(layer) ||
            (layer.match(/-?[\d.]+px/g) ?? []).every(length => parseFloat(length) === 0);
          if (layers.every(empty)) style['box-shadow'] = 'none';
          if (style['outline-style'] === 'none') {
            style['outline-width'] = style['outline-color'] = style['outline-offset'] = '';
          }
          out.push({
            scope,
            key: [tag, ...directives].join(' '),
            role,
            rect: [
              round(box.x - origin.x),
              round(box.y - origin.y),
              round(box.width),
              round(box.height),
            ],
            style,
          });
        }
      };

      const demos = [...document.querySelectorAll('app-backend-demo')];
      demos.forEach((demo, index) => {
        const host = demo.lastElementChild;
        if (host) visit(host, `demo ${index + 1}`, host.getBoundingClientRect());
      });
      // Portalled content: every child of the body that is not the application itself.
      for (const child of document.body.children) {
        if (['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT'].includes(child.tagName)) continue;
        // The boot skeleton is not the demo.
        if (child.id === 'volt-boot') continue;
        if (demos.some(demo => child.contains(demo))) continue;
        visit(child, 'overlay', { x: 0, y: 0 }, true);
      }
      return out;
    },
    { properties: STYLE_PROPERTIES, ignore }
  );
}

export interface Known {
  readonly kind: 'structure' | 'role' | 'rect' | 'style';
  readonly element?: string;
  readonly property?: string;
  /** Limits the entry to one state of the inventory (`initial` included); every state otherwise. */
  readonly state?: string;
  readonly reason: string;
}

export interface Difference {
  readonly kind: Known['kind'];
  readonly element: string;
  readonly property?: string;
  readonly detail: string;
}

/** Longest common subsequence of two key lists, as index pairs. */
function align(left: readonly string[], right: readonly string[]): [number, number][] {
  const rows = left.length + 1;
  const columns = right.length + 1;
  const table = new Uint16Array(rows * columns);
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      table[i * columns + j] =
        left[i] === right[j]
          ? table[(i + 1) * columns + j + 1] + 1
          : Math.max(table[(i + 1) * columns + j], table[i * columns + j + 1]);
    }
  }
  const pairs: [number, number][] = [];
  for (let i = 0, j = 0; i < left.length && j < right.length;) {
    if (left[i] === right[j]) pairs.push([i++, j++]);
    else if (table[(i + 1) * columns + j] >= table[i * columns + j + 1]) i++;
    else j++;
  }
  return pairs;
}

/** Half a pixel: the step boxes are rounded to. */
const RECT_PRECISION = 0.5;

/**
 * Every difference between two captures, in document order.
 *
 * The two element lists are aligned first, so one element an engine adds (a wrapper that carries
 * the dialog role, say) is reported once as a structural difference and everything around it is
 * still compared, instead of the whole state being written off as "different structure".
 */
export function compare(
  a: readonly Captured[],
  b: readonly Captured[],
  same: Readonly<Record<string, string>> = {}
): Difference[] {
  const found: Difference[] = [];
  // `same` names the ng-primitives element that plays the part of a differently named Quartz one
  // (the painted select panel is an inner `div` in one engine and the host in the other), so the
  // two are compared with each other instead of each being reported as missing.
  const keys = (list: readonly Captured[], rename: Readonly<Record<string, string>> = {}) =>
    list.map(item => `${item.scope.replace(/ \d+$/, '')}:${rename[item.key] ?? item.key}`);
  const describe = (item: Captured) =>
    `${item.scope} ${item.key}${item.role ? ` [role=${item.role}]` : ''} at ${item.rect.join(',')}`;
  const pairs = align(keys(a, same), keys(b));
  const [inA, inB] = [new Set(pairs.map(p => p[0])), new Set(pairs.map(p => p[1]))];
  a.forEach((item, index) => {
    if (!inA.has(index)) {
      found.push({
        kind: 'structure',
        element: item.key.split(' ')[0],
        detail: `only with ng-primitives: ${describe(item)}`,
      });
    }
  });
  b.forEach((item, index) => {
    if (!inB.has(index)) {
      found.push({
        kind: 'structure',
        element: item.key.split(' ')[0],
        detail: `only with Quartz: ${describe(item)}`,
      });
    }
  });
  for (const [i, j] of pairs) {
    const [x, y] = [a[i], b[j]];
    const element = x.key.split(' ')[0];
    if (x.role !== y.role) {
      found.push({ kind: 'role', element, detail: `${x.scope} ${x.key}: ${x.role} | ${y.role}` });
    }
    // Boxes are rounded to half a pixel, so two measurements a hundredth of a pixel apart can land
    // on neighbouring steps: one step is the precision of the measurement, not a difference. The
    // same shared source, loaded twice, differs by that much in Firefox's table layout.
    if (x.rect.some((value, index) => Math.abs(value - y.rect[index]) > RECT_PRECISION)) {
      found.push({
        kind: 'rect',
        element,
        detail: `${x.scope} ${x.key}: ${x.rect.join(',')} | ${y.rect.join(',')}`,
      });
    }
    for (const property of STYLE_PROPERTIES) {
      if (x.style[property] !== y.style[property]) {
        found.push({
          kind: 'style',
          element,
          property,
          detail: `${x.scope} ${x.key} ${property}: ${x.style[property]} | ${y.style[property]}`,
        });
      }
    }
  }
  return found;
}

export const isKnown = (difference: Difference, known: readonly Known[], state = ''): boolean =>
  known.some(
    entry =>
      entry.kind === difference.kind &&
      (!entry.state || state.startsWith(`${entry.state} @`)) &&
      (!entry.element || entry.element === difference.element) &&
      (!entry.property || entry.property === difference.property)
  );

/**
 * How much of two same-sized screenshots differs, counted in the browser (the repository has no
 * image library).
 *
 * The unit is an 8×8 block compared by its mean colour, not a pixel. The same text is not
 * rasterised identically on every load (glyph-cache state changes its antialiasing), which moves
 * single pixels at glyph edges by a lot and the mean of a block by very little: measured below 12
 * of 255. A focus ring, a missing surface, a different colour or an element a few pixels away
 * changes a block's mean by far more than the 16 used as the threshold.
 */
export interface PixelDifference {
  /** Share of the 8×8 blocks whose mean colour differs, 0 to 1. */
  readonly ratio: number;
  /** How many blocks differ. */
  readonly blocks: number;
  /** Bounding box of the differing blocks, in screenshot pixels: x, y, width, height. */
  readonly box: readonly number[];
}

export async function pixelDifference(page: Page, a: Buffer, b: Buffer): Promise<PixelDifference> {
  return page.evaluate(
    async ([first, second]) => {
      const BLOCK = 8;
      const THRESHOLD = 16;
      const load = async (data: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, canvas.width, canvas.height);
      };
      const [x, y] = [await load(first), await load(second)];
      if (x.width !== y.width || x.height !== y.height) return { ratio: 1, blocks: -1, box: [] };
      let different = 0;
      let total = 0;
      let [left, top, right, bottom] = [x.width, x.height, -1, -1];
      for (let by = 0; by < x.height; by += BLOCK) {
        for (let bx = 0; bx < x.width; bx += BLOCK) {
          total++;
          const sums = [0, 0, 0];
          let count = 0;
          for (let dy = 0; dy < BLOCK && by + dy < x.height; dy++) {
            for (let dx = 0; dx < BLOCK && bx + dx < x.width; dx++) {
              const index = ((by + dy) * x.width + bx + dx) * 4;
              for (let channel = 0; channel < 3; channel++) {
                sums[channel] += x.data[index + channel] - y.data[index + channel];
              }
              count++;
            }
          }
          if (sums.some(sum => Math.abs(sum) / count > THRESHOLD)) {
            different++;
            left = Math.min(left, bx);
            top = Math.min(top, by);
            right = Math.max(right, bx + BLOCK);
            bottom = Math.max(bottom, by + BLOCK);
          }
        }
      }
      return {
        ratio: different / total,
        blocks: different,
        box: different ? [left, top, right - left, bottom - top] : [],
      };
    },
    [a.toString('base64'), b.toString('base64')] as const
  );
}
