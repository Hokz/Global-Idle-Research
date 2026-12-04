// EXP-04-3: reserva de mana do Attack Spell na party COM cura própria (Light Healing, SELF; fatia 3d-β do main ea111dbd).
// Uso: node metrics.mjs <lab.bundle.mjs> <saida.jsonl> [seeds=10] [ticks=600]
import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out, nSeeds = '10', nTicks = '600'] = process.argv;
const L = await import(bundle);
const POL = { R0: undefined, Rheal: 'heal', R30: 30, R50: 50 };
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
writeFileSync(out, '');
const count = (ev, f) => ev.filter(f).length;
const COMPS = { SD: ['SORCERER', 'DRUID'], SDMS: ['SORCERER', 'DRUID', 'MONK', 'SORCERER'] };
const RUNS = [['noheal', 'R0', false], ...Object.keys(POL).map((p) => ['heal', p, true])];
for (const [cn, comp] of Object.entries(COMPS)) for (const cr of ['rat', 'x2', 'x3']) for (const [mode, pn, heal] of RUNS) {
  for (let si = 0; si < Number(nSeeds); si++) {
    globalThis.__exp042 = { reserve: POL[pn], audit: true }; globalThis.__exp042acc = undefined;
    const hc = comp.map((v) => L.healCost(v));
    let downedMax = 0, starved = 0, minHp = 1, t = 0; const everDown = new Set();
    const r = L.party(comp, 20, cr, `exp043-${si}`, Number(nTicks), 1, (st, _ev, view) => {
      t++;
      st.actors.forEach((a, i) => {
        const dead = a.health <= 0 || a.downed; if (dead) { everDown.add(i); return; }
        const f = a.health / view.maxHealth[i]; if (f < minHp) minHp = f;
        if (a.health * 100 <= L.HEAL_THRESHOLD * view.maxHealth[i] && a.mana < hc[i]) starved++;
      });
      downedMax = Math.max(downedMax, st.actors.filter((a) => a.health <= 0 || a.downed).length);
    }, heal);
    const ev = r.events;
    appendFileSync(out, JSON.stringify({ mode, comp: cn, creature: cr, policy: pn, seed: si, ticks: t, downedMax, everDown: everDown.size,
      wiped: r.state.ended ?? null, kills: count(ev, (e) => e.kind === 'kill'), healCasts: count(ev, (e) => e.kind === 'heal'),
      attackCasts: count(ev, (e) => e.kind === 'cast' && /strike|jab/.test(e.spell)), manaPotions: count(ev, (e) => e.kind === 'mana' && e.source === 'potion'),
      healthPotions: count(ev, (e) => e.kind === 'supply'), starvedActorTicks: starved, minHp: +minHp.toFixed(3),
      sha: sha({ e: ev, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }) }) + '\n');
  }
}
console.log('ok');
