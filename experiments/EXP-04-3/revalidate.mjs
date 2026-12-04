// EXP-04-3 (revalidação contra o main ea111dbd): o motor do snapshot 112a753f e o do main dão o mesmo
// resultado (sha completo) nos cenários do R&D-04 que não usam cura nem suporte em party.
// Uso: node revalidate.mjs <old-042-lab> <new-042-lab> <old-d13> <new-d13> <saida.json>
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , o42, n42, od, nd, out] = process.argv;
const O = await import(o42), N = await import(n42), OD = await import(od), ND = await import(nd);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const h = (x) => createHash('sha256').update(JSON.stringify(x, rep)).digest('hex').slice(0, 16);
const sha = (r) => h({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws });
const res = { lab042: [0, 0], d13: [0, 0], mismatches: [] };
for (const reserve of [undefined, 'heal', 30, 50]) for (let si = 0; si < 4; si++) for (const v of ['SORCERER', 'DRUID', 'MONK']) for (const cr of ['rat', 'x2']) {
  globalThis.__exp042 = reserve === undefined ? undefined : { reserve };
  const a = sha(O.solo(v, 20, cr, `rv-${si}`, 300, 1)), b = sha(N.solo(v, 20, cr, `rv-${si}`, 300, 1));
  res.lab042[1]++; if (a === b) res.lab042[0]++; else res.mismatches.push(['solo', reserve, v, cr, si]);
  if (v === 'MONK') {
    const comp = ['SORCERER', 'DRUID', 'MONK', 'SORCERER'];
    const pa = sha(O.party(comp, 20, cr, `rv-${si}`, 150, 1)), pb = sha(N.party(comp, 20, cr, `rv-${si}`, 150, 1));
    res.lab042[1]++; if (pa === pb) res.lab042[0]++; else res.mismatches.push(['party', reserve, cr, si]);
  }
}
globalThis.__exp042 = undefined;
for (const prof of ['authored', 'worst', 'ct1000', 'ct1000c100']) {
  const run = (M) => { const sc = M.scenario(prof); let st = sc.state, r = null, l = null, acts; const hs = [];
    for (let w = 0; w < 5; w++) { const x = M.advance(sc, st, r, l, 90, acts); st = x.state; r = x.rng; l = x.loot; acts = x.actors; hs.push(h({ e: x.step.events, st, r, l })); } return h(hs); };
  const a = run(OD), b = run(ND); res.d13[1]++; if (a === b) res.d13[0]++; else res.mismatches.push(['d13', prof]);
}
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
