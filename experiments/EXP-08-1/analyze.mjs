// EXP-08-1: resume out/grid.json em TSVs (médias sobre as sementes; contagens somadas onde indicado).
import { readFileSync, writeFileSync } from 'node:fs';
const [, , dir = 'out'] = process.argv;
const rows = JSON.parse(readFileSync(`${dir}/grid.json`, 'utf8'));
const groups = new Map();
for (const r of rows) { const k = `${r.comp}\tx${r.mult}\t${r.loot}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(r); }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const f = (x, d = 1) => (Number.isInteger(x) ? String(x) : x.toFixed(d));
const out = {};
// 1. Produção (V0)
let t = ['comp\tdano\tloot\tseeds\tkills/h\tdowns\tdrops\tqtyDropped\tqtyPlaced\tskip_policy\tskip_space\tskip_cap\tskip_com_folga_pooled\tsem_candidato_com_folga_fora\tvalor_caido\tvalor_colocado\tvalor_perdido\tvalor_perdido_trocavel\tprimeiro_skip_s\tparte_slot0\tparte_por_slot\tgold/h/personagem\ttentativas/queda\tsorteios_identidade\tconserva_itens\tconserva_gold'];
for (const [k, rs] of groups) {
  const v = rs.map((r) => r.res.V0); const n = rs[0].n;
  const per = Array(n).fill(0).map((_, s) => mean(v.map((x) => x.placedPerSlot[s] / Math.max(1, x.placedQty))));
  const hours = rs.map((r) => r.ticks / 3600);
  const fs = v.map((x) => x.firstSkipTick).filter((x) => x !== null);
  t.push([k, rs.length, f(mean(rs.map((r, i) => r.kills / hours[i]))), rs.filter((r) => r.downs.some((d) => d !== null)).length, f(mean(v.map((x) => x.drops))), f(mean(v.map((x) => x.droppedQty))), f(mean(v.map((x) => x.placedQty))),
    f(mean(v.map((x) => x.skipPolicy))), f(mean(v.map((x) => x.skipSpace))), f(mean(v.map((x) => x.skipCap))), f(mean(v.map((x) => x.pooledRoom))), f(mean(v.map((x) => x.outsiderRoom))),
    f(mean(v.map((x) => x.valueDropped))), f(mean(v.map((x) => x.valuePlaced))), f(mean(v.map((x) => x.valueSkipped))), f(mean(v.map((x) => x.valueEvictable))),
    fs.length ? `${f(mean(fs), 0)} (${fs.length}/${rs.length})` : '—', f(per[0], 3), per.map((p) => p.toFixed(2)).join('/'),
    f(mean(v.map((x, i) => x.gold.reduce((a, g) => a + Number(g), 0) / n / hours[i]))), f(mean(v.map((x) => x.attempts / Math.max(1, x.drops))), 2), f(mean(v.map((x) => x.identityDraws))),
    `${v.filter((x) => x.conserveItems).length}/${v.length}`, `${v.filter((x) => x.conserveGold).length}/${v.length}`].join('\t'));
}
out['v0.tsv'] = t.join('\n');
// 1b. Ouro por slot (V0) e oráculo pooled
t = ['comp\tdano\tloot\tparte_do_gold_por_slot_V0\tqtyPlaced_V0\tqtyPlaced_pooled\tganho_pooled\tvalor_V0\tvalor_pooled\tcorridas_com_oráculo'];
for (const [k, rs] of groups) { const n = rs[0].n;
  const gs = Array(n).fill(0).map((_, s) => mean(rs.map((r) => Number(r.res.V0.gold[s]) / Math.max(1, Number(r.res.V0.goldPosted)))));
  const pr = rs.filter((r) => r.res.pool);
  t.push([k, gs.map((g) => g.toFixed(3)).join('/'), f(mean(rs.map((r) => r.res.V0.placedQty))), pr.length ? f(mean(pr.map((r) => r.res.pool.placedQty))) : '—',
    pr.length ? f(mean(pr.map((r) => r.res.pool.placedQty - r.res.V0.placedQty))) : '—', f(mean(rs.map((r) => r.res.V0.valuePlaced))), pr.length ? f(mean(pr.map((r) => r.res.pool.valuePlaced))) : '—', `${pr.length}/${rs.length}`].join('\t')); }
out['gold-pooled.tsv'] = t.join('\n');
// 2. Ordens de laboratório e políticas
t = ['comp\tdano\tloot\tvariante\tqtyPlaced\tvalor_colocado\tskip_space+cap\tskip_policy\tcom_folga_pooled\tmaior_parte_de_um_slot\tparte_por_slot\ttentativas/queda'];
for (const [k, rs] of groups) for (const vn of ['V0', 'rr', 'll', 'pol']) {
  const v = rs.map((r) => r.res[vn]); const n = rs[0].n;
  const per = Array(n).fill(0).map((_, s) => mean(v.map((x) => x.placedPerSlot[s] / Math.max(1, x.placedQty))));
  t.push([k, vn, f(mean(v.map((x) => x.placedQty))), f(mean(v.map((x) => x.valuePlaced))), f(mean(v.map((x) => x.skipSpace + x.skipCap))), f(mean(v.map((x) => x.skipPolicy))), f(mean(v.map((x) => x.pooledRoom))),
    f(Math.max(...per), 3), per.map((p) => p.toFixed(2)).join('/'), f(mean(v.map((x) => x.attempts / Math.max(1, x.drops))), 2)].join('\t'));
}
out['orders.tsv'] = t.join('\n');
// 3. Invariância da identidade (soma das quedas com identidade diferente; corridas afetadas)
const invKeys = Object.keys(rows[0].inv);
t = ['loot\tcomparação\tquedas_com_identidade_diferente\tcorridas_afetadas\tcorridas'];
for (const loot of ['rat', 'synA']) for (const k of invKeys) { const rs = rows.filter((r) => r.loot === loot);
  t.push([loot, k, rs.reduce((a, r) => a + r.inv[k], 0), rs.filter((r) => r.inv[k] > 0).length, rs.length].join('\t')); }
out['identity.tsv'] = t.join('\n');
// 4. Stamina esgotada do slot 0 (regra D): ouro sem dono e loot que passa adiante
t = ['comp\tdano\tloot\tgold_total_G\tgold_sem_dono_V0\tgold_sem_dono_stam\tfração_sem_dono_stam\tqtyPlaced_V0\tqtyPlaced_stam\tparte_slot0_stam\tconserva_itens\tconserva_gold'];
for (const [k, rs] of groups) { if (rs[0].n === 1) continue;
  const v0 = rs.map((r) => r.res.V0), st = rs.map((r) => r.res.stam);
  t.push([k, f(mean(st.map((x) => Number(x.G)))), f(mean(v0.map((x) => Number(x.goldUnrewarded)))), f(mean(st.map((x) => Number(x.goldUnrewarded)))), f(mean(st.map((x) => Number(x.goldUnrewarded) / Number(x.G))), 3),
    f(mean(v0.map((x) => x.placedQty))), f(mean(st.map((x) => x.placedQty))), f(mean(st.map((x) => x.placedPerSlot[0] / Math.max(1, x.placedQty))), 3),
    `${st.filter((x) => x.conserveItems).length}/${st.length}`, `${st.filter((x) => x.conserveGold).length}/${st.length}`].join('\t')); }
out['stamina.tsv'] = t.join('\n');
// 4b. Penalidade de queda/morte (run.ts :2389-2397; design §5.4): sem 7 bênçãos, a Loot Pouch e o Gold Pouch do ator caído se perdem.
// "retido" = o que fica com os slots NÃO caídos ao fim da corrida (sem bênção); com 7 bênçãos tudo fica (= colocado).
t = ['comp\tdano\tloot\tdur_min\twipes\tcorridas_com_queda\tvariante\tqtyPlaced\tqtyRetida_sem_bencao\tvalorRetido_sem_bencao\tgoldPostado\tgoldRetido_sem_bencao\tparte_do_gold_no_slot0'];
for (const [k, rs] of groups) for (const vn of ['V0', 'rr', 'll']) {
  const v = rs.map((r) => r.res[vn]);
  // n = 1 usa o motor solo, que não registra downedAt: a morte solo é `ended === 'DIED'`.
  const up = (r, s) => r.downs[s] === null && !(r.n === 1 && r.ended === 'DIED');
  const ret = (r, x) => x.placedPerSlot.reduce((a, q, s) => a + (up(r, s) ? q : 0), 0);
  const retV = (r, x) => x.valuePerSlot.reduce((a, q, s) => a + (up(r, s) ? q : 0), 0);
  const retG = (r, x) => x.gold.reduce((a, g, s) => a + (up(r, s) ? Number(g) : 0), 0);
  t.push([k, f(mean(rs.map((r) => r.ticks / 60)), 1), rs.filter((r) => r.ended === 'DIED').length, rs.filter((r) => r.downs.some((d) => d !== null) || (r.n === 1 && r.ended === 'DIED')).length, vn,
    f(mean(v.map((x) => x.placedQty))), f(mean(rs.map((r, i) => ret(r, v[i])))), f(mean(rs.map((r, i) => retV(r, v[i])))),
    f(mean(v.map((x) => Number(x.goldPosted)))), f(mean(rs.map((r, i) => retG(r, v[i])))), f(mean(v.map((x) => Number(x.gold[0]) / Math.max(1, Number(x.goldPosted)))), 3)].join('\t'));
}
out['retention.tsv'] = t.join('\n');
// 4c. Por hora (normalizado pela duração real; ×4 termina em wipe)
t = ['comp\tdano\tloot\tdur_min\tqtyDropped/h\tqtyPlaced/h\tskipCap_eventos/h\tsem_candidato_com_folga_fora/h'];
for (const [k, rs] of groups) { const h = (r) => r.ticks / 3600;
  t.push([k, f(mean(rs.map((r) => r.ticks / 60)), 1), f(mean(rs.map((r) => r.res.V0.droppedQty / h(r)))), f(mean(rs.map((r) => r.res.V0.placedQty / h(r)))),
    f(mean(rs.map((r) => r.res.V0.skipCap / h(r)))), f(mean(rs.map((r) => r.res.V0.outsiderRoom / h(r))))].join('\t')); }
out['perhour.tsv'] = t.join('\n');
// 4d. Parte do Gold por slot só nas corridas SEM queda
t = ['comp\tdano\tloot\tcorridas_sem_queda\tparte_do_gold_por_slot'];
for (const [k, rs] of groups) { const ok = rs.filter((r) => r.downs.every((d) => d === null) && !(r.n === 1 && r.ended === 'DIED')); if (!ok.length) { t.push([k, 0, '—'].join('\t')); continue; }
  const n = ok[0].n; t.push([k, ok.length, Array(n).fill(0).map((_, s) => mean(ok.map((r) => Number(r.res.V0.gold[s]) / Math.max(1, Number(r.res.V0.goldPosted)))).toFixed(3)).join('/')].join('\t')); }
out['gold-nodown.tsv'] = t.join('\n');
// 5. Conservação em todas as variantes
let all = 0, okI = 0, okG = 0;
for (const r of rows) for (const [vn, v] of Object.entries(r.res)) { if (vn === 'pool') continue; all++; if (v.conserveItems) okI++; if (v.conserveGold) okG++; }
out['conservation.tsv'] = `variantes×corridas\titens_conservados\tgold_conservado\n${all}\t${okI}\t${okG}`;
for (const [name, body] of Object.entries(out)) writeFileSync(`${dir}/${name}`, body + '\n');
// Recorte determinístico do grid (sem os campos de tempo engMs/settleMs), para sha reprodutível.
writeFileSync(`${dir}/grid-det.json`, JSON.stringify(rows.map((r) => ({ ...r, engMs: undefined, res: Object.fromEntries(Object.entries(r.res).map(([k, v]) => [k, { ...v, settleMs: undefined }])) }))));
console.log(Object.values(out).join('\n\n'));
