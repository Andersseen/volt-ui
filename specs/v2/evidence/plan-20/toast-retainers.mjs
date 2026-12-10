// Plan 20, workstream G: why the ng-primitives toast scenario keeps heap in the dev server.
// Runs 30 show-three/dismiss-all cycles against `two-engine.html` on port 5185 (see stress.mjs),
// takes a heap snapshot and prints the shortest retaining path of two `VoltToastMessage` instances.
//   node specs/v2/evidence/plan-20/toast-retainers.mjs [ng-primitives|quartz] [ClassName]
import { chromium } from '@playwright/test';
const engine = process.argv[2] ?? 'ng-primitives';
const target = process.argv[3] ?? 'VoltToastMessage';
const browser = await chromium.launch();
const page = await browser.newPage();
const cdp = await page.context().newCDPSession(page);
await page.goto(`http://127.0.0.1:5185/two-engine.html?placement=top-end#${engine}/toast`);
await page.getByTestId('show-three').waitFor();
await page.mouse.move(0, 0);
for (let i = 0; i < 30; i++) {
  await page.getByTestId('show-three').click();
  await page.locator('volt-toast').nth(2).waitFor({ state: 'visible' });
  await page.getByTestId('dismiss-all').click();
  await page.locator('volt-toast').first().waitFor({ state: 'detached' });
}
await cdp.send('HeapProfiler.collectGarbage');
const chunks = [];
cdp.on('HeapProfiler.addHeapSnapshotChunk', e => chunks.push(e.chunk));
await cdp.send('HeapProfiler.takeHeapSnapshot', {});
await browser.close();
const s = JSON.parse(chunks.join(''));
const m = s.snapshot.meta,
  nf = m.node_fields.length,
  ef = m.edge_fields.length;
const nTypes = m.node_types[0],
  eTypes = m.edge_types[0];
const N = s.nodes.length / nf;
const name = i => s.strings[s.nodes[i * nf + 1]],
  type = i => nTypes[s.nodes[i * nf]];
const ec = m.node_fields.indexOf('edge_count');
const firstEdge = new Uint32Array(N + 1);
for (let i = 0; i < N; i++) firstEdge[i + 1] = firstEdge[i] + s.nodes[i * nf + ec];
const rev = Array.from({ length: N }, () => []);
for (let i = 0; i < N; i++)
  for (let e = firstEdge[i]; e < firstEdge[i + 1]; e++) {
    const et = eTypes[s.edges[e * ef]],
      to = s.edges[e * ef + 2] / nf;
    if (et === 'weak') continue;
    const en =
      et === 'element' || et === 'hidden' ? s.edges[e * ef + 1] : s.strings[s.edges[e * ef + 1]];
    rev[to].push([i, `${et}:${en}`]);
  }
const targets = [];
for (let i = 0; i < N; i++) if (type(i) === 'object' && name(i) === target) targets.push(i);
console.log('instances of', target, targets.length);
// BFS from target to root (node 0)
for (const t of targets.slice(0, 2)) {
  const prev = new Map([[t, null]]);
  const q = [t];
  let found = null;
  while (q.length && !found) {
    const x = q.shift();
    for (const [p, en] of rev[x]) {
      if (prev.has(p)) continue;
      prev.set(p, [x, en]);
      if (p === 0) {
        found = p;
        break;
      }
      q.push(p);
    }
  }
  let cur = found,
    out = [];
  while (cur !== null && cur !== undefined && prev.get(cur)) {
    const [x, en] = prev.get(cur);
    out.push(`${type(cur)}:${name(cur).slice(0, 60)} --${en}-->`);
    cur = x;
  }
  out.push(`${type(t)}:${name(t)}`);
  console.log(out.join('\n  '));
  console.log('-----');
}
