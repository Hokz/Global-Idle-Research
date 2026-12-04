// EXP-08-1: fração do Gold (e dos abates) caída depois do tick 1200 (20 min), rat ×1, as mesmas 10 sementes da grade.
// Base usada no estudo e na RIP-0020: ponderada por Gold. Uso: node killfrac.mjs <lab.bundle.mjs> <saída.tsv>
import { writeFileSync } from 'node:fs';
const [, , bundle, out] = process.argv;
const L = await import(new URL(bundle, `file://${process.cwd()}/`).href);
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' }, P = { voc: 'PALADIN', heal: 'light-healing' };
const DS = { voc: 'DRUID', heal: 'light-healing', attack: 'ice-strike' }, S = { voc: 'SORCERER', heal: 'light-healing', attack: 'energy-strike' };
const rows = ['comp\tfração_abates_após_1200\tfração_gold_após_1200'];
for (const [c, sp] of [['n2', [K, S]], ['n3', [K, DS, S]], ['n4', [K, P, DS, S]]]) {
  let ka = 0, kb = 0, ga = 0, gb = 0;
  for (let i = 0; i < 10; i++) { const e = L.party(sp, 20, L.planOf('rat', 1), `rd8-${i}`, 3600, 30);
    for (const s of e.spans) for (const r of s.rewards) { kb++; gb += r.gold; if (r.tick > 1200) { ka++; ga += r.gold; } } }
  rows.push([c, (ka / kb).toFixed(3), (ga / gb).toFixed(3)].join('\t'));
}
writeFileSync(out, rows.join('\n') + '\n');
