// EXP-04-1 reagrupar: depois de cada sala FINITA limpa (evento room-cleared), quantos ticks até a formação de trilha
// voltar (cada seguidor vivo a Chebyshev ≤ 1 do predecessor vivo) e qual a maior distância a um predecessor no caminho.
// "nunca" = a formação não voltou antes da próxima sala ser limpa ou do fim. Uso: node regroup.mjs <lab.bundle.mjs> <saida.json>
import { writeFileSync } from 'node:fs';
const [, , bundle, out] = process.argv;
const L = await import(bundle);
const C = { p1: true, p1d: 4, p2: true, p3: false, ranged: [], range: 1 };
const POLS = { P0: undefined, C };
const tileOf = (a) => a.position?.tile ?? a.position?.movement?.from ?? null;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const FINITE = { hall1: 2, hall2: 2, bend1: 2, sewers: 9 };
const res = [];
for (const [map, finite] of Object.entries(FINITE)) for (const n of [2, 3, 4]) for (const [pn, pol] of Object.entries(POLS)) {
  const lat = []; let never = 0, maxGap = 0;
  for (const level of [8, 20]) for (let si = 0; si < 10; si++) {
    globalThis.__exp031 = pol; let t = 0, cleared = 0, waitFrom = null, gapRun = 0;
    L.run(map, n, level, `exp041-${si}`, 300, 1, (st, ev) => {
      t++;
      const tiles = st.actors.map((a) => (a.health > 0 && !a.downed ? tileOf(a) : null));
      let formed = true, gap = 0, prev = tiles[0];
      for (let s = 1; s < n; s++) { if (!tiles[s]) continue; if (prev) { const d = cheb(prev, tiles[s]); gap = Math.max(gap, d); if (d > 1) formed = false; } prev = tiles[s]; }
      if (waitFrom !== null) { gapRun = Math.max(gapRun, gap); if (formed) { lat.push(t - waitFrom); maxGap = Math.max(maxGap, gapRun); waitFrom = null; } }
      for (const e of ev) if (e.kind === 'room-cleared' && cleared < finite) {
        cleared++; if (waitFrom !== null) { never++; maxGap = Math.max(maxGap, gapRun); }
        waitFrom = formed ? null : t; gapRun = gap; if (formed) lat.push(0);
      }
    });
    if (waitFrom !== null) { never++; maxGap = Math.max(maxGap, gapRun); }
  }
  lat.sort((a, b) => a - b);
  res.push({ map, n, policy: pn, clears: lat.length + never, regrouped: lat.length, never, median: lat[Math.floor((lat.length - 1) / 2)] ?? null,
    p90: lat[Math.floor(0.9 * (lat.length - 1))] ?? null, max: lat.at(-1) ?? null, maxGap });
}
writeFileSync(out, JSON.stringify(res, null, 1));
for (const r of res) console.log(Object.values(r).join('\t'));
