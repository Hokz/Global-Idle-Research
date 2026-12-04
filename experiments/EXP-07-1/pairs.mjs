// EXP-07-1: comparações pareadas (mesma semente e criatura). Uso: node pairs.mjs <heal|fase> <jsonl...>
// heal: célula `S-antes-K` × `motor` (sha idêntico?); fase: célula `+fase` × a mesma sem `+fase` (sha idêntico? desfecho idêntico? Δwipes).
import { readFileSync } from 'node:fs';
const [, , what, ...files] = process.argv;
const out = (r) => JSON.stringify([r.ticks, r.ended, r.everDown, r.kills, r.dmg, r.taunts, r.manaPotions, r.hpPotions, r.taken, r.hitsOn, r.dmgBy, r.healsBy, r.healedOn, r.died, r.creatureTicks, r.chaseTicks]);
console.log(['arquivo', 'sorteio', 'pares', 'sha igual', 'desfecho igual', 'Δwipes'].join('\t'));
for (const f of files) {
  const rows = readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.comp === 'KDS');
  const key = (r, cell) => [r.rng, cell, r.creature, r.seed].join('|');
  const m = new Map(rows.map((r) => [key(r, r.cell), r]));
  const g = {};
  for (const r of rows) {
    const base = what === 'heal' ? (r.cell === 'S-antes-K' ? 'motor' : null) : r.cell.endsWith('+fase') ? r.cell.replace('+fase', '') : null;
    if (!base) continue; const b = m.get(key(r, base)); const a = (g[r.rng] ??= { n: 0, sha: 0, out: 0, dw: 0 });
    a.n++; if (b.sha === r.sha) a.sha++; if (out(b) === out(r)) a.out++; a.dw += (r.ended === 'DIED') - (b.ended === 'DIED');
  }
  for (const [rng, a] of Object.entries(g)) console.log([f.split('/').pop(), rng, a.n, a.sha, a.out, a.dw].join('\t'));
}
