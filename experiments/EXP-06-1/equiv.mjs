// EXP-06-1: controles.
// (1) identidade: motor base ea111dbd × cópia do laboratório com as flags desligadas (__exp05 indefinido) e só com audit: mesmo sha.
// (2) partição k: 600 ticks com k ∈ {1, 5, 30}, cada braço novo ligado: mesmo sha (determinismo por fronteira de liquidação).
// (3) controle negativo: cada braço muda o sha em pelo menos um cenário.
// (4) RIP-0014 B com padrão 0%: piso 0 (reserve: 0) = motor base (o padrão não muda nada).
// Uso: node equiv.mjs <base.bundle.mjs> <lab63.bundle.mjs> <saida.json>   (lab63 = make.py final)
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
const MLR = { DRUID: 15, SORCERER: 15, PALADIN: 8, KNIGHT: 4 }; const wm = (x) => ({ ...x, ml: MLR[x.voc] });
const res = { identity: { solo: [0, 0], party: [0, 0] }, reserve0: [0, 0], kSplit: [0, 0], negative: {} };
const T = 600;
for (const lvl of [8, 20]) for (const v of SOLOS) for (const cr of ['rat', 'x2', 'x3']) for (let si = 0; si < 2; si++) for (const ml of [false, true]) {
  const sp = { ...(ml ? wm(v) : v), manaThr: 30 };
  const b = sha(B.solo(sp, lvl, cr, `eq-${si}`, T, 1));
  for (const lab of [undefined, { audit: true }]) { globalThis.__exp05 = lab; globalThis.__exp05acc = undefined;
    res.identity.solo[1]++; if (sha(L.solo(sp, lvl, cr, `eq-${si}`, T, 1)) === b) res.identity.solo[0]++; }
  if (v.attack) { globalThis.__exp05 = { reserve: 0 }; res.reserve0[1]++; if (sha(L.solo(sp, lvl, cr, `eq-${si}`, T, 1)) === b) res.reserve0[0]++; }
}
for (const lvl of [18, 20]) for (const [, c] of Object.entries(PARTIES)) for (const cr of ['x3', 'x5', 'x8']) for (let si = 0; si < 2; si++) for (const ml of [false, true]) {
  const comp = ml ? c.map(wm) : c;
  const b = sha(B.party(comp, lvl, cr, `eq-${si}`, T, 1));
  for (const lab of [undefined, { audit: true }]) { globalThis.__exp05 = lab; globalThis.__exp05acc = undefined;
    res.identity.party[1]++; if (sha(L.party(comp, lvl, cr, `eq-${si}`, T, 1)) === b) res.identity.party[0]++; }
  globalThis.__exp05 = { reserve: 0 }; res.reserve0[1]++; if (sha(L.party(comp, lvl, cr, `eq-${si}`, T, 1)) === b) res.reserve0[0]++;
}
const ARMS = {
  'C-a': { manaPotRule: 'C-a' }, 'C-b': { manaPotRule: 'C-b' }, 'C-noElig': { manaPotRule: 'healCost' }, R30: { reserve: 30 },
  'C-a+R30': { manaPotRule: 'C-a', reserve: 30 }, 'C-a+R30dps': { manaPotRule: 'C-a', reserveBy: { 'party:2': 30 } },
  'C-a+R30heal': { manaPotRule: 'C-a', reserveBy: { 'party:1': 30 } },
  'C-g20': { manaPotRule: 'C-g', cGapS: 20 }, 'C-g20+R30': { manaPotRule: 'C-g', cGapS: 20, reserve: 30 }, 'C-a+MPally': { manaPotRule: 'C-a', manaPotAlly: true },
};
for (const [an, lab] of Object.entries(ARMS)) {
  res.negative[an] = [0, 0];
  for (const lvl of [18, 20]) for (const cr of ['x3', 'x5', 'x8']) for (let si = 0; si < 2; si++) {
    const c = PARTIES.KDS.map(wm); const b = sha(B.party(c, lvl, cr, `eq-${si}`, T, 1));
    const shas = [1, 5, 30].map((k) => { globalThis.__exp05 = lab; globalThis.__exp05acc = undefined; return sha(L.party(c, lvl, cr, `eq-${si}`, T, k)); });
    res.kSplit[1]++; if (shas.every((x) => x === shas[0])) res.kSplit[0]++;
    res.negative[an][1]++; if (shas[0] !== b) res.negative[an][0]++;
  }
  // solo: Knight nível 20 (faixa) e feiticeiro (piso)
  for (const v of [{ voc: 'KNIGHT', heal: 'wound-cleansing' }, S]) for (const cr of ['x2', 'x3']) for (let si = 0; si < 2; si++) {
    const sp = { ...wm(v), manaThr: 30 }; const b = sha(B.solo(sp, 20, cr, `eq-${si}`, T, 1));
    const shas = [1, 5, 30].map((k) => { globalThis.__exp05 = lab; globalThis.__exp05acc = undefined; return sha(L.solo(sp, 20, cr, `eq-${si}`, T, k)); });
    res.kSplit[1]++; if (shas.every((x) => x === shas[0])) res.kSplit[0]++;
    res.negative[an][1]++; if (shas[0] !== b) res.negative[an][0]++;
  }
}
globalThis.__exp05 = undefined;
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
