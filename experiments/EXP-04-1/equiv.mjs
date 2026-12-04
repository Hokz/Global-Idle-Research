// EXP-04-1: (1) motor do laboratório com as flags desligadas = motor base (todos os mapas, party 2 e 4, 3 sementes,
// 300 ticks, sha completo); (2) partição: com C e C-lim64 ligados, k=1 = k=25 = k=300.
// Uso: node equiv.mjs <base.bundle.mjs> <lab.bundle.mjs> <saida.json>
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , baseB, labB, out] = process.argv;
const B = await import(baseB); const L = await import(labB);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (r) => createHash('sha256').update(JSON.stringify({ e: r.events, s: r.state, rng: r.rng, loot: r.loot, d: r.draws }, rep)).digest('hex').slice(0, 16);
const C = { p1: true, p1d: 4, p2: true, p3: false, ranged: [], range: 1 };
const res = { offEqualsBase: [0, 0], ksplit: [0, 0], mismatches: [] };
for (const map of L.MAP_NAMES) for (const n of [2, 4]) for (let si = 0; si < 3; si++) {
  const seed = `eq041-${si}`;
  globalThis.__exp031 = undefined;
  const b = sha(B.run(map, n, 20, seed, 300, 1)), l = sha(L.run(map, n, 20, seed, 300, 1));
  res.offEqualsBase[1]++; if (b === l) res.offEqualsBase[0]++; else res.mismatches.push(['off', map, n, si]);
  for (const pol of [C, { ...C, p1lim: 64 }]) {
    globalThis.__exp031 = pol;
    const ks = [1, 25, 300].map((k) => sha(L.run(map, n, 20, seed, 300, k)));
    res.ksplit[1]++; if (ks[0] === ks[1] && ks[1] === ks[2]) res.ksplit[0]++; else res.mismatches.push(['k', map, n, si, pol.p1lim ?? 4096]);
  }
}
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
