// EXP-04-2: reserva de mana do Attack Spell (solo, com cura) e dano desperdiçado (solo e party).
// Uso: node metrics.mjs <lab.bundle.mjs> <saida.jsonl> [seeds=10]
import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out, nSeeds = '10'] = process.argv;
const L = await import(bundle);
const POL = { R0: undefined, Rheal: 'heal', R30: 30, R50: 50 };
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
writeFileSync(out, '');
const count = (ev, f) => ev.filter(f).length;
function summary(r) {
  const ev = r.events;
  return { kills: count(ev, (e) => e.kind === 'kill'), attackCasts: count(ev, (e) => e.kind === 'cast' && /strike|jab/.test(e.spell)),
    healCasts: count(ev, (e) => e.kind === 'heal'), manaPotions: count(ev, (e) => e.kind === 'mana' && e.source === 'potion'),
    healthPotions: count(ev, (e) => e.kind === 'supply'), ended: r.state.ended ?? null,
    acc: globalThis.__exp042acc ?? null, sha: sha({ e: ev, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }) };
}
const only = process.env.MODE;
if (!only || only === 'solo') for (const v of ['SORCERER', 'DRUID', 'MONK']) for (const level of [15, 20]) for (const cr of (process.env.CREATURES ?? 'rat,x2,x3').split(',')) for (const [pn, rv] of Object.entries(POL)) {
  for (let si = 0; si < Number(nSeeds); si++) {
    globalThis.__exp042 = { reserve: rv, audit: true }; globalThis.__exp042acc = undefined;
    const hc = L.healCost(v); let minHp = 1, starved = 0, potionsOut = null, t = 0;
    const r = L.solo(v, level, cr, `exp042-${si}`, 600, 1, (st, ev, view) => {
      t++; const f = st.health / view.maxHealth; if (f < minHp) minHp = f;
      if (st.health * 100 <= L.HEAL_THRESHOLD * view.maxHealth && st.mana < hc) starved++;
      if (potionsOut === null && view.kit.manaPotionCharges <= 0) potionsOut = t;
    });
    appendFileSync(out, JSON.stringify({ mode: 'solo', voc: v, level, creature: cr, policy: pn, seed: si, ticks: t, minHp: +minHp.toFixed(3), starved, potionsOut, ...summary(r) }) + '\n');
  }
}
const COMPS = { SD: ['SORCERER', 'DRUID'], SDMS: ['SORCERER', 'DRUID', 'MONK', 'SORCERER'] };
if (!only || only === 'party') for (const [cn, comp] of Object.entries(COMPS)) for (const cr of ['rat', 'x3']) for (const pn of ['R0', 'R30', 'R50']) {
  for (let si = 0; si < Number(nSeeds); si++) {
    globalThis.__exp042 = { reserve: POL[pn], audit: true }; globalThis.__exp042acc = undefined;
    let downed = 0;
    const r = L.party(comp, 20, cr, `exp042-${si}`, 300, 1, (st) => { downed = Math.max(downed, st.actors.filter((a) => a.health <= 0 || a.downed).length); });
    appendFileSync(out, JSON.stringify({ mode: 'party', comp: cn, level: 20, creature: cr, policy: pn, seed: si, downed, ...summary(r) }) + '\n');
  }
}
console.log('ok');
