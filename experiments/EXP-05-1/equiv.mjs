// EXP-05-1: controles. (1) motor base ea111dbd × cópia do laboratório desligada (__exp05 indefinido) e só com audit: mesmo sha.
// (2) partição k: 600 ticks com k ∈ {1, 5, 30}, cada braço ativo: mesmo sha.
// (3) controle negativo: cada braço ativo muda o sha em pelo menos um cenário (o instrumento não é inerte por acidente).
// Uso: node equiv.mjs <base51.bundle.mjs> <lab51.bundle.mjs> <saida.json>
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , baseB, labB, out] = process.argv;
const B = await import(baseB), L = await import(labB);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (r) => createHash('sha256').update(JSON.stringify({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }, rep)).digest('hex');
const LH = 'light-healing';
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const DH = { voc: 'DRUID', heal: 'heal-friend', attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: LH, attack: 'energy-strike' };
const SOLOS = [S, { voc: 'DRUID', heal: LH, attack: 'ice-strike' }, { voc: 'KNIGHT', heal: 'wound-cleansing' }, { voc: 'PALADIN', heal: LH }];
const PARTIES = { KDS: [K, DH, S], KDDS: [K, DH, DH, S], KS: [K, S] };
const res = { identity: { solo: [0, 0], party: [0, 0], mlReal: [0, 0] }, kSplit: [0, 0], negative: {} };
const T = 600;
for (const v of SOLOS) for (const cr of ['rat', 'x2', 'x3']) for (let si = 0; si < 3; si++) {
  const b = sha(B.solo(v, 20, cr, `eq-${si}`, T, 1));
  for (const lab of [undefined, { audit: true }]) { globalThis.__exp05 = lab; globalThis.__exp05acc = undefined;
    res.identity.solo[1]++; if (sha(L.solo(v, 20, cr, `eq-${si}`, T, 1)) === b) res.identity.solo[0]++; }
}
for (const [cn, c] of Object.entries(PARTIES)) for (const cr of ['x3', 'x4', 'x5']) for (let si = 0; si < 3; si++) {
  const b = sha(B.party(c, 20, cr, `eq-${si}`, T, 1));
  for (const lab of [undefined, { audit: true }]) { globalThis.__exp05 = lab; globalThis.__exp05acc = undefined;
    res.identity.party[1]++; if (sha(L.party(c, 20, cr, `eq-${si}`, T, 1)) === b) res.identity.party[0]++; }
}
// (1b) identidade com Magic Level realista (entrada do harness, ILUSTRATIVA): motor base × laboratório desligado.
const MLR = { DRUID: 15, SORCERER: 15, PALADIN: 8, KNIGHT: 4 }; const wm = (x) => ({ ...x, ml: MLR[x.voc] });
for (const [cn, c] of Object.entries(PARTIES)) for (const cr of ['x5', 'x6', 'x8']) for (let si = 0; si < 2; si++) {
  const b = sha(B.party(c.map(wm), 20, cr, `eq-${si}`, T, 1)); globalThis.__exp05 = undefined;
  res.identity.mlReal[1]++; if (sha(L.party(c.map(wm), 20, cr, `eq-${si}`, T, 1)) === b) res.identity.mlReal[0]++;
}
for (const v of SOLOS) for (const cr of ['x2', 'x3']) for (let si = 0; si < 2; si++) {
  const b = sha(B.solo(wm(v), 20, cr, `eq-${si}`, T, 1)); globalThis.__exp05 = undefined;
  res.identity.mlReal[1]++; if (sha(L.solo(wm(v), 20, cr, `eq-${si}`, T, 1)) === b) res.identity.mlReal[0]++;
}
const sec = (order) => ({ second: { 'party:1': { spell: L.spell(LH), thresholdPercent: 50, order } } });
const ARMS = { 'sec-self': sec('self'), 'sec-ally': sec('ally'), 'sec-urgency': sec('urgency'), supRes: { supportReserve: 'heal' },
  'res-heal': { reserve: 'heal' }, 'res-30': { reserve: 30 }, 'assist-r1': { assist: 'r1' }, 'assist-r2': { assist: 'r2' }, 'mp-healCost': { manaPotRule: 'healCost' } };
for (const [an, lab] of Object.entries(ARMS)) {
  res.negative[an] = 0;
  for (const cr of ['x3', 'x4', 'x5']) for (let si = 0; si < 2; si++) {
    const c = PARTIES.KDS; const b = sha(B.party(c, 20, cr, `eq-${si}`, T, 1));
    const shas = [1, 5, 30].map((k) => { globalThis.__exp05 = lab; return sha(L.party(c, 20, cr, `eq-${si}`, T, k)); });
    res.kSplit[1]++; if (shas.every((x) => x === shas[0])) res.kSplit[0]++;
    if (shas[0] !== b) res.negative[an]++;
  }
}
globalThis.__exp05 = undefined;
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
