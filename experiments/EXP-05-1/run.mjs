// EXP-05-1 (R&D-05): cura e suporte, solo e party, no motor do main ea111dbd com a cópia instrumentada do laboratório.
// Uso: node run.mjs <lab51.bundle.mjs> <saida.jsonl> <solo|party|mana> [seeds=20] [ticks=600]   (ONLY_ARMS=a,b, ONLY_COMPS=c,d e CREATURES=x5,x6 filtram a party; ML=real)
import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out, MODE, nSeeds = '20', nTicks = '600'] = process.argv;
const L = await import(bundle);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
writeFileSync(out, '');
const LEVEL = 20, TICKS = Number(nTicks), SEEDS = Number(nSeeds);
// ML=real: Magic Level inicial por vocação (ILUSTRATIVO do laboratório, não é dado do GI): o fixture começa em ML 0.
const ML = process.env.ML === 'real' ? { DRUID: 15, SORCERER: 15, PALADIN: 8, KNIGHT: 4 } : {};
const withMl = (sp) => ({ ...sp, ...(ML[sp.voc] ? { ml: ML[sp.voc] } : {}) });
const TAG = process.env.ML === 'real' ? 'mlReal' : 'ml0';
const LH = 'light-healing';
const VOC = {
  SORCERER: { voc: 'SORCERER', heal: LH, attack: 'energy-strike' },
  DRUID: { voc: 'DRUID', heal: LH, attack: 'ice-strike' },
  KNIGHT: { voc: 'KNIGHT', heal: 'wound-cleansing' },
  PALADIN: { voc: 'PALADIN', heal: LH },
};
function sums(ev) {
  const casts = {}, mana = {};
  for (const e of ev) if (e.kind === 'cast') { casts[e.spell] = (casts[e.spell] ?? 0) + 1; mana[e.spell] = (mana[e.spell] ?? 0) + e.mana; }
  return { kills: ev.filter((e) => e.kind === 'kill').length, casts, mana,
    hpPotions: ev.filter((e) => e.kind === 'supply').length, manaPotions: ev.filter((e) => e.kind === 'mana' && e.source === 'potion').length };
}
function row(base, r, extra) {
  const acc = globalThis.__exp05acc ?? {};
  appendFileSync(out, JSON.stringify({ ...base, ...extra, ended: r.state.ended ?? null, ...sums(r.events), acc,
    sha: sha({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }) }) + '\n');
}

if (MODE === 'solo') {
  const arms = [];
  for (const thr of [30, 50, 70, 90]) arms.push({ arm: `thr${thr}`, spec: { healThr: thr }, lab: {} });
  for (const pot of [40, 60]) arms.push({ arm: `pot${pot}`, spec: { healThr: 50, hpPotThr: pot }, lab: {} });
  arms.push({ arm: 'mp50', spec: { healThr: 50, manaThr: 50 }, lab: {} });
  for (const thr of [50, 70]) for (const [n, rv] of [['Rheal', 'heal'], ['R30', 30]]) arms.push({ arm: `thr${thr}-${n}`, spec: { healThr: thr }, lab: { reserve: rv }, only: ['SORCERER', 'DRUID'] });
  for (const [vn, v] of Object.entries(VOC)) for (const cr of ['rat', 'x2', 'x3']) for (const a of arms) {
    if (a.only && !a.only.includes(vn)) continue;
    for (let si = 0; si < SEEDS; si++) {
      globalThis.__exp05 = { ...a.lab, audit: true }; globalThis.__exp05acc = undefined;
      let t = 0, low = 0, minHp = 1, deathTick = null;
      const r = L.solo(withMl({ ...v, ...a.spec }), LEVEL, cr, `exp051-${si}`, TICKS, 1, (st, _ev, view) => {
        t++; const f = st.health / view.maxHealth; if (f < minHp) minHp = f; if (st.health * 100 <= 25 * view.maxHealth) low++;
        if (st.ended === 'DIED' && deathTick === null) deathTick = t;
      });
      row({ mode: 'solo', ml: TAG, voc: vn, creature: cr, arm: a.arm, seed: si }, r, { ticks: t, lowTicks: low, minHp: +Math.max(0, minHp).toFixed(3), deathTick });
    }
  }
}

if (MODE === 'party') {
  const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
  const DH = { voc: 'DRUID', heal: 'heal-friend', attack: 'ice-strike' };
  const DS = { voc: 'DRUID', heal: LH, attack: 'ice-strike' };
  const S = { voc: 'SORCERER', heal: LH, attack: 'energy-strike' };
  const COMPS = { KDS: [K, DH, S], KDsS: [K, DS, S], KDDS: [K, DH, { ...DH }, S], KS: [K, S] };
  const sec = (order) => ({ second: { '*': { spell: { ...L.spell(LH) }, thresholdPercent: 50, order } } });
  const hasHF = (c) => c.some((x) => x.heal === 'heal-friend');
  const ARMS = [
    { arm: 'base', f: (c) => c, lab: {} },
    { arm: 'hf70', f: (c) => c.map((x) => (x.heal === 'heal-friend' ? { ...x, healThr: 70 } : x)), lab: {}, need: hasHF },
    { arm: 'hf90', f: (c) => c.map((x) => (x.heal === 'heal-friend' ? { ...x, healThr: 90 } : x)), lab: {}, need: hasHF },
    { arm: 'all70', f: (c) => c.map((x) => ({ ...x, healThr: 70 })), lab: {} },
    ...['self', 'ally', 'urgency'].map((o) => ({ arm: `sec-${o}`, f: (c) => c, lab: sec(o), need: hasHF, secOnHF: true })),
    { arm: 'noTaunt', f: (c) => c.map((x) => ({ ...x, support: undefined })), lab: {} },
    { arm: 'supRes', f: (c) => c, lab: { supportReserve: 'heal' } },
    { arm: 'res-heal', f: (c) => c, lab: { reserve: 'heal' }, need: (c) => c.length > 2 },
    { arm: 'res-30', f: (c) => c, lab: { reserve: 30 }, need: (c) => c.length > 2 },
    { arm: 'assist-r1', f: (c) => c, lab: { assist: 'r1' }, need: (c) => c.length > 2 },
    { arm: 'assist-r2', f: (c) => c, lab: { assist: 'r2' }, need: (c) => c.length > 2 },
  ];
  for (const [cn, comp0] of Object.entries(COMPS)) for (const cr of (process.env.CREATURES ?? 'x3,x4,x5').split(',')) for (const a of ARMS) {
    if (process.env.ONLY_COMPS && !process.env.ONLY_COMPS.split(',').includes(cn)) continue;
    if (a.need && !a.need(comp0)) continue;
    if (process.env.ONLY_ARMS && !process.env.ONLY_ARMS.split(',').includes(a.arm)) continue;
    const comp = a.f(comp0).map(withMl);
    for (let si = 0; si < SEEDS; si++) {
      let lab = { ...a.lab, audit: true };
      if (a.secOnHF) { // o segundo slot só nos druidas com heal-friend: chave pelo id do ator
        const second = {}; comp.forEach((x, s) => { if (x.heal === 'heal-friend') second[`party:${s}`] = lab.second['*']; }); lab = { ...lab, second };
      }
      globalThis.__exp05 = lab; globalThis.__exp05acc = undefined;
      let t = 0, low = 0, downedMax = 0; const everDown = new Set();
      const r = L.party(comp, LEVEL, cr, `exp051p-${si}`, TICKS, 1, (st, _ev, view) => {
        t++;
        st.actors.forEach((x, i) => { if (x.health <= 0) { everDown.add(i); return; } if (x.health * 100 <= 25 * view.maxHealth[i]) low++; });
        downedMax = Math.max(downedMax, st.actors.filter((x) => x.health <= 0).length);
      });
      const ev = r.events; const n = comp.length;
      const taken = Array(n).fill(0), healedTo = Array(n).fill(0), manaBy = Array(n).fill(0);
      for (const e of ev) { if (e.kind === 'taken') taken[e.targetSlot] += e.damage; if (e.kind === 'heal') healedTo[e.targetSlot] += e.healed; if (e.kind === 'cast') manaBy[e.actorSlot] += e.mana; }
      row({ mode: 'party', ml: TAG, comp: cn, creature: cr, arm: a.arm, seed: si }, r, { ticks: t, lowActorTicks: low, everDown: everDown.size, downedMax, taken, healedTo, manaBy });
    }
  }
}
if (MODE === 'mana') {
  // A faixa morta: limiar da Mana Potion abaixo do custo do Healing Spell (VOC solo + KDS). mp30 é a base do EXP-05-1.
  const arms = [['mp30', { manaThr: 30 }, {}], ['mp50', { manaThr: 50 }, {}], ['mp70', { manaThr: 70 }, {}], ['mp30-healCost', { manaThr: 30 }, { manaPotRule: 'healCost' }]];
  for (const [vn, v] of Object.entries(VOC)) for (const cr of ['x2', 'x3']) for (const [an, spec, lab] of arms) for (let si = 0; si < SEEDS; si++) {
    globalThis.__exp05 = { ...lab, audit: true }; globalThis.__exp05acc = undefined;
    let t = 0, low = 0;
    const r = L.solo(withMl({ ...v, healThr: 50, ...spec }), LEVEL, cr, `exp051-${si}`, TICKS, 1, (st, _ev, view) => { t++; if (st.health * 100 <= 25 * view.maxHealth) low++; });
    row({ mode: 'solo', ml: TAG, voc: vn, creature: cr, arm: an, seed: si }, r, { ticks: t, lowTicks: low, minHp: 0, deathTick: null, manaPotLeft: 20 - r.events.filter((e) => e.kind === 'mana' && e.source === 'potion').length });
  }
}
console.log('ok', MODE);
