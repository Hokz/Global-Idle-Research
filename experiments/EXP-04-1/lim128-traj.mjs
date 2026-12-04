// EXP-04-1: com heap, C e C-lim128 seguem a mesma trajetória no cenário do D-4 (4 perfis × 3 sementes do cost2,
// 5 janelas de 90 ticks; sha de eventos e estado). Uso: node lim128-traj.mjs <d13-labheap.bundle.mjs> <saida.json>
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out] = process.argv;
const M = await import(bundle);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const h = (x) => createHash('sha256').update(JSON.stringify(x, rep)).digest('hex').slice(0, 16);
const C = { p1: true, p1d: 4, p2: true, p3: false, ranged: [], range: 1 };
const res = { same: [0, 0], mismatches: [] };
for (const prof of ['authored', 'worst', 'ct1000', 'ct1000c100']) for (const seed of ['exp-02-2', 's1', 's2']) {
  const run = (pol) => { globalThis.__exp031 = pol; const sc = M.scenario(prof, 4, 20, true, seed); let st = sc.state, r = null, l = null, acts; const hs = [];
    for (let w = 0; w < 5; w++) { const x = M.advance(sc, st, r, l, 90, acts); st = x.state; r = x.rng; l = x.loot; acts = x.actors; hs.push(h({ e: x.step.events, st })); } return h(hs); };
  const a = run(C), b = run({ ...C, p1lim: 128 }); res.same[1]++; if (a === b) res.same[0]++; else res.mismatches.push([prof, seed]);
}
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
