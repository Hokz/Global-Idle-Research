// EXP-04-2: resumo (média das 10 sementes). spellOver%/meleeOver% = dano além da vida restante do alvo, sobre o dano dado.
// ended = corridas solo terminadas (DIED); na party, d = soma, nas sementes, do maior número de atores caídos ao mesmo tempo. Uso: node analyze.mjs <metrics.jsonl>
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse);
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const f1 = (x) => x.toFixed(1);
const g = new Map();
for (const r of rows) { const k = r.mode === 'solo' ? `solo\t${r.voc}\t${r.level}\t${r.creature}` : `party\t${r.comp}\t${r.level}\t${r.creature}`; (g.get(k) ?? g.set(k, new Map()).get(k)).set(r.policy, [...(g.get(k).get(r.policy) ?? []), r]); }
console.log(['mode', 'who', 'level', 'creature', 'policy', 'kills', 'attackCasts', 'healCasts', 'manaPot', 'hpPot', 'potionsOutTick', 'starvedTicks', 'minHp%', 'ended', 'spellOver%', 'meleeOver%'].join('\t'));
for (const [k, pols] of g) for (const [p, rs] of pols) {
  const sp = (r, key) => r.acc?.[key] ?? 0;
  const spellOver = mean(rs.map((r) => (sp(r, 'spell') ? sp(r, 'spellOver') / sp(r, 'spell') : 0)));
  const meleeOver = mean(rs.map((r) => (sp(r, 'melee') ? sp(r, 'meleeOver') / sp(r, 'melee') : 0)));
  const po = rs.map((r) => r.potionsOut).filter((x) => x !== null && x !== undefined);
  console.log([k, p, f1(mean(rs.map((r) => r.kills))), f1(mean(rs.map((r) => r.attackCasts))), f1(mean(rs.map((r) => r.healCasts))),
    f1(mean(rs.map((r) => r.manaPotions))), f1(mean(rs.map((r) => r.healthPotions))), po.length ? `${f1(mean(po))} (${po.length}/${rs.length})` : '-',
    rs[0].starved === undefined ? '-' : f1(mean(rs.map((r) => r.starved))), rs[0].minHp === undefined ? '-' : f1(100 * mean(rs.map((r) => r.minHp))),
    rs.filter((r) => r.ended).length + (rs[0].downed !== undefined ? ` d${rs.reduce((a, r) => a + r.downed, 0)}` : ''),
    f1(100 * spellOver), f1(100 * meleeOver)].join('\t'));
}
