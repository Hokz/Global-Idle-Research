// EXP-04-3 (resposta ao MINOR 5 da Review HIGH): a política C (e C-lim64) sobre o motor do main ea111dbd dá o
// mesmo sha que sobre o motor do snapshot, nos 7 mapas do EXP-04-1 e no cenário do D-4 (4 perfis, 5 janelas).
// Uso: node revalidate-c.mjs <lab-snapshot> <lab-main> <d13-lab-snapshot> <d13-lab-main> <saida.json>
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , a, b, da, db, out] = process.argv;
const A = await import(a), B = await import(b), DA = await import(da), DB = await import(db);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const h = (x) => createHash('sha256').update(JSON.stringify(x, rep)).digest('hex').slice(0, 16);
const sha = (r) => h({ e: r.events, s: r.state, rng: r.rng, loot: r.loot, d: r.draws });
const C = { p1: true, p1d: 4, p2: true, p3: false, ranged: [], range: 1 };
const res = { maps: [0, 0], d13: [0, 0], mismatches: [] };
for (const pol of [C, { ...C, p1lim: 64 }]) {
  globalThis.__exp031 = pol;
  for (const map of A.MAP_NAMES) for (const n of [2, 3, 4]) for (let si = 0; si < 3; si++) {
    const x = sha(A.run(map, n, 20, `rvc-${si}`, 300, 1)), y = sha(B.run(map, n, 20, `rvc-${si}`, 300, 1));
    res.maps[1]++; if (x === y) res.maps[0]++; else res.mismatches.push([map, n, si, pol.p1lim ?? 4096]);
  }
  for (const prof of ['authored', 'worst', 'ct1000', 'ct1000c100']) {
    const run = (M) => { const sc = M.scenario(prof); let st = sc.state, r = null, l = null, acts; const hs = [];
      for (let w = 0; w < 5; w++) { const x = M.advance(sc, st, r, l, 90, acts); st = x.state; r = x.rng; l = x.loot; acts = x.actors; hs.push(h({ e: x.step.events, st, r, l })); } return h(hs); };
    const x = run(DA), y = run(DB); res.d13[1]++; if (x === y) res.d13[0]++; else res.mismatches.push(['d13', prof, pol.p1lim ?? 4096]);
  }
}
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
