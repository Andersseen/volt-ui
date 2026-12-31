#!/usr/bin/env node
/**
 * Draws the landscapes the photo blocks show until you put your own photos in: Hero Rail, Swap Story
 * and Gallery Tabs. Each block gets a `<block>.data.ts` with one SVG per picture, as a data URI, so
 * a copied block needs no download, no CDN and no third-party licence. The drawings are Volt UI's own
 * and ship under the same MIT licence as the rest of the repository.
 *
 *   pnpm generate:scenes
 *   node scripts/generate-scenes.mjs --check       fails if a committed file is out of date
 *   node scripts/generate-scenes.mjs --out <dir>   also writes each picture as an .svg, to look at
 *
 * Everything is drawn from a fixed seed, so the output only changes when this file does.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import prettier from 'prettier';

const W = 1200;
const H = 900;

// ─── A small drawing kit ─────────────────────────────────────────────────────

function random(seed) {
  let state = seed * 7919 + 17;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const r = Math.round;

/** Vertical gradient, painted by the id it returns through `url(#id)`. */
const gradient = (id, colours, extra = "x2='0' y2='1'") =>
  `<linearGradient id='${id}' ${extra}>${colours
    .map((colour, i) => {
      const [value, opacity] = colour.split('/');
      const alpha = opacity ? ` stop-opacity='${opacity}'` : '';
      return `<stop offset='${+(i / (colours.length - 1)).toFixed(2)}' stop-color='${value}'${alpha}/>`;
    })
    .join('')}</linearGradient>`;

const rect = (y, h, fill, extra = '') =>
  `<path fill='${fill}' d='M0 ${r(y)}h${W}v${r(h)}H0z'${extra}/>`;
const circle = (x, y, radius, fill, extra = '') =>
  `<circle cx='${x}' cy='${y}' r='${radius}' fill='${fill}'${extra}/>`;
const path = (d, fill, extra = '') => `<path fill='${fill}' d='${d}'${extra}/>`;
const line = (d, stroke, width, extra = '') =>
  `<path fill='none' stroke='${stroke}' stroke-width='${width}' stroke-linecap='round' d='${d}'${extra}/>`;

/** Heights along the width: straight segments for rock, for the caller to join. */
function profile(y, amp, seed, step, peaks = []) {
  const next = random(seed);
  const points = [];
  // The last point sits a little past the edge when the step does not divide the width.
  for (let x = 0; x < W + step; x += step) {
    let height = y + (next() - 0.5) * amp;
    for (const [px, rise, spread] of peaks) {
      height -= rise * Math.max(0, 1 - Math.abs(x - px) / spread);
    }
    points.push([x, r(height)]);
  }
  return points;
}

const closed = d => `${d}V${H}H0z`;
const jagged = points => `M${points.map(([x, y]) => `${x} ${y}`).join('L')}`;
/** Rolling ground: each point is a control point, each midpoint an anchor. */
function rolling(points) {
  let d = `M0 ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    d += `Q${x} ${y} ${r((x + nx) / 2)} ${r((y + ny) / 2)}`;
  }
  return `${d}L${W} ${points.at(-1)[1]}`;
}

const rock = (fill, ...args) => path(closed(jagged(profile(...args))), fill);
const hills = (fill, ...args) => path(closed(rolling(profile(...args))), fill);

/** The height of a profile at any x, so trees can stand on it. */
function groundAt(points) {
  return x => {
    const i = Math.min(points.length - 2, Math.max(0, Math.floor(x / (points[1][0] || 1))));
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    return ay + ((by - ay) * (x - ax)) / (bx - ax);
  };
}

/** A stand of pines as one path: three stacked skirts each, never two the same size. */
function pines(fill, ground, { from = 0, to = W, gap = 34, size = 80, seed = 1 }) {
  const next = random(seed);
  let d = '';
  for (let x = from; x <= to; x += gap * (0.6 + next() * 0.8)) {
    const h = r(size * (0.6 + next() * 0.7));
    const w = r(h * 0.2);
    const top = r(ground(x) - h + 8);
    const a = r(h * 0.36);
    const b = r(h * 0.32);
    const k = r(w * 0.45);
    d += `M${r(x)} ${top}l${r(w * 0.7)} ${a}h-${k - 2}l${k} ${b}h-${k - 2}l${k} ${h - a - b}h-${
      2 * (r(w * 0.7) + 4)
    }l${k}-${h - a - b}h-${k - 2}l${k}-${b}h-${k - 2}z`;
  }
  return path(d, fill);
}

/** A soft bank of mist or cloud: overlapping ellipses in one blurred group. */
function mist(y, seed, { count = 9, rx = 190, ry = 34, fill = '#fff', opacity = 0.7 } = {}) {
  const next = random(seed);
  let shapes = '';
  for (let i = 0; i < count; i++) {
    shapes += `<ellipse cx='${r((i / (count - 1)) * W + (next() - 0.5) * 90)}' cy='${r(
      y + (next() - 0.5) * ry
    )}' rx='${r(rx * (0.7 + next() * 0.6))}' ry='${r(ry * (0.6 + next() * 0.7))}'/>`;
  }
  return `<g fill='${fill}' opacity='${opacity}' filter='url(#b)'>${shapes}</g>`;
}

/** Short horizontal strokes: light on water. */
function glints(fill, top, bottom, seed, { count = 26, centre = 600, spread = 500 } = {}) {
  const next = random(seed);
  let d = '';
  for (let i = 0; i < count; i++) {
    const depth = i / count;
    const y = r(top + (bottom - top) * depth);
    const x = r(centre + (next() - 0.5) * spread * (0.5 + depth));
    d += `M${x} ${y}h${r(24 + next() * 90 * (0.4 + depth))}`;
  }
  return line(d, fill, 4, " opacity='.55'");
}

const blur =
  "<filter id='b' x='-20%' y='-60%' width='140%' height='220%'><feGaussianBlur stdDeviation='14'/></filter>";
const glow = (x, y, radius, colour) =>
  `<radialGradient id='s'><stop stop-color='${colour}'/><stop offset='1' stop-color='${colour}' stop-opacity='0'/></radialGradient>${circle(x, y, radius, 'url(#s)')}`;

const sky = colours => gradient('k', colours) + rect(0, H, 'url(#k)');
const scene = (...parts) =>
  `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'>${parts.join('')}</svg>`;

/** Snow on a jagged profile: the caps of the highest points, cut with a zigzag. */
function snow(points, fill, above, depth) {
  let d = '';
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    if (y > above || y > points[i - 1][1] || y > points[i + 1][1]) continue;
    const side = ([sx, sy]) => {
      const t = Math.min(1, depth / Math.max(1, sy - y));
      return [r(x + (sx - x) * t), r(y + (sy - y) * t)];
    };
    const [lx, ly] = side(points[i - 1]);
    const [rx, ry] = side(points[i + 1]);
    const w = rx - lx;
    d += `M${x} ${y}L${rx} ${ry}L${r(rx - w * 0.22)} ${r(ry - depth * 0.3)}L${r(rx - w * 0.42)} ${r(
      ry + depth * 0.12
    )}L${r(lx + w * 0.32)} ${r(ly - depth * 0.25)}L${lx} ${ly}z`;
  }
  return path(d, fill);
}

// ─── The pictures ────────────────────────────────────────────────────────────

const cloudSea = () => {
  const far = profile(520, 60, 4, 75, [
    [300, 150, 260],
    [900, 190, 300],
  ]);
  const near = profile(600, 80, 9, 100, [[600, 330, 330]]);
  return scene(
    blur,
    sky(['#27407a', '#7d7fb8', '#f2a88f', '#ffd9a6']),
    glow(880, 330, 330, '#ffe9c2'),
    path(closed(jagged(far)), '#8d86b5'),
    snow(far, '#f6d8d3', 480, 60),
    mist(560, 3, { opacity: 0.75, fill: '#ffe3d3' }),
    path(closed(jagged(near)), '#4b4f86'),
    snow(near, '#fbe9e4', 520, 110),
    mist(660, 5, { ry: 60, opacity: 0.95, fill: '#ffeee2' }),
    mist(760, 8, { ry: 80, opacity: 0.95, fill: '#f3dfe4' }),
    mist(870, 12, { ry: 90, opacity: 1, fill: '#dccfe2' })
  );
};

const boatLake = () => {
  const far = profile(400, 70, 21, 100, [
    [250, 190, 300],
    [820, 240, 330],
  ]);
  const shore = profile(500, 40, 6, 60, [
    [0, 90, 420],
    [1200, 120, 420],
  ]);
  return scene(
    blur,
    sky(['#4f9fd8', '#a9d8ee', '#eaf6f4']),
    mist(170, 14, { count: 6, ry: 26, opacity: 0.8 }),
    path(closed(jagged(far)), '#6d8fa8'),
    snow(far, '#f4fbff', 330, 90),
    path(closed(jagged(shore)), '#2f6a5b'),
    pines('#1f5247', groundAt(shore), { seed: 5, size: 70, gap: 26 }),
    gradient('w', ['#7fdcd2', '#22a6ad', '#0b6f86']),
    rect(520, 380, 'url(#w)'),
    glints('#d9fbf4', 545, 880, 8, { count: 30, centre: 480, spread: 1100 }),
    path('M430 700h190q-14 40-52 40h-90q-36 0-48-40z', '#a8462f'),
    path('M430 700h190l-4 10H434z', '#f0d9b5'),
    path('M508 700q-4-46 18-50t22 50z', '#22314a'),
    circle(526, 636, 15, '#f0c9a0'),
    line('M470 660l120 74', '#6f4a2a', 6),
    path('M440 744h170l-40 14h-90z', '#0a5a70', " opacity='.5'")
  );
};

const seaCliffs = () =>
  scene(
    blur,
    sky(['#8fb3bd', '#cfe0dc', '#f3efe0']),
    gradient('w', ['#9fc3c6', '#4d8790']),
    rect(520, 380, 'url(#w)'),
    glints('#eef7f3', 550, 880, 31, { count: 24, centre: 850, spread: 800 }),
    path('M0 330L90 300 260 318 420 352 520 372 548 470 560 560 0 560z', '#9db8a6'),
    path('M0 330L90 300 260 318 420 352 520 372 500 392 300 356 120 338 0 366z', '#86ad84'),
    mist(520, 21, { count: 7, ry: 40, opacity: 0.85 }),
    path('M0 420L160 392 330 430 520 470 690 520 724 640 700 760 0 760z', '#6d7f72'),
    path(
      'M0 420L160 392 330 430 520 470 690 520 660 548 480 506 300 470 130 440 0 476z',
      '#5a9a5e'
    ),
    line('M210 470l12 150M390 500l-8 160M560 540l10 150', '#55675d', 7, " opacity='.6'"),
    mist(700, 17, { count: 7, rx: 220, ry: 46, opacity: 0.8 }),
    path('M0 640L200 600 420 650 610 720 760 830 770 900H0z', '#3f7a48'),
    path('M0 740L230 700 450 760 640 900H0z', '#2e6239'),
    line(
      'M820 260q16-16 32 0q16-16 32 0M930 310q12-12 24 0q12-12 24 0M760 200q10-10 20 0q10-10 20 0',
      '#40565c',
      5
    )
  );

const valleyLake = () => {
  const far = profile(330, 80, 33, 100, [[600, 150, 420]]);
  const left = [
    [0, 260],
    [200, 360],
    [420, 500],
    [560, 590],
    [1200, 640],
  ];
  const right = [
    [0, 640],
    [640, 590],
    [800, 480],
    [1000, 340],
    [1200, 240],
  ];
  return scene(
    blur,
    sky(['#6aa5cf', '#c3dfe6', '#f8ecd0']),
    path(closed(jagged(far)), '#8aa4b5'),
    snow(far, '#f7fbfb', 300, 60),
    mist(430, 6, { ry: 30, opacity: 0.7 }),
    gradient('w', ['#cfe8e6', '#6fb1bd', '#2f7f92']),
    rect(560, 340, 'url(#w)'),
    path(`${jagged(left.slice(0, 4))}L0 640z`, '#3d6f58'),
    path('M1200 240L1000 340 800 480 640 590 1200 660z', '#356450'),
    pines('#24513f', x => groundPolyline(left, x) + 30, { to: 500, seed: 3, size: 105, gap: 24 }),
    pines('#1c4536', x => groundPolyline(right, x) + 34, {
      from: 700,
      seed: 7,
      size: 110,
      gap: 24,
    }),
    glints('#f4fffb', 600, 880, 12, { count: 24, centre: 540, spread: 700 }),
    path('M0 820Q240 770 520 850T1200 830V900H0z', '#1b4033'),
    pines('#143328', () => 880, { seed: 14, size: 190, gap: 70, to: 330 }),
    pines('#143328', () => 890, { seed: 18, size: 210, gap: 70, from: 900 })
  );
};

function groundPolyline(points, x) {
  const i = Math.max(
    1,
    points.findIndex(([px]) => px >= x)
  );
  const [ax, ay] = points[i - 1];
  const [bx, by] = points[i];
  return ay + ((by - ay) * (x - ax)) / (bx - ax);
}

const ridgeHiker = () =>
  scene(
    blur,
    sky(['#4a86c0', '#a8cfe0', '#fbe6bd']),
    glow(300, 250, 260, '#fff6d8'),
    rock('#8fb0b8', 420, 60, 41, 100, [
      [260, 110, 300],
      [1000, 130, 320],
    ]),
    hills('#7fae86', 530, 90, 12, 150),
    mist(590, 9, { ry: 28, opacity: 0.55 }),
    hills('#5d9a62', 620, 80, 15, 170),
    line('M420 900Q470 800 380 740T440 640', '#cfe4c4', 12, " opacity='.8'"),
    hills('#46824f', 740, 70, 19, 200),
    path('M1200 520L1010 545 900 560 800 600 690 660 600 760 480 900H1200z', '#4a4f45'),
    path('M1200 520L1010 545 900 560 800 600 690 660 760 650 900 610 1200 590z', '#737a62'),
    path('M832 588l12-52 14 2 6 46h-10l-6-34-8 36z', '#22314a'),
    path('M836 540q-4-44 16-46t20 46z', '#d2502f'),
    path('M834 500q-16 4-14 34l12 4z', '#2f5d50'),
    circle(853, 480, 13, '#e9c09a'),
    path('M838 476q14-20 30 0z', '#f0b23c'),
    line('M872 520l24 76', '#3a2c20', 4)
  );

const graniteWall = () => {
  const meadow = profile(690, 26, 5, 120);
  return scene(
    blur,
    sky(['#5f9fd6', '#b9dcee', '#f1f3e2']),
    rock('#9fb3c0', 470, 60, 11, 90),
    path(
      'M380 700L410 380 450 250 520 190 640 150 760 160 850 200 910 330 960 420 1040 700z',
      '#8d9097'
    ),
    path('M640 150L760 160 850 200 910 330 960 420 1040 700H800L770 420 700 260z', '#6d7079'),
    path('M380 700L410 380 450 250 520 190 560 300 540 470 600 700z', '#b0b2b4'),
    line(
      'M620 200l-14 180 26 140-18 150M720 230l22 190-10 160M480 270l-12 200M850 260l24 170 16 180',
      '#5b5e68',
      6,
      " opacity='.55'"
    ),
    path('M640 150L760 160 850 200 800 214 700 190 560 206 520 190z', '#dfe3e6'),
    pines('#2c5b45', () => 700, { seed: 8, size: 120, gap: 26 }),
    path(closed(rolling(meadow)), '#8fbf62'),
    hills('#6fa84e', 770, 40, 23, 160),
    pines('#1e4634', () => 850, { seed: 26, size: 260, gap: 64, to: 250 }),
    pines('#1e4634', () => 870, { seed: 29, size: 240, gap: 70, from: 990 }),
    line('M560 900Q600 830 540 800T600 740', '#cfe9ee', 14, " opacity='.9'")
  );
};

const desertRoad = () => {
  const red = profile(430, 60, 47, 80, [
    [300, 100, 260],
    [820, 150, 300],
  ]);
  return scene(
    blur,
    sky(['#3f8fc7', '#a9d3dd', '#fbdcae']),
    rock('#d99a80', 420, 50, 13, 100),
    path(closed(jagged(red)), '#b4482f'),
    path(`${jagged(red.map(([x, y]) => [x, y + 46]))}V520H0z`, '#8f3526'),
    gradient('g', ['#e7a765', '#c97d42']),
    rect(500, 400, 'url(#g)'),
    path('M590 500h20L900 900H300z', '#4a4650'),
    path('M590 500h3L330 900h-30zM607 500h3l290 400h-30z', '#f3e3c8'),
    path(
      'M598 512h4l2 26h-8zM596 560h8l3 42h-14zM592 632h16l5 62h-26zM586 736h28l8 100h-44z',
      '#f7c948'
    ),
    line(
      'M130 700v-70m0 40q-24 0-24-28m24 40q22 0 22-30M1040 640v-54m0 32q-18 0-18-22m18 30q17 0 17-24',
      '#476b3e',
      14
    ),
    path(
      'M200 780q40-34 90 0zM960 800q50-40 110 0zM60 600q24-20 50 0zM880 590q18-16 40 0z',
      '#8c7a3c'
    )
  );
};

const stoneCircle = () => {
  const stones = [
    [330, 640, 40, 110],
    [420, 610, 32, 90],
    [520, 598, 30, 84],
    [640, 598, 30, 92],
    [750, 612, 34, 88],
    [850, 645, 42, 118],
    [400, 740, 52, 130],
    [780, 748, 54, 124],
  ];
  const stone = ([x, y, w, h], i) =>
    `M${x - w / 2} ${y}l${i % 2 ? 4 : 8}-${h - 10} ${r(w * 0.4)}-${i % 3 ? 10 : 16} ${r(w * 0.42)} 14 4 ${h - 4}z`;
  return scene(
    blur,
    sky(['#4a4c86', '#c4708a', '#f6a56a', '#ffdc9a']),
    glow(600, 430, 300, '#fff0b8'),
    circle(600, 430, 46, '#fff6d2'),
    hills('#8a6f8c', 480, 80, 16, 150),
    hills('#6d7f63', 540, 60, 24, 170),
    hills('#4f7a4a', 600, 30, 28, 200),
    path('M250 690a350 90 0 1 0 700 0a350 90 0 1 0-700 0', '#6a9552'),
    path(
      stones
        .map(
          ([x, y, w, h]) => `M${x - w / 2} ${y}h${w}l${r((x - 600) * 0.35)} ${r(h * 0.55)}h-${w}z`
        )
        .join(''),
      '#36592f',
      " opacity='.55'"
    ),
    path(stones.map(stone).join(''), '#474459'),
    path(
      stones
        .map(
          ([x, y, w, h], i) =>
            `M${x + (x < 600 ? w / 2 - 12 : -w / 2 + 6)} ${y - 4}l0-${h - 24}h7l1 ${h - 24}z`
        )
        .join(''),
      '#f3b27a',
      " opacity='.75'"
    ),
    hills('#2f5432', 850, 40, 35, 150)
  );
};

const grassland = () => {
  const next = random(77);
  let blades = '';
  let light = '';
  for (let i = 0; i < 90; i++) {
    const x = r(next() * W);
    const h = r(50 + next() * 110);
    const lean = r((next() - 0.3) * 50);
    const stroke = `M${x} 900q0-${r(h * 0.6)} ${lean}-${h}`;
    if (i % 3) blades += stroke;
    else light += stroke;
  }
  return scene(
    blur,
    sky(['#5a6aa0', '#d99a94', '#ffc878']),
    glow(420, 470, 360, '#fff0c0'),
    circle(420, 480, 38, '#fffbe6'),
    hills('#a98a78', 540, 40, 38, 200),
    hills('#c99a4e', 610, 40, 42, 220),
    path('M870 610q-60-4-62-54t44-56q14-44 62-36t52 46q36 16 20 60t-74 40z', '#5b4a36'),
    path('M902 600h16l6 60h-28z', '#46382a'),
    hills('#b57f35', 690, 50, 44, 180),
    hills('#8f5f2a', 780, 50, 46, 160),
    line(blades, '#5d3d1f', 5),
    line(light, '#f0bc62', 4)
  );
};

const waterfall = () =>
  scene(
    blur,
    sky(['#cfe6e2', '#9cc4b8']),
    path('M0 0H470L500 180 460 330 490 520 440 700 480 900H0z', '#3d5a4c'),
    path('M1200 0H730L700 160 745 340 715 540 760 720 730 900H1200z', '#32503f'),
    path('M470 0H730L700 160 720 300H480L500 180z', '#dff0ea'),
    path('M500 120Q600 90 700 120V300H500z', '#5f8a6c'),
    gradient('f', ['#ffffff', '#d3ecf0', '#f4fbfb']),
    path('M556 130Q600 118 644 130L662 690H540z', 'url(#f)'),
    line('M576 150l-8 520M600 146v540M626 150l10 520', '#a8d3dc', 7, " opacity='.7'"),
    path('M0 0H380Q440 120 360 190T330 380Q260 420 200 340T0 420z', '#4f8a4d'),
    path('M1200 0H830Q770 110 850 200T880 390Q960 430 1010 330T1200 400z', '#46804a'),
    path('M0 520Q160 470 260 560T430 700L470 900H0z', '#5c9a50'),
    path('M1200 500Q1040 460 950 560T780 710L740 900H1200z', '#528f4c'),
    gradient('w', ['#bfe6e4', '#3f8f96']),
    path('M400 720Q600 670 800 720L880 900H320z', 'url(#w)'),
    `<g fill='#fff' opacity='.9' filter='url(#b)'><ellipse cx='600' cy='700' rx='130' ry='36'/></g>`,
    glints('#f2fffd', 760, 890, 7, { count: 12, centre: 580, spread: 300 }),
    path('M330 860q50-70 120-10l20 50H320zM760 850q60-60 120 10l10 40H750z', '#2b4236')
  );

const openWater = () =>
  scene(
    sky(['#1f3b68', '#6f86b4', '#f3b6a0', '#ffe2b0', '#ffe2b0', '#ffe2b0']),
    glow(620, 430, 300, '#fff3cf'),
    circle(620, 440, 44, '#fffdf0'),
    gradient('w', ['#f1b79c', '#5c7ba6', '#1d3a63', '#122746']),
    rect(450, 450, 'url(#w)'),
    path('M590 450h60l60 450H530z', '#ffe9bd', " opacity='.28'"),
    glints('#fff2cf', 462, 880, 19, { count: 44, centre: 590, spread: 330 }),
    glints('#8fb0d6', 520, 890, 27, { count: 34, centre: 520, spread: 1700 }),
    path(
      'M0 640Q150 610 300 640T600 640 900 640 1200 640V664Q1050 634 900 664T600 664 300 664 0 664z',
      '#24466f',
      " opacity='.5'"
    ),
    path(
      'M0 770Q200 726 400 770T800 770 1200 770V806Q1000 762 800 806T400 806 0 806z',
      '#0f2340',
      " opacity='.6'"
    )
  );

const rockyShore = () =>
  scene(
    blur,
    sky(['#5b4b8c', '#d5709a', '#ff9f9a', '#ffd3b0']),
    glow(760, 470, 320, '#ffe5c4'),
    circle(760, 490, 50, '#fff3dc'),
    mist(210, 8, { count: 6, rx: 170, ry: 18, fill: '#ffc0c4', opacity: 0.7 }),
    mist(300, 13, { count: 5, rx: 210, ry: 14, fill: '#ffd9c8', opacity: 0.6 }),
    gradient('w', ['#f7a6a0', '#a8648f', '#4c3f74']),
    rect(520, 380, 'url(#w)'),
    glints('#ffe3cf', 535, 860, 23, { count: 32, centre: 720, spread: 360 }),
    path('M0 470L120 450 210 490 330 500 380 530H0z', '#5d4676'),
    path(
      'M0 700L90 640 180 660 260 620 360 690 470 700 520 760 640 790 700 860 760 900H0z',
      '#2d2747'
    ),
    path('M90 640L180 660 260 620 360 690 300 690 200 700 110 680z', '#7a5a86'),
    path('M900 900L960 820 1040 800 1100 740 1200 760V900z', '#2d2747'),
    path('M960 820L1040 800 1100 740 1140 760 1060 830z', '#7a5a86'),
    line(
      'M530 770q50 10 110 24M880 880q30-30 70-50M690 868q40 14 90 10',
      '#ffe9e2',
      8,
      " opacity='.8'"
    )
  );

const canyonRiver = () =>
  scene(
    blur,
    sky(['#8d99a6', '#bcc5cb', '#dcdfdd']),
    mist(140, 5, { count: 7, ry: 50, fill: '#77838f', opacity: 0.55 }),
    path('M0 330H260L300 380 520 390 560 470H700L740 400 960 380 1000 320H1200V900H0z', '#a98a78'),
    path('M0 330H260L300 380 330 520 420 640 380 900H0z', '#8a6656'),
    path('M1200 320H1000L960 380 930 520 820 640 900 900H1200z', '#7a5849'),
    line(
      'M0 420h296M0 500h320M0 590h380M0 690h410M1200 410H956M1200 490H934M1200 580H870M1200 680H836',
      '#5d4238',
      9,
      " opacity='.5'"
    ),
    path(
      'M560 470H700Q690 540 760 600T720 740Q700 820 860 900H400Q520 820 520 720T600 580Q640 530 560 470z',
      '#5f97a3'
    ),
    path(
      'M600 480h60Q650 550 700 610T660 750Q640 830 720 900H560Q600 820 590 730T650 590Q670 540 600 480z',
      '#a9d0d3',
      " opacity='.6'"
    ),
    path('M0 330H260L300 380H0zM1200 320H1000L960 380H1200z', '#7f8a62'),
    path('M0 800Q160 770 300 830T420 900H0zM1200 790Q1040 770 930 840T880 900H1200z', '#5c4034')
  );

const trunks = (xs, fill, top, bottom, width) =>
  path(
    xs
      .map(
        (x, i) =>
          `M${x} ${top}h${width}l${4 + (i % 3) * 3} ${bottom - top}h-${width + 10 + (i % 3) * 4}z`
      )
      .join(''),
    fill
  );

const forestPath = () =>
  scene(
    blur,
    sky(['#dcebb0', '#f7f3c4', '#a9c77a']),
    glow(600, 380, 420, '#fffbe0'),
    trunks([90, 210, 330, 440, 730, 850, 960, 1090], '#9db57a', 0, 640, 26),
    trunks([150, 300, 800, 930], '#6f8a55', 0, 690, 40),
    path('M0 620Q300 580 560 630H640Q900 580 1200 620V900H0z', '#6f9a4a'),
    path('M578 620h44Q640 700 720 760T960 900H240Q420 820 500 760T578 620z', '#e9d9a0'),
    path('M590 640h20l70 120H510zM470 800h300l60 40H400z', '#fff6d0', " opacity='.7'"),
    trunks([20, 1080], '#3d4f33', 0, 820, 84),
    trunks([240, 890], '#4c6140', 0, 740, 56),
    path('M0 0H1200V120Q1080 210 960 130T720 120 480 130 240 150 0 190z', '#5f8f45'),
    path('M0 0H1200V60Q1060 150 900 70T600 60 300 80 0 110z', '#3f6f38'),
    path('M420 0L250 700h110L520 0zM700 0L760 640h90L790 0z', '#fffbd6', " opacity='.28'"),
    path('M0 780Q120 730 240 800T330 900H0zM1200 770Q1080 740 960 810T880 900H1200z', '#3f6b36')
  );

const fogPines = () =>
  scene(
    blur,
    sky(['#c5d0d4', '#dfe5e4', '#eef0ea']),
    pines('#b2c1c3', () => 420, { seed: 51, size: 170, gap: 34 }),
    mist(430, 5, { ry: 44, fill: '#e6ebea', opacity: 0.95 }),
    pines('#86a09f', () => 580, { seed: 53, size: 220, gap: 44 }),
    mist(590, 9, { ry: 50, fill: '#dfe6e4', opacity: 0.95 }),
    pines('#4f716c', () => 740, { seed: 57, size: 260, gap: 56 }),
    mist(760, 15, { ry: 50, fill: '#d3dddb', opacity: 0.9 }),
    pines('#25433f', () => 910, { seed: 59, size: 280, gap: 74 }),
    mist(900, 18, { ry: 26, fill: '#c3d0ce', opacity: 0.7 })
  );

const duskPeaks = () => {
  const far = profile(470, 90, 63, 80, [
    [350, 170, 280],
    [860, 230, 300],
  ]);
  const near = profile(600, 40, 66, 100, [
    [0, 80, 400],
    [1200, 90, 400],
  ]);
  return scene(
    blur,
    sky(['#141c44', '#40408a', '#b4648f', '#f3a277']),
    path(
      'M160 120h5v5h-5zM330 70h4v4h-4zM470 180h5v5h-5zM690 90h4v4h-4zM820 160h5v5h-5zM1010 60h4v4h-4zM1090 190h5v5h-5zM560 60h4v4h-4z',
      '#fff',
      " opacity='.85'"
    ),
    path('M960 130a44 44 0 1 0 34 62a36 36 0 0 1-34-62z', '#ffeccb'),
    path(closed(jagged(far)), '#5a4a86'),
    snow(far, '#e9a8b0', 420, 80),
    mist(590, 7, { ry: 26, fill: '#d98aa0', opacity: 0.5 }),
    path(closed(jagged(near)), '#2b2c5c'),
    pines('#1d2049', groundAt(near), { seed: 68, size: 110, gap: 28 }),
    pines('#10132f', () => 900, { seed: 71, size: 260, gap: 60 })
  );
};

const footbridge = () => {
  let planks = '';
  for (let i = 0; i < 13; i++) {
    const t = (i / 13) ** 1.7;
    const y = r(520 + t * 380);
    const half = r(34 + t * 250);
    planks += `M${600 - half} ${y}h${half * 2}`;
  }
  return scene(
    blur,
    sky(['#d3e8b4', '#8fbb7c', '#3f7350']),
    glow(600, 330, 340, '#fbffdf'),
    trunks([120, 270, 420, 760, 900, 1040], '#6d9a66', 0, 640, 32),
    path('M0 0H1200V170Q1050 280 930 170T690 150 450 170 210 190 0 260z', '#3f7a48'),
    path('M0 480Q250 420 480 520L540 900H0zM1200 470Q950 420 720 520L660 900H1200z', '#2f6240'),
    path('M566 520h68L850 900H350z', '#8a5a36'),
    line(planks, '#5d3a22', 7),
    line(
      'M566 520V430M634 520V430M520 600V470M680 600V470M440 740V540M760 740V540M352 900V640M848 900V640',
      '#4b2f1c',
      13
    ),
    line('M566 432Q500 470 440 540T340 660M634 432Q700 470 760 540T860 660', '#c79a63', 9),
    path(
      'M0 560Q90 520 150 600T250 720Q300 800 260 900H0zM1200 550Q1110 520 1050 610T950 730Q900 810 940 900H1200z',
      '#23502f'
    ),
    line(
      'M60 900Q90 760 210 700M20 860Q40 700 150 640M1140 900Q1110 760 990 700M1180 860Q1160 700 1050 640',
      '#5da05a',
      12
    )
  );
};

const canopy = () => {
  const next = random(83);
  const tones = ['#1d4a38', '#28604a', '#34745a', '#4b8f69'];
  const trees = tones.map(() => '');
  let light = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 11; col++) {
      const x = r(col * 120 + (row % 2) * 60 + (next() - 0.5) * 46);
      const y = r(row * 122 + 20 + (next() - 0.5) * 44);
      if (Math.abs(x - 560 - Math.sin(y / 190) * 150) < 74) continue;
      const size = r(58 + next() * 30);
      const inner = r(size * 0.62);
      let d = '';
      for (let i = 0; i < 16; i++) {
        const radius = i % 2 ? inner : size;
        const angle = (i / 16) * Math.PI * 2 + row;
        d += `${i ? 'L' : 'M'}${r(x + Math.cos(angle) * radius)} ${r(y + Math.sin(angle) * radius)}`;
      }
      trees[Math.floor(next() * tones.length)] += `${d}z`;
      light += `M${x} ${y}l-${r(size * 0.5)}-${r(size * 0.3)}M${x} ${y}l-${r(size * 0.15)}-${r(size * 0.55)}`;
    }
  }
  return scene(
    rect(0, H, '#15382b'),
    line('M556 -20Q700 160 700 300T560 600 440 920', '#c9b487', 34),
    line('M556 -20Q700 160 700 300T560 600 440 920', '#e6d6ae', 12),
    ...trees.map((d, i) => path(d, tones[i])),
    line(light, '#8fc79a', 5, " opacity='.45'"),
    path('M634 380h34v64h-34z', '#d8573a'),
    path('M638 388h26v14h-26z', '#cfe6ee')
  );
};

const snowRidge = () => {
  const ridge = profile(560, 70, 90, 90, [[540, 340, 420]]);
  return scene(
    blur,
    sky(['#2f6fb5', '#7fb4dd', '#dcebf2']),
    rock('#9fbcd4', 520, 60, 92, 100, [[1050, 110, 260]]),
    path(closed(jagged(ridge)), '#f3f8fb'),
    path(
      `M540 ${ridge[6][1]}L630 ${ridge[7][1]} 720 ${ridge[8][1]} 810 ${ridge[9][1]} 900 ${ridge[10][1]} 1200 720V900H470L560 640 500 480z`,
      '#a9c3da'
    ),
    line(
      'M430 420l-50 120 30 80M330 520l-40 90M620 420l50 110-20 90M760 520l40 90',
      '#6f8fae',
      9,
      " opacity='.7'"
    ),
    mist(670, 11, { ry: 50, opacity: 0.95 }),
    mist(760, 13, { ry: 70, opacity: 1, fill: '#f4f8fb' }),
    mist(870, 16, { ry: 90, opacity: 1, fill: '#e3edf4' })
  );
};

const jetty = () => {
  const shore = profile(450, 26, 95, 80);
  let planks = '';
  for (let i = 0; i < 15; i++) {
    const t = (i / 15) ** 1.6;
    planks += `M${r(570 - t * 200)} ${r(560 + t * 340)}h${r(60 + t * 400)}`;
  }
  return scene(
    blur,
    sky(['#6f9fc0', '#c9dfe0', '#f9e8c8']),
    hills('#8fb0b0', 380, 90, 94, 170),
    path(closed(jagged(shore)), '#3f6f5a'),
    pines('#28513f', groundAt(shore), { seed: 96, size: 100, gap: 26 }),
    gradient('w', ['#9cc4b8', '#5a97a0', '#25606f']),
    rect(470, 430, 'url(#w)'),
    path('M0 470H1200V500Q900 540 600 506T0 520z', '#2f5f50', " opacity='.45'"),
    glints('#f0fbf4', 530, 880, 33, { count: 26, centre: 520, spread: 1300 }),
    line('M560 600v60M650 600v60M470 720v90M720 720v90', '#33251a', 14),
    path('M570 560h60L820 900H380z', '#a77b4f'),
    line(planks, '#76512f', 5),
    path('M540 540h120v24H540z', '#8d6339')
  );
};

/** Which picture each block shows, under the name its component reads. */
const BLOCKS = {
  'hero-rail': { cloudSea, boatLake, seaCliffs, valleyLake, ridgeHiker },
  'swap-story': { footbridge, canopy, snowRidge, jetty },
  'gallery-tabs': {
    graniteWall,
    desertRoad,
    stoneCircle,
    grassland,
    waterfall,
    openWater,
    rockyShore,
    canyonRiver,
    forestPath,
    fogPines,
    duskPeaks,
  },
};

const dataUri = svg =>
  `data:image/svg+xml,${svg.replace(/[%#<>]/g, c => encodeURIComponent(c)).replace(/\s+/g, ' ')}`;

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
if (out) mkdirSync(out, { recursive: true });

for (const [block, pictures] of Object.entries(BLOCKS)) {
  const file = join('apps/recipes/src/app/blocks', block, `${block}.data.ts`);
  const name = `${block.replace(/-/g, '_').toUpperCase()}_SCENES`;
  const entries = Object.entries(pictures).map(([key, draw]) => {
    const svg = draw();
    if (out) writeFileSync(join(out, `${block}--${key}.svg`), svg);
    return `  ${key}: ${JSON.stringify(dataUri(svg))},`;
  });
  const source = `// Placeholder pictures, drawn for Volt UI and MIT licensed like the block. Replace them with your own:
// point each \`src\` in the component at your files ('/photos/lake.jpg') and delete this one.
// Generated by scripts/generate-scenes.mjs. Do not edit.
export const ${name} = {
${entries.join('\n')}
} as const;
`;
  const options = await prettier.resolveConfig(file);
  const text = await prettier.format(source, { ...options, filepath: file });
  if (process.argv.includes('--check')) {
    if (existsSync(file) && readFileSync(file, 'utf8') === text) continue;
    console.error(`✗ ${file} is out of date`);
    process.exitCode = 1;
    continue;
  }
  writeFileSync(file, text);
  console.log(`${file}: ${entries.length} pictures, ${r(source.length / 1024)} KB`);
}
