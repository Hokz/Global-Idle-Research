// EXP-04-2: resumo do solo por vocação × nível × criatura × política (média de 10 sementes). Uso: node solo-summary.mjs <metrics.jsonl> <saida.tsv>
import { readFileSync, writeFileSync } from 'node:fs';
const L = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse).filter((r) => r.mode === 'solo');
const g = {}; for (const x of L) { const k = x.voc + '\t' + x.level + '\t' + x.creature + '\t' + x.policy; (g[k] ??= []).push(x); }
const m = (a) => a.reduce((p, c) => p + c, 0) / a.length;
let s = 'voc\tlevel\tcreature\tpolicy\tkills\tdied\tsurvivalTicks\tstarvedTicks\thpPotions\tmanaPotions\tminHp%\n';
for (const [k, v] of Object.entries(g)) s += k + '\t' + m(v.map((x) => x.kills)).toFixed(1) + '\t' + v.filter((x) => x.ended === 'DIED').length + '/10\t' + m(v.map((x) => x.ticks)).toFixed(0) + '\t' + m(v.map((x) => x.starved)).toFixed(1) + '\t' + m(v.map((x) => x.healthPotions)).toFixed(1) + '\t' + m(v.map((x) => x.manaPotions)).toFixed(1) + '\t' + (100 * m(v.map((x) => x.minHp))).toFixed(0) + '\n';
writeFileSync(process.argv[3], s);
