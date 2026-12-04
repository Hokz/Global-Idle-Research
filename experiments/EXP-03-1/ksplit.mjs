// EXP-03-1: determinismo por partição — cada política, k=1 contra k=25 e k=300, sha de eventos+estado+RNG.
import { createHash } from 'node:crypto';
const [, , bundle] = process.argv;
const L = await import(bundle);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const F = { p1: false, p2: false, p3: false, ranged: [], range: 1 };
const POL = { P0: null, P1: { ...F, p1: true }, P2: { ...F, p2: true }, 'P1+P2': { ...F, p1: true, p2: true },
  P3: { ...F, p3: true, ranged: 'back', range: 4 }, 'P1+P2+P3': { ...F, p1: true, p2: true, p3: true, ranged: 'back', range: 4 },
  P1d4: { ...F, p1: true, p1d: 4 }, 'P1d4+P2': { ...F, p1: true, p1d: 4, p2: true } };
let cases = 0, bad = 0;
for (const map of L.MAP_NAMES) for (const n of [2, 4]) for (const [name, pol0] of Object.entries(POL)) for (let s = 0; s < 3; s++) {
  const pol = pol0 && { ...pol0, ranged: pol0.ranged === 'back' ? Array.from({ length: n }, (_, i) => i).filter((i) => i >= Math.ceil(n / 2)) : pol0.ranged };
  globalThis.__exp031 = pol ?? undefined;
  const h = [1, 25, 300].map((k) => { const r = L.run(map, n, 20, `ks-${s}`, 300, k); return sha({ e: r.events, s: r.state, rng: r.rng, loot: r.loot, d: r.draws }); });
  cases++; if (new Set(h).size !== 1) { bad++; console.log('DIFF', map, n, name, s, h.join(' ')); }
}
console.log(JSON.stringify({ cases, divergent: bad }));
