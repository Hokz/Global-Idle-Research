// EXP-12-2 (R&D-12): gatilhos de suprimento da PDR-6 (transição positivo → zero, lida do rastro de eventos) sob as regras de mana
// aprovadas, no motor do EXP-06-1 (cópia do main ea111dbd com flags; lab63 = make.py final): base, RIP-0015 C-g20, RIP-0014 piso 30, e os dois.
// Uso: node run122.mjs <lab63.bundle.mjs> <saída> [seeds=20] [ticks=600]
// Mede: partição k ∈ {1, 5, 30} dos gatilhos (tick, ator, recurso); o deslocamento do primeiro esgotamento de Mana Potion por regra;
// gatilhos de atores diferentes no mesmo tick (o que a deduplicação do Architect precisa tratar); HP e Mana do mesmo ator no mesmo tick.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, outDir, nSeeds = '20', nTicks = '600'] = process.argv;
const L = await import(new URL(bundle, `file://${process.cwd()}/`).href);
mkdirSync(outDir, { recursive: true });
const sha = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const LH = 'light-healing';
const ARMS = { base: {}, 'C-g20': { manaPotRule: 'C-g', cGapS: 20 }, R30: { reserve: 30 }, 'C-g20+R30': { manaPotRule: 'C-g', cGapS: 20, reserve: 30 } };
const SOLO = { S: { voc: 'SORCERER', heal: LH, attack: 'energy-strike' }, D: { voc: 'DRUID', heal: LH, attack: 'ice-strike' }, K: { voc: 'KNIGHT', heal: 'wound-cleansing' } };
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' }, DH = { voc: 'DRUID', heal: 'heal-friend', attack: 'ice-strike' }, S = { voc: 'SORCERER', heal: LH, attack: 'energy-strike' };
const PARTY = { KDS: [K, DH, S], KS: [K, S] };
function triggers(events, n, hp, mana, party) {
  const prev = Array.from({ length: n }, () => ({ HP: hp, MANA: mana })); const out = [];
  for (const e of events) {
    const res = e.kind === 'supply' ? 'HP' : e.kind === 'mana' && e.source === 'potion' ? 'MANA' : null; if (!res) continue;
    const s = party ? e.targetSlot : 0; if (prev[s][res] > 0 && e.remaining === 0) out.push({ tick: e.tick, slot: s, res }); prev[s][res] = e.remaining;
  }
  return out;
}
const rows = [], sum = {}; const bump = (k, ok) => { (sum[k] ??= { pass: 0, fail: 0 })[ok ? 'pass' : 'fail']++; };
const STOCKS = [[3, 3], [0, 3], [3, 0]];
for (const [arm, flags] of Object.entries(ARMS)) for (let s = 0; s < Number(nSeeds); s++) for (const [hp, mana] of STOCKS) {
  const cases = [
    ...Object.entries(SOLO).flatMap(([vn, v]) => ['x2', 'x3'].map((cr) => [`solo-${vn}-${cr}`, 1, (k) => L.solo({ ...v, healThr: 50, manaThr: 30, manaPotions: mana, hpPotions: hp }, 13, cr, `exp122-${s}`, Number(nTicks), k)])),
    ...Object.entries(PARTY).map(([cn, comp]) => [`party-${cn}-x3`, comp.length, (k) => L.party(comp.map((x) => ({ ...x, manaPotions: mana, hpPotions: hp })), 18, 'x3', `exp122p-${s}`, Number(nTicks), k)]),
  ];
  for (const [cname, n, run] of cases) {
    const hs = {}; let t1 = null;
    for (const k of [1, 5, 30]) {
      globalThis.__exp05 = { ...flags }; globalThis.__exp05acc = undefined;
      const r = run(k); const tr = triggers(r.events, n, hp, mana, n > 1);
      hs[k] = sha({ tr, st: r.state.tick, d: r.draws }); if (k === 1) t1 = tr;
    }
    const eq = new Set(Object.values(hs)).size === 1; bump(`partition|${arm}`, eq);
    const byTick = new Map(); for (const t of t1) byTick.set(t.tick, [...(byTick.get(t.tick) ?? []), t]);
    const sameTickMulti = [...byTick.values()].filter((v) => v.length > 1).length;
    const sameActorHpMana = [...byTick.values()].filter((v) => v.some((a) => v.some((b) => a.slot === b.slot && a.res !== b.res))).length;
    const firstMana = t1.filter((t) => t.res === 'MANA').map((t) => t.tick)[0] ?? '';
    const firstHp = t1.filter((t) => t.res === 'HP').map((t) => t.tick)[0] ?? '';
    if (hp === 0) bump('zero HP stock: no HP trigger', !t1.some((t) => t.res === 'HP'));
    if (mana === 0) bump('zero Mana stock: no MANA trigger', !t1.some((t) => t.res === 'MANA'));
    bump('same actor HP+MANA same tick: never (shared potion cooldown)', sameActorHpMana === 0);
    rows.push([arm, `seed${s}`, cname, hp, mana, t1.length, firstHp, firstMana, sameTickMulti, sameActorHpMana, eq ? 'EQUAL' : 'DIFF', hs[1]]);
  }
}
writeFileSync(`${outDir}/supply-rules.tsv`, [['arm', 'seed', 'case', 'hp0', 'mana0', 'triggers', 'first_hp_tick', 'first_mana_tick', 'ticks_with_multi_triggers', 'same_actor_hp_mana_tick', 'partition', 'hash_k1'].join('\t'), ...rows.map((r) => r.join('\t'))].join('\n') + '\n');
writeFileSync(`${outDir}/supply-rules-summary.json`, JSON.stringify(sum, null, 1)); console.log(JSON.stringify(sum, null, 1));
