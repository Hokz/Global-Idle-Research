// EXP-06-1 (R&D-06): as decisões de produto do PO de 2026-12-03 15:30 juntas — RIP-0014 B (piso ofensivo configurável, padrão 0%),
// RIP-0015 C (Mana Potion para permitir a cura necessária) e RIP-0016 ("at or below", já é o código) — no motor do main ea111dbd.
// Uso: node run.mjs <lab6.bundle.mjs> <saida.jsonl> <solo|party|ally|cg|cgp> [seeds=20] [ticks=600]   (STOCK=60: estoque de Mana Potion no solo)
//   ML=real (Magic Level ILUSTRATIVO do laboratório), ONLY_COMPS, ONLY_LEVELS, ONLY_VOCS filtram.
import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out, MODE, nSeeds = '20', nTicks = '600'] = process.argv;
const L = await import(bundle);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
writeFileSync(out, '');
const TICKS = Number(nTicks), SEEDS = Number(nSeeds);
const ML = process.env.ML === 'real' ? { DRUID: 15, SORCERER: 15, PALADIN: 8, KNIGHT: 4 } : {};
const withMl = (sp) => ({ ...sp, ...(ML[sp.voc] ? { ml: ML[sp.voc] } : {}) });
const TAG = process.env.ML === 'real' ? 'mlReal' : 'ml0';
const only = (env, v) => !process.env[env] || process.env[env].split(',').includes(String(v));
const LH = 'light-healing';

// Ordem das ações por ator e tick (no S5 a party carimba supply e mana com targetSlot = quem age; cast e heal com actorSlot) (PO: "preserve existing action ordering"): Health Potion (supply) → Healing Spell → Mana Potion
// → Support → Attack. Conta violações nos eventos (o golpe corpo a corpo do S2 e o movimento não entram).
const HEALS = new Set(['spell.light-healing', 'spell.wound-cleansing', 'spell.heal-friend']);
function rank(e) {
  if (e.kind === 'supply') return 1;
  if (e.kind === 'cast') return HEALS.has(e.spell) ? 2 : e.spell === 'spell.challenge' ? 4 : 5;
  if (e.kind === 'heal') return 2;
  if (e.kind === 'mana' && e.source === 'potion') return 3;
  return 0;
}
function orderViolations(ev) {
  let bad = 0; const last = new Map();
  for (const e of ev) { const r = rank(e); if (!r) continue; const who = e.kind === 'supply' || e.kind === 'mana' ? e.targetSlot : e.actorSlot; const k = `${e.tick}:${who ?? 0}`; if ((last.get(k) ?? 0) > r) bad++; last.set(k, Math.max(last.get(k) ?? 0, r)); }
  return bad;
}
function sums(ev) {
  const casts = {}, mana = {}; let dmg = 0, spellDmg = 0;
  for (const e of ev) {
    if (e.kind === 'cast') { casts[e.spell] = (casts[e.spell] ?? 0) + 1; mana[e.spell] = (mana[e.spell] ?? 0) + e.mana; }
    if (e.kind === 'hit') { dmg += e.damage; if (e.attack === 'SPELL') spellDmg += e.damage; }
  }
  return { kills: ev.filter((e) => e.kind === 'kill').length, casts, mana, dmg, spellDmg,
    hpPotions: ev.filter((e) => e.kind === 'supply').length, manaPotions: ev.filter((e) => e.kind === 'mana' && e.source === 'potion').length,
    orderBad: orderViolations(ev) };
}
function row(base, r, extra) {
  const acc = globalThis.__exp05acc ?? {};
  appendFileSync(out, JSON.stringify({ ...base, ...extra, ended: r.state.ended ?? null, ...sums(r.events), acc,
    sha: sha({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }) }) + '\n');
}

if (MODE === 'solo' || MODE === 'cg') {
  // PALADIN sem Attack Spell no conteúdo atual do kit do laboratório (como no EXP-05-1).
  const VOC = {
    SORCERER: { voc: 'SORCERER', heal: LH, attack: 'energy-strike' },
    DRUID: { voc: 'DRUID', heal: LH, attack: 'ice-strike' },
    KNIGHT: { voc: 'KNIGHT', heal: 'wound-cleansing' },
    PALADIN: { voc: 'PALADIN', heal: LH },
  };
  // Modo `cg` (lab63): HIPÓTESE C-g = C-a só quando a regeneração levaria mais de N s para pagar a cura (N = 10, 20, 30).
  const STOCK = Number(process.env.STOCK ?? 20);
  const ARMS = MODE === 'cg' ? [10, 20, 30].map((n) => [`C-g${n}`, { manaPotRule: 'C-g', cGapS: n }]) : [
    ['base', {}], ['C-a', { manaPotRule: 'C-a' }], ['C-b', { manaPotRule: 'C-b' }], ['C-noElig', { manaPotRule: 'healCost' }],
    ['R30', { reserve: 30 }], ['C-a+R30', { manaPotRule: 'C-a', reserve: 30 }],
  ];
  for (const level of [8, 13, 20]) for (const [vn, v] of Object.entries(VOC)) for (const cr of ['rat', 'x2', 'x3']) for (const mt of [30, 50]) for (const [an, lab] of ARMS) {
    if (!only('ONLY_LEVELS', level) || !only('ONLY_VOCS', vn)) continue;
    if (an.includes('R30') && !v.attack) continue; // o piso só age no Attack Spell
    for (let si = 0; si < SEEDS; si++) {
      globalThis.__exp05 = { ...lab, audit: true }; globalThis.__exp05acc = undefined;
      let t = 0, low = 0, deathTick = null;
      const r = L.solo(withMl({ ...v, healThr: 50, manaThr: mt, manaPotions: STOCK }), level, cr, `exp061-${si}`, TICKS, 1, (st, _ev, view) => {
        t++; if (st.health * 100 <= 25 * view.maxHealth) low++; if (st.ended === 'DIED' && deathTick === null) deathTick = t;
      });
      row({ mode: 'solo', ml: TAG, level, voc: vn, creature: cr, manaThr: mt, arm: STOCK === 20 ? an : `${an}@${STOCK}`, seed: si }, r, { ticks: t, lowTicks: low, deathTick });
    }
  }
}

if (MODE === 'party' || MODE === 'ally' || MODE === 'cgp') {
  const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
  const DH = { voc: 'DRUID', heal: 'heal-friend', attack: 'ice-strike' };
  const DS = { voc: 'DRUID', heal: LH, attack: 'ice-strike' };
  const S = { voc: 'SORCERER', heal: LH, attack: 'energy-strike' };
  // Ordem de assento: o Slot 0 é o Frontline (Knight). `KSD`/`KSDD` põem o druida depois do feiticeiro (configuração, não regra).
  const COMPS = { KDS: [K, DH, S], KSD: [K, S, DH], KDsS: [K, DS, S], KDDS: [K, DH, { ...DH }, S], KS: [K, S] };
  const by = (comp, pred, v) => Object.fromEntries(comp.map((x, s) => [`party:${s}`, x]).filter(([, x]) => pred(x)).map(([id]) => [id, v]));
  // Modo `ally` (lab62): HIPÓTESE da Mana Potion no aliado (vBot/nExBot), comparada com `C-a` nos mesmos cenários.
  const ARMS = MODE === 'cgp' ? [['C-g20', () => ({ manaPotRule: 'C-g', cGapS: 20 })], ['C-g20+R30', () => ({ manaPotRule: 'C-g', cGapS: 20, reserve: 30 })]] : MODE === 'ally' ? [['C-a', () => ({ manaPotRule: 'C-a' })], ['C-a+MPally', () => ({ manaPotRule: 'C-a', manaPotAlly: true })]] : [
    ['base', () => ({})], ['C-a', () => ({ manaPotRule: 'C-a' })], ['C-b', () => ({ manaPotRule: 'C-b' })],
    ['R30', () => ({ reserve: 30 })], ['C-a+R30', () => ({ manaPotRule: 'C-a', reserve: 30 })],
    ['C-a+R30dps', (c) => ({ manaPotRule: 'C-a', reserveBy: by(c, (x) => x.voc === 'SORCERER', 30) })],
    ['C-a+R30heal', (c) => ({ manaPotRule: 'C-a', reserveBy: by(c, (x) => x.heal === 'heal-friend', 30) })],
  ];
  const creatures = process.env.ML === 'real' ? ['x5', 'x6', 'x8'] : ['x3', 'x4', 'x5'];
  for (const level of [18, 20]) for (const [cn, comp0] of Object.entries(COMPS)) for (const cr of creatures) for (const [an, labOf] of ARMS) {
    if (!only('ONLY_COMPS', cn) || !only('ONLY_LEVELS', level)) continue;
    if (an === 'C-a+R30heal' && !comp0.some((x) => x.heal === 'heal-friend')) continue;
    if ((cn === 'KSD') && !['base', 'C-a', 'C-g20'].includes(an)) continue;
    const comp = comp0.map(withMl);
    for (let si = 0; si < SEEDS; si++) {
      globalThis.__exp05 = { ...labOf(comp0), audit: true }; globalThis.__exp05acc = undefined;
      let t = 0, low = 0; const everDown = new Set();
      const r = L.party(comp, level, cr, `exp061p-${si}`, TICKS, 1, (st, _ev, view) => {
        t++; st.actors.forEach((x, i) => { if (x.health <= 0) { everDown.add(i); return; } if (x.health * 100 <= 25 * view.maxHealth[i]) low++; });
      });
      const n = comp.length; const taken = Array(n).fill(0), manaPotBy = Array(n).fill(0), dmgBy = Array(n).fill(0);
      for (const e of r.events) {
        if (e.kind === 'taken') taken[e.targetSlot] += e.damage;
        if (e.kind === 'mana' && e.source === 'potion') manaPotBy[e.targetSlot ?? 0] += 1;
        if (e.kind === 'hit') dmgBy[e.actorSlot ?? 0] += e.damage;
      }
      row({ mode: 'party', ml: TAG, level, comp: cn, creature: cr, arm: an, seed: si }, r, { ticks: t, lowActorTicks: low, everDown: everDown.size, taken, manaPotBy, dmgBy });
    }
  }
}
console.log('ok', MODE);
