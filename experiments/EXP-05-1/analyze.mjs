// EXP-05-1: médias por grupo. Uso: node analyze.mjs <solo51.jsonl|party51.jsonl>  (TSV na saída)
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const solo = rows[0].mode === 'solo';
const key = (r) => [r.ml ?? 'ml0', ...(solo ? [r.voc, r.creature, r.arm] : [r.comp, r.creature, r.arm])].join('\t');
const g = new Map();
for (const r of rows) { const k = key(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
const m = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
const f1 = (x) => x.toFixed(1);
const pct = (num, den) => (den > 0 ? ((100 * num) / den).toFixed(1) : '—');
const sumAcc = (a, k) => a.reduce((s, x) => s + (x.acc?.[k] ?? 0), 0);
const healMana = (x) => Object.entries(x.mana).filter(([k]) => /heal|cleansing/.test(k)).reduce((s, [, v]) => s + v, 0);
const atkMana = (x) => Object.entries(x.mana).filter(([k]) => /strike|jab/.test(k)).reduce((s, [, v]) => s + v, 0);
const supMana = (x) => x.mana['spell.challenge'] ?? 0;
const head = solo
  ? ['ml', 'voc', 'creature', 'arm', 'n', 'mortes do ator', 'abates', 'ticks', 'lowTicks', 'minHp%', 'healCasts', 'overheal%cura', 'overheal%poção', 'hpPot', 'manaPot', 'manaPotBloq', 'manaCura', 'manaAtaque']
  : ['ml', 'comp', 'creature', 'arm', 'n', 'corridas c/ caído', 'wipes', 'caídos(média)', 'abates', 'lowActorTicks', 'curaSelf', 'curaAlly', 'curaDupla(mesmo alvo, mesmo tick)', 'overheal%cura', 'overheal%poção', 'hpPot', 'manaPot', 'manaPotBloq', 'manaCura', 'manaAtaque', 'manaSuporte', 'taunts', 'dano Slot0%', 'assistDifer%', 'assistUsaFront%'];
const out = [head.join('\t')];
for (const [k, a] of g) {
  const common = [f1(m(a, (x) => x.kills))];
  if (solo) out.push([k, a.length, a.filter((x) => x.ended === 'DIED').length, ...common, f1(m(a, (x) => x.ticks)), f1(m(a, (x) => x.lowTicks)), f1(m(a, (x) => x.minHp * 100)),
    f1(m(a, (x) => (x.acc.healSelf ?? 0) + (x.acc.healAlly ?? 0))), pct(sumAcc(a, 'healRolled') - sumAcc(a, 'healApplied'), sumAcc(a, 'healRolled')),
    pct(sumAcc(a, 'potRolled') - sumAcc(a, 'potApplied'), sumAcc(a, 'potRolled')), f1(m(a, (x) => x.hpPotions)), f1(m(a, (x) => x.manaPotions)), f1(m(a, (x) => x.acc.manaPotBlocked ?? 0)),
    f1(m(a, healMana)), f1(m(a, atkMana))].join('\t'));
  else out.push([k, a.length, a.filter((x) => x.everDown > 0).length, a.filter((x) => x.ended).length, f1(m(a, (x) => x.everDown)), ...common, f1(m(a, (x) => x.lowActorTicks)),
    f1(m(a, (x) => x.acc.healSelf ?? 0)), f1(m(a, (x) => x.acc.healAlly ?? 0)), f1(m(a, (x) => x.acc.doubleHeal ?? 0)),
    pct(sumAcc(a, 'healRolled') - sumAcc(a, 'healApplied'), sumAcc(a, 'healRolled')), pct(sumAcc(a, 'potRolled') - sumAcc(a, 'potApplied'), sumAcc(a, 'potRolled')),
    f1(m(a, (x) => x.hpPotions)), f1(m(a, (x) => x.manaPotions)), f1(m(a, (x) => x.acc.manaPotBlocked ?? 0)), f1(m(a, healMana)), f1(m(a, atkMana)), f1(m(a, supMana)),
    f1(m(a, (x) => x.casts['spell.challenge'] ?? 0)), pct(a.reduce((s, x) => s + x.taken[0], 0), a.reduce((s, x) => s + x.taken.reduce((p, q) => p + q, 0), 0)),
    pct(sumAcc(a, 'assistDiffer'), sumAcc(a, 'assistCalls')), pct(sumAcc(a, 'assistUsedFront'), sumAcc(a, 'assistCalls'))].join('\t'));
}
console.log(out.join('\n'));
