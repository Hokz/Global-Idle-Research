// EXP-09-1: resume grid9/parity9/partition9 em TSVs determinísticos. Uso: node analyze9.mjs <pasta>
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2];
const G = JSON.parse(readFileSync(`${dir}/grid9.json`)), P = JSON.parse(readFileSync(`${dir}/parity9.json`)), T = JSON.parse(readFileSync(`${dir}/partition9.json`));
const num = (s) => Number(String(s).replace(/n$/, ''));
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const f = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : 'NA');
const groups = {}; for (const r of G) (groups[`${r.comp}\tx${r.mult}\t${r.loot}`] ??= []).push(r);
const out = {};
// 1. Invariâncias e determinismo
out.invariance = ['grupo\truns\tdiff_Cnet_V0\tcomparados_Cnet_V0\telegiveis_Cnet_V0\tdiff_Cfull_Cnet\telegiveis_Cfull_Cnet\tdiff_Cpol0_Cnet\telegiveis_Cpol0_Cnet\tdiff_Cstam0_Cnet\telegiveis_Cstam0_Cnet\tCstamL==Cstam0\tconserva']
  .concat(Object.entries(groups).map(([k, rs]) => [k, rs.length, ...['CnetVsV0', 'CnetVsV0_drawnBoth', 'CnetVsV0_eligibleBoth', 'CfullVsCnet', 'CfullVsCnet_eligibleBoth', 'Cpol0VsCnet', 'Cpol0VsCnet_eligibleBoth', 'Cstam0VsCnet', 'Cstam0VsCnet_eligibleBoth'].map((q) => rs.reduce((t, r) => t + r.inv[q], 0)),
    rs.filter((r) => r.inv.CstamLEqualsCstam0).length, rs.filter((r) => Object.values(r.C).every((c) => c.conserve)).length].join('\t')));
// 2. Bloqueio por Stamina: fração do total sem bloqueio (V0 para o atual, Cnet para o revisado)
out.stamina = ['grupo\tgold_Vstam0/V0\tgold_Cstam0/Cnet\txp_Vstam0/V0\txp_Cstam0/Cnet\titens_Vstam0/V0\titens_Cstam0/Cnet\tabates_bloqueados_frac\tprimeiro_bloqueio_s\tstamina_gasta_durante_bloqueio_por_outro_membro_min\truns_desbloqueados_por_queda']
  .concat(Object.entries(groups).filter(([k]) => !k.startsWith('n1')).map(([k, rs]) => [k,
    f(mean(rs.map((r) => num(r.V.Vstam0.gold) / num(r.V.V0.gold)))), f(mean(rs.map((r) => num(r.C.Cstam0.gold) / num(r.C.Cnet.gold)))),
    f(mean(rs.map((r) => num(r.V.Vstam0.xp) / num(r.V.V0.xp)))), f(mean(rs.map((r) => num(r.C.Cstam0.xp) / num(r.C.Cnet.xp)))),
    f(mean(rs.map((r) => r.V.Vstam0.placedQty / Math.max(1, r.V.V0.placedQty)))), f(mean(rs.map((r) => r.C.Cstam0.placedQty / Math.max(1, r.C.Cnet.placedQty)))),
    f(mean(rs.map((r) => r.C.Cstam0.blockedKills / Math.max(1, r.kills)))), f(mean(rs.filter((r) => r.C.Cstam0.firstBlockedTick !== null).map((r) => r.C.Cstam0.firstBlockedTick)), 0),
    f(mean(rs.map((r) => mean(r.C.Cstam0.burnedDuringBlock.slice(1)) / 60000)), 1), rs.filter((r) => r.C.Cstam0.rewardedAfterBlock > 0).length].join('\t')));
// 3. Capacidade: contrato atual (bolsas por membro) × pool compartilhado
out.capacity = ['grupo\titens_V0\titens_Cnet\titens_Cfull\tvalor_V0\tvalor_Cnet\tvalor_Cfull\tskip_V0\tskip_Cnet\t1o_skip_V0_s\t1o_skip_Cnet_s\t1o_skip_Cfull_s\tcap_pool_inicial_oz\truns_sem_queda\titens_V0_sem_queda\titens_Cnet_sem_queda']
  .concat(Object.entries(groups).map(([k, rs]) => [k, ...[['V', 'V0'], ['C', 'Cnet'], ['C', 'Cfull']].map(([a, b]) => f(mean(rs.map((r) => r[a][b].placedQty)), 1)),
    ...[['V', 'V0'], ['C', 'Cnet'], ['C', 'Cfull']].map(([a, b]) => f(mean(rs.map((r) => r[a][b].valuePlaced)), 1)),
    f(mean(rs.map((r) => r.V.V0.skipCap + r.V.V0.skipSpace)), 1), f(mean(rs.map((r) => r.C.Cnet.skipCap)), 1),
    ...[['V', 'V0'], ['C', 'Cnet'], ['C', 'Cfull']].map(([a, b]) => f(mean(rs.filter((r) => r[a][b].firstSkipTick !== null).map((r) => r[a][b].firstSkipTick)), 0)),
    f(rs[0].C.Cnet.capAll / 100, 0), ...(() => { const nd = rs.filter((r) => r.downs.every((x) => x === null)); return [nd.length, f(mean(nd.map((r) => r.V.V0.placedQty)), 1), f(mean(nd.map((r) => r.C.Cnet.placedQty)), 1)]; })()].join('\t')));
// 4. Regra 5 (a queda remove a contribuição): efeito e excedente já coletado
out.shrink = ['grupo\truns_com_queda\tvalor_Cnet/CnoShrink\truns_com_excedente\texcedente_max_oz_medio\trecusas_com_carga_acima_da_capacidade_media\tvalor_no_pool_na_1a_queda/final']
  .concat(Object.entries(groups).filter(([k]) => !k.startsWith('n1')).map(([k, rs]) => { const d = rs.filter((r) => r.downs.some((x) => x !== null));
    const ex = d.filter((r) => r.C.Cnet.maxOverflow > 0);
    return [k, d.length, f(mean(d.map((r) => r.C.Cnet.valuePlaced / Math.max(1, r.C.CnoShrink.valuePlaced)))), ex.length, f(mean(ex.map((r) => r.C.Cnet.maxOverflow / 100)), 0),
      f(mean(ex.map((r) => r.C.Cnet.refusedWhileOver)), 1), f(mean(d.filter((r) => r.C.Cnet.poolAtDown.length).map((r) => r.C.Cnet.poolAtDown[0].value / Math.max(1, r.C.Cnet.poolValue))))].join('\t'); }));
out.parity = ['loot\tstamina_ms\truns\tdesfecho_igual\tsorteios_iguais\tskip_espaco_solo\tskip_cap_solo\tskip_cap_pool']
  .concat(['rat', 'synA'].flatMap((l) => [1e9, 1200000].map((s) => { const rs = P.filter((r) => r.loot === l && r.staminaMs === s);
    return [l, s, rs.length, rs.filter((r) => r.outcomeEqual).length, rs.filter((r) => r.drawsEqual).length, rs.reduce((t, r) => t + r.soloSkipSpace, 0), rs.reduce((t, r) => t + r.soloSkipCap, 0), rs.reduce((t, r) => t + r.sharedSkipCap, 0)].join('\t'); })));
out.partition = ['comp\tmult\truns\tiguais\tcom_bloqueio\tcom_queda\tcom_desbloqueio'].concat([['n4', 1], ['n4', 4], ['n2', 1]].map(([c, m]) => { const rs = T.filter((r) => r.comp === c && r.mult === m); return [c, m, rs.length, rs.filter((r) => r.equal).length, rs.filter((r) => r.blocked).length, rs.filter((r) => r.down).length, rs.filter((r) => r.unblocked).length].join('\t'); }));
for (const [k, v] of Object.entries(out)) writeFileSync(`${dir}/${k}.tsv`, v.join('\n') + '\n');
// recorte determinístico do grid (sem tempos)
writeFileSync(`${dir}/grid9-det.json`, JSON.stringify(G.map((r) => ({ ...r }))));
console.log(Object.values(out).map((v) => v.join('\n')).join('\n\n'));
