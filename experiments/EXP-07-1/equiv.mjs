// EXP-07-1: controles. Uso: node equiv.mjs <base.bundle.mjs> <lab71.bundle.mjs> <saida.json>
// (1) identidade: flags desligadas = motor base (party e solo); ordens explícitas iguais às do motor ([0,1,2]) = motor.
// (2) completude: no assento KDS, trilha + processamento + cura + desempate todos em [0,2,1] = assento KSD nativo, com os slots
//     trocados por papel (eventos, criaturas e atores), com o sorteio compartilhado do GI e com o sorteio por papel.
// (3) partição k ∈ {1, 5, 30}: mesmo sha em cada célula (sorteio por papel incluído: os fluxos persistem entre spans).
// (4) controle negativo: cada fator sozinho muda o sha em algum cenário.
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , baseB, labB, out] = process.argv;
const B = await import(baseB), L = await import(labB);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (r) => createHash('sha256').update(JSON.stringify({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }, rep)).digest('hex');
function sig(r, roles) {
  const ev = r.events.map((e) => { const o = { ...e }; for (const f of ['actorSlot', 'targetSlot']) if (f in o) o[f] = roles[o[f]];
    if (o.kind === 'move') o.actor = String(o.actor).replace(/party:(\d)/, (_, d) => 'R' + roles[d]); return o; });
  const cr = r.state.creatures.map((c) => { const o = { ...c }; for (const f of ['target', 'tauntedBy']) if (o[f] !== undefined) o[f] = roles[o[f]];
    if (o.damageBy) { const d = {}; o.damageBy.forEach((v, s) => { d[roles[s]] = v; }); o.damageBy = Object.keys(d).sort().map((k) => [k, d[k]]); } return o; });
  const byRole = {}; r.state.actors.forEach((a, s) => { byRole[roles[s]] = { ...a, slotIndex: undefined }; });
  return createHash('sha256').update(JSON.stringify({ ev, cr, rest: { ...r.state, actors: undefined, creatures: undefined }, byRole: Object.keys(byRole).sort().map((k) => [k, byRole[k]]) }, rep)).digest('hex');
}
const LH = 'light-healing';
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const DH = { voc: 'DRUID', heal: 'heal-friend', attack: 'ice-strike' };
const DS = { voc: 'DRUID', heal: LH, attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: LH, attack: 'energy-strike' };
const MLR = { DRUID: 15, SORCERER: 15, PALADIN: 8, KNIGHT: 4 }; const wm = (x) => ({ ...x, ml: MLR[x.voc] });
const set = (lab) => { globalThis.__exp07 = lab; globalThis.__exp07acc = undefined; globalThis.__exp07streams = undefined; };
const T = 600;
const res = { identity: { party: [0, 0], solo: [0, 0], explicit: [0, 0] }, completeness: { shared: [0, 0], role: [0, 0] }, kSplit: [0, 0], negative: {} };
for (const lvl of [18, 20]) for (const d of [DH, DS]) for (const cr of ['x3', 'x5', 'x8']) for (let si = 0; si < 2; si++) for (const ml of [false, true]) {
  const kds = [K, d, S].map((x) => (ml ? wm(x) : x)), ksd = [kds[0], kds[2], kds[1]];
  set(undefined); const b = sha(B.party(kds, lvl, cr, `eq-${si}`, T, 1));
  for (const lab of [undefined, { audit: true }]) { set(lab); res.identity.party[1]++; if (sha(L.party(kds, lvl, cr, `eq-${si}`, T, 1)) === b) res.identity.party[0]++; }
  set({ trail: [0, 1, 2], proc: [0, 1, 2], heal: [0, 1, 2], tie: [0, 1, 2] }); res.identity.explicit[1]++; if (sha(L.party(kds, lvl, cr, `eq-${si}`, T, 1)) === b) res.identity.explicit[0]++;
  for (const rng of ['shared', 'role']) {
    const R = (roles) => (rng === 'role' ? { rng: 'role', seed: `eq-${si}`, roles } : {});
    set({ ...R(['K', 'S', 'D']) }); const nat = sig(L.party(ksd, lvl, cr, `eq-${si}`, T, 1), ['K', 'S', 'D']);
    set({ trail: [0, 2, 1], proc: [0, 2, 1], heal: [0, 2, 1], tie: [0, 2, 1], ...R(['K', 'D', 'S']) }); const emu = sig(L.party(kds, lvl, cr, `eq-${si}`, T, 1), ['K', 'D', 'S']);
    res.completeness[rng][1]++; if (nat === emu) res.completeness[rng][0]++;
  }
}
for (const lvl of [8, 20]) for (const v of [K, S, DS]) for (const cr of ['rat', 'x2']) for (let si = 0; si < 2; si++) {
  const sp = { ...wm(v), manaThr: 30 }; set(undefined); const b = sha(B.solo(sp, lvl, cr, `eq-${si}`, T, 1));
  for (const lab of [undefined, { audit: true, trail: [0], proc: [0], heal: [0], tie: [0], sched: 'phase' }]) { set(lab); res.identity.solo[1]++; if (sha(L.solo(sp, lvl, cr, `eq-${si}`, T, 1)) === b) res.identity.solo[0]++; }
}
const SW = [0, 2, 1];
const ARMS = { F: { trail: SW }, P: { proc: SW }, H: { heal: SW }, T: { tie: SW }, sched: { sched: 'phase' }, rng: { rng: 'role', roles: ['K', 'D', 'S'] }, all: { trail: SW, proc: SW, heal: SW, tie: SW, rng: 'role', roles: ['K', 'D', 'S'] } };
for (const [an, lab0] of Object.entries(ARMS)) {
  res.negative[an] = [0, 0];
  for (const lvl of [18, 20]) for (const cr of ['x3', 'x5', 'x8']) for (let si = 0; si < 2; si++) {
    const c = [K, DH, S].map(wm); set(undefined); const b = sha(B.party(c, lvl, cr, `eq-${si}`, T, 1));
    const lab = { ...lab0, ...(lab0.rng ? { seed: `eq-${si}` } : {}) };
    const shas = [1, 5, 30].map((k) => { set(lab); return sha(L.party(c, lvl, cr, `eq-${si}`, T, k)); });
    res.kSplit[1]++; if (shas.every((x) => x === shas[0])) res.kSplit[0]++;
    res.negative[an][1]++; if (shas[0] !== b) res.negative[an][0]++;
  }
}
set(undefined);
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
