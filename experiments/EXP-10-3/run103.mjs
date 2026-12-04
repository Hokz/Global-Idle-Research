// EXP-10-3 driver. Uso: node run103.mjs <lab103.bundle.mjs> <saída> [ticks=3600] [seeds=5]
// Para cada composição, conteúdo, semente e nível inicial: corre o motor com k ∈ {1, 5, 30, 90} e liquida nos 4 modos de capacidade.
// Mede: invariância à partição de cada modo (hash de colocados, rejeitados, carga e XP) e a diferença entre os modos.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, outDir, ticks = '3600', seeds = '5'] = process.argv;
const L = await import(new URL(bundle, `file://${process.cwd()}/`).href);
mkdirSync(outDir, { recursive: true });
const sha = (o) => createHash('sha256').update(JSON.stringify(o, (_k, v) => (typeof v === 'bigint' ? `${v}n` : v))).digest('hex').slice(0, 16);
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const P = { voc: 'PALADIN', heal: 'light-healing' };
const DS = { voc: 'DRUID', heal: 'light-healing', attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: 'light-healing', attack: 'energy-strike' };
const COMPS = { n1: [K], n2: [K, S], n4: [K, P, DS, S] };
const LEVELS = (process.env.LEVELS ?? "2,8,20").split(",").map(Number);
const MODES = ['static', 'checkpoint', 'kill-xp', 'kill-loot'];
const rows = [], inv = {};
for (const comp of ['n1', 'n2', 'n4']) for (const [loot, mult] of [['rat', 1], ['synA', 4]]) for (const level of LEVELS) for (let s = 0; s < Number(seeds); s++) for (const k of [1, 5, 30, 90]) {
  const sp = COMPS[comp];
  const eng = sp.length === 1 ? L.solo(sp[0], level, L.planOf(loot, mult), `seed${s}`, Number(ticks), k) : L.party(sp, level, L.planOf(loot, mult), `seed${s}`, Number(ticks), k);
  for (const mode of MODES) {
    const t0 = performance.now(); const r = await L.settleDyn(eng.spans, sp.length, level, mode, `seed${s}`); const ms = performance.now() - t0;
    const h = sha({ p: r.placed, j: r.rejected, l: r.load, x: r.xpTotal, f: r.finalLevels });
    ((inv[`${comp}|${loot}|L${level}|s${s}|${mode}`]) ??= {})[`k${k}`] = h;
    rows.push([comp, loot, level, `seed${s}`, k, mode, r.placed, r.rejected, r.load, r.levelUps, r.capChanges, r.finalLevels.join(','), ms.toFixed(2), h]);
  }
}
const tsv = (name, header, rs) => writeFileSync(`${outDir}/${name}`, [header.join('\t'), ...rs.map((r) => r.join('\t'))].join('\n') + '\n');
tsv('dyncap.tsv', ['comp', 'loot', 'level0', 'seed', 'k', 'mode', 'placed', 'rejected', 'load', 'level_ups', 'cap_changes', 'final_levels', 'settle_ms', 'hash'], rows);
tsv('dyncap-partition.tsv', ['case', 'k1', 'k5', 'k30', 'k90', 'verdict'], Object.entries(inv).map(([key, hs]) => [key, ...['k1', 'k5', 'k30', 'k90'].map((k) => hs[k]), new Set(Object.values(hs)).size === 1 ? 'EQUAL' : 'DIFF']));
const summ = {}; for (const [key, hs] of Object.entries(inv)) { const m = key.split('|').at(-1); const e = new Set(Object.values(hs)).size === 1; (summ[m] ??= { equal: 0, diff: 0 })[e ? 'equal' : 'diff']++; }
writeFileSync(`${outDir}/dyncap-summary.json`, JSON.stringify(summ, null, 1));
console.log(JSON.stringify(summ));
