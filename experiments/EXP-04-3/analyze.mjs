// EXP-04-3: médias por (modo, composição, criatura, política). Uso: node analyze.mjs metrics.jsonl > metrics-summary.tsv
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const g = new Map();
for (const r of rows) { const k = [r.mode, r.comp, r.creature, r.policy].join('\t'); if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
const avg = (a, f) => (a.reduce((s, x) => s + f(x), 0) / a.length).toFixed(1);
const out = ['mode\tcomp\tcreature\tpolicy\tn\tkills\tattackCasts\thealCasts\tmanaPot\thpPot\tstarvedActorTicks\tminHp%\teverDown(média)\truns com caído\twiped\tticks'];
for (const [k, a] of g) out.push([k, a.length, avg(a, (x) => x.kills), avg(a, (x) => x.attackCasts), avg(a, (x) => x.healCasts), avg(a, (x) => x.manaPotions),
  avg(a, (x) => x.healthPotions), avg(a, (x) => x.starvedActorTicks), avg(a, (x) => x.minHp * 100), avg(a, (x) => x.everDown),
  a.filter((x) => x.everDown > 0).length, a.filter((x) => x.wiped).length, avg(a, (x) => x.ticks)].join('\t'));
console.log(out.join('\n'));
