// Which objects the ng-primitives toast keeps in a production build, and what holds them.
//   node specs/v2/evidence/plan-21/toast-heap/retainers.mjs <origin of an UNMINIFIED toast-heap build> [engine]
// Takes a snapshot after 10 and after 70 cycles, prints the constructors whose count grew by a
// multiple of the cycles, then the shortest retaining path of one instance of the top grower.
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:5212';
const engine = process.argv[3] ?? 'ng-primitives';
const browser = await chromium.launch();
const page = await browser.newPage();
const cdp = await page.context().newCDPSession(page);
await page.goto(`${base}/toast-heap.html#${engine}`);
const button = page.getByTestId('cycle');
await button.waitFor();
let done = 0;
const run = async n => {
  for (let i = 0; i < n; i++) {
    await button.click();
    done++;
    await page.waitForFunction(c => document.body.dataset.cycles === String(c), done);
    await page.waitForFunction(() => document.querySelectorAll('volt-toast').length === 0);
  }
};
const snapshot = async () => {
  await cdp.send('HeapProfiler.collectGarbage');
  const chunks = [];
  const onChunk = e => chunks.push(e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', onChunk);
  await cdp.send('HeapProfiler.takeHeapSnapshot', {});
  cdp.off('HeapProfiler.addHeapSnapshotChunk', onChunk);
  return parse(JSON.parse(chunks.join('')));
};
function parse(s) {
  const m = s.snapshot.meta;
  const nf = m.node_fields.length;
  const ef = m.edge_fields.length;
  const N = s.nodes.length / nf;
  const ec = m.node_fields.indexOf('edge_count');
  const name = i => s.strings[s.nodes[i * nf + 1]];
  const type = i => m.node_types[0][s.nodes[i * nf]];
  const firstEdge = new Uint32Array(N + 1);
  for (let i = 0; i < N; i++) firstEdge[i + 1] = firstEdge[i] + s.nodes[i * nf + ec];
  return { s, m, nf, ef, N, name, type, firstEdge };
}
const counts = h => {
  const c = new Map();
  for (let i = 0; i < h.N; i++) {
    const t = h.type(i);
    if (t !== 'object' && t !== 'closure' && t !== 'native') continue;
    const k = `${t}:${h.name(i)}`;
    c.set(k, (c.get(k) ?? 0) + 1);
  }
  return c;
};
await run(10);
const a = counts(await snapshot());
await run(60);
const h = await snapshot();
const b = counts(h);
const grown = [...b]
  .map(([k, v]) => [k, v - (a.get(k) ?? 0)])
  .filter(([, d]) => d >= 60)
  .sort((x, y) => y[1] - x[1]);
console.log('grew by >= 60 over 60 cycles:');
for (const [k, d] of grown.slice(0, 25)) console.log(`  +${d}  ${k}`);
const target = process.argv[4] ?? grown.find(([k]) => k.startsWith('object:') && !/^object:(Object|Array|system)/.test(k))?.[0];
console.log('\ntarget', target);
const rev = Array.from({ length: h.N }, () => []);
for (let i = 0; i < h.N; i++)
  for (let e = h.firstEdge[i]; e < h.firstEdge[i + 1]; e++) {
    const et = h.m.edge_types[0][h.s.edges[e * h.ef]];
    if (et === 'weak') continue;
    const to = h.s.edges[e * h.ef + 2] / h.nf;
    const en = et === 'element' || et === 'hidden' ? h.s.edges[e * h.ef + 1] : h.s.strings[h.s.edges[e * h.ef + 1]];
    rev[to].push([i, `${et}:${en}`]);
  }
const instances = [];
for (let i = 0; i < h.N; i++) if (`${h.type(i)}:${h.name(i)}` === target) instances.push(i);
for (const t of instances.slice(-2)) {
  const prev = new Map([[t, null]]);
  const q = [t];
  let found = null;
  while (q.length && found === null) {
    const x = q.shift();
    for (const [p, en] of rev[x]) {
      if (prev.has(p)) continue;
      prev.set(p, [x, en]);
      if (p === 0) { found = p; break; }
      q.push(p);
    }
  }
  const out = [];
  let cur = found;
  while (cur !== null && cur !== undefined && prev.get(cur)) {
    const [x, en] = prev.get(cur);
    out.push(`${h.type(cur)}:${h.name(cur).slice(0, 70)} --${en}-->`);
    cur = x;
  }
  out.push(`${h.type(t)}:${h.name(t)}`);
  console.log(out.join('\n  '));
  console.log('-----');
}
await browser.close();
