// EXP-06-1: médias por grupo (TSV). Uso: node analyze.mjs <arquivo.jsonl> [mais.jsonl ...]
// "abates" = criaturas mortas; "mortes" = morte do personagem (solo); "wipes" = party inteira caída; "caídos" = atores caídos.
import { readFileSync } from 'node:fs';
const rows = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
const solo = rows[0].mode === 'solo';
const key = (r) => [r.ml, r.level, ...(solo ? [r.voc, r.creature, r.manaThr, r.arm] : [r.comp, r.creature, r.arm])].join('\t');
const g = new Map();
for (const r of rows) { const k = key(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
const m = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
const f1 = (x) => x.toFixed(1);
const pct = (num, den) => (den > 0 ? ((100 * num) / den).toFixed(1) : '—');
const sumAcc = (a, k) => a.reduce((s, x) => s + (x.acc?.[k] ?? 0), 0);
const manaSpent = (x) => Object.values(x.mana).reduce((s, v) => s + v, 0);
const healMana = (x) => Object.entries(x.mana).filter(([k]) => /heal|cleansing/.test(k)).reduce((s, [, v]) => s + v, 0);
const atkMana = (x) => Object.entries(x.mana).filter(([k]) => /strike/.test(k)).reduce((s, [, v]) => s + v, 0);
const head = ['ml', 'nível', ...(solo ? ['voc', 'creature', 'limiarMP', 'arm', 'n', 'mortes', 'ticks vivos'] : ['comp', 'creature', 'arm', 'n', 'corridas c/ caído', 'wipes', 'caídos(média)', 'ticks']),
  'abates', 'dano', 'danoFeitiço', 'manaGasta', 'manaCura', 'manaAtaque', 'abates/1000 mana', 'hpPot', 'manaPot', 'bebidasSóPorC', 'excessoMP%', 'curaNoLimiarExato', 'curaAliadoNoLimiarExato', 'violaçõesDeOrdem'];
const out = [head.join('\t')];
for (const [k, a] of g) {
  const lead = solo
    ? [a.length, a.filter((x) => x.ended === 'DIED').length, f1(m(a, (x) => x.ticks))]
    : [a.length, a.filter((x) => x.everDown > 0).length, a.filter((x) => x.ended === 'DIED').length, f1(m(a, (x) => x.everDown)), f1(m(a, (x) => x.ticks))];
  const ms = m(a, manaSpent);
  out.push([k, ...lead, f1(m(a, (x) => x.kills)), f1(m(a, (x) => x.dmg)), f1(m(a, (x) => x.spellDmg)), f1(ms), f1(m(a, healMana)), f1(m(a, atkMana)),
    ms > 0 ? f1((1000 * m(a, (x) => x.kills)) / ms) : '—', f1(m(a, (x) => x.hpPotions)), f1(m(a, (x) => x.manaPotions)), f1(m(a, (x) => x.acc.drinkByC ?? 0)),
    pct(sumAcc(a, 'manaPotRolled') - sumAcc(a, 'manaPotApplied'), sumAcc(a, 'manaPotRolled')), sumAcc(a, 'healEq'), sumAcc(a, 'allyEq'),
    a.reduce((s, x) => s + x.orderBad, 0)].join('\t'));
}
console.log(out.join('\n'));
