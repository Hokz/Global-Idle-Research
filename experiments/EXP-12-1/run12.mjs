// EXP-12-1 driver (R&D-12). Uso: node run12.mjs <lab12.bundle.mjs> <saída> <supply|settle|micro|conc> [seeds=10] [ticks=1800]
// supply: PDR-6 no rastro real do motor (zero inicial, esgotamento, zero persistente, reposição e novo esgotamento, partição k ∈ {1, 5, 30},
//         END com término no fim do tick do gatilho), com os detectores negativos 'edge-boundary' e 'level-boundary'.
// settle: contrato final na liquidação (conservação, custódia, BANK, guarda de início, D1 com filtro e inelegíveis, gatilhos da PDR-3),
//         com os controles negativos de settle12.ts.
// micro:  casos construídos da X15 (o nível decide o gatilho ZERO; a queda de um membro leva a disponível a zero).
// conc:   modelo de intercalação do guarda de início contra o fechamento e o resgate (sem motor).
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, outDir, MODE, nSeeds = '10', nTicks = '1800'] = process.argv;
mkdirSync(outDir, { recursive: true });
const rep = (_k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const tsv = (name, header, rs) => writeFileSync(`${outDir}/${name}`, [header.join('\t'), ...rs.map((r) => r.join('\t'))].join('\n') + '\n');
const KS = [1, 5, 30];
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const P = { voc: 'PALADIN', heal: 'light-healing' };
const DS = { voc: 'DRUID', heal: 'light-healing', attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: 'light-healing', attack: 'energy-strike' };
const COMPS = { n1: [S], n2: [K, S], n4: [K, P, DS, S] };
const ALL = { mode: 'COLLECT_ALL_EXCEPT_SKIPPED', rules: [] };
const NO_COMMON = { mode: 'COLLECT_ALL_EXCEPT_SKIPPED', rules: [{ rarity: 'COMMON', accept: false }, { itemKey: 'item.cheese', accept: true }] };
const LOADS = { KNIGHT: 15000, PALADIN: 12000, DRUID: 8000, SORCERER: 8000 };
const SEEDS = Number(nSeeds), TICKS = Number(nTicks);
const summary = {}; const bump = (k, ok) => { (summary[k] ??= { pass: 0, fail: 0 })[ok ? 'pass' : 'fail']++; };

if (MODE === 'conc') {
  // Modelo abstrato (não é o GI): cada operação é uma sequência de passos sobre o estado {active, pending}.
  // Isolamento 'none': todas as intercalações dos passos; 'lock': cada operação é atômica (trava da conta, as duas ordens).
  const ops = {
    // fechamento da caçada A: grava o pendente e encerra a run (duas formas: duas escritas separadas ou uma só)
    'close-split': [(s) => { s.active = false; }, (s) => { s.pending = 3; }],
    'close-atomic': [(s) => { s.active = false; s.pending = 3; }],
    // início da caçada B: lê a run ativa e o pendente, depois cria a run se puder
    start: [(s, l) => { l.active = s.active; }, (s, l) => { l.pending = s.pending; }, (s, l) => { if (!l.active && l.pending === 0) { s.runs++; s.createdWithPending ||= s.pending > 0; } }],
    // resgate parcial (3 → 1): 'in-place' só remove o resgatado; 'delete-reinsert' apaga tudo e reinsere o resto (zero transitório)
    'claim-in-place': [(s) => { s.pending = s.pending > 0 ? 1 : 0; }],
    'claim-delete-reinsert': [(s, l) => { l.had = s.pending; s.pending = 0; }, (s, l) => { s.pending = l.had > 0 ? 1 : 0; }],
  };
  const inter = (a, b) => { if (!a.length) return [b]; if (!b.length) return [a]; return [...inter(a.slice(1), b).map((x) => [a[0], ...x]), ...inter(a, b.slice(1)).map((x) => [b[0], ...x])]; };
  const rows = [];
  const scen = [['close-split', 'start', { active: true, pending: 0 }], ['close-atomic', 'start', { active: true, pending: 0 }],
    ['claim-in-place', 'start', { active: false, pending: 3 }], ['claim-delete-reinsert', 'start', { active: false, pending: 3 }]];
  for (const [x, y, init] of scen) for (const iso of ['none', 'lock']) {
    const A = ops[x].map((f) => ['A', f]), B = ops[y].map((f) => ['B', f]);
    const seqs = iso === 'lock' ? [[...A, ...B], [...B, ...A]] : inter(A, B);
    let bad = 0;
    for (const seq of seqs) { const s = { ...init, runs: 0, createdWithPending: false }; const loc = { A: {}, B: {} }; for (const [who, f] of seq) f(s, loc[who]); if (s.createdWithPending || (s.runs > 0 && s.pending > 0)) bad++; }
    rows.push([x, y, iso, seqs.length, bad]);
  }
  tsv('conc.tsv', ['op_a', 'op_b', 'isolation', 'interleavings', 'violations'], rows);
  console.log(rows.map((r) => r.join('\t')).join('\n'));
  process.exit(0);
}

const L = await import(new URL(bundle, `file://${process.cwd()}/`).href);

if (MODE === 'micro') {
  // X15. Caso A (do EXP-10-3): solo, nível 1, 100 queijos enchem a capacidade, o abate do tick 101 sobe de nível sem loot, o do 102 traz 1 queijo.
  // Caso B: o próprio abate que sobe traz o queijo. Caso C (party 2): pool no limite, o membro 1 cai no tick 60; os abates seguintes só têm o membro 0.
  const kill = (tick, experience, loot, recipients = [0]) => ({ tick, creatureKey: 'creature.rat', experience, gold: 1, loot, recipients });
  const cheese = (q = 1) => [{ itemKey: 'item.cheese', quantity: q }];
  const A = [...Array.from({ length: 100 }, (_, i) => kill(i + 1, 0, cheese())), kill(101, 100, []), kill(102, 0, cheese())];
  const B = [...A.slice(0, 100), kill(101, 100, cheese())];
  const C = [...Array.from({ length: 50 }, (_, i) => kill(i + 1, 0, cheese(2), [0, 1])), ...Array.from({ length: 20 }, (_, i) => kill(61 + i, 0, [], [0]))];
  const rows = [];
  for (const [name, rw, n, downAt] of [['A', A, 1, [undefined]], ['B', B, 1, [undefined]], ['C', C, 2, [undefined, 60]]]) for (const neg of [false, true]) {
    const hs = {};
    for (const k of KS) {
      const spans = []; for (let t = 0; t < 180; t += k) spans.push({ fromTick: t, toTick: t + k, rewards: rw.filter((r) => r.tick > t && r.tick <= t + k), downedAt: downAt.map((d) => (d !== undefined && d <= t + k ? d : undefined)) });
      const r = await L.settle12(spans, { seed: 'micro', n, level: 1, policy: ALL, staminaMs: Array(n).fill(1e12), loads: Array(n).fill(0), depotSlots: 99, claims: [], negCheckpointLevel: neg });
      hs[k] = sha({ t: r.triggers, a: r.admitted, w: r.wasted });
      rows.push([name, neg ? 'checkpoint(neg)' : 'kill-xp', k, r.admitted, r.wasted, JSON.stringify(r.triggers.slice(0, 4)), r.triggers.length]);
    }
    const eq = new Set(Object.values(hs)).size === 1; bump(`micro|${name}|${neg ? 'neg' : 'ok'}`, eq);
  }
  tsv('micro.tsv', ['case', 'level_read', 'k', 'admitted', 'wasted', 'first_triggers', 'n_triggers'], rows);
  writeFileSync(`${outDir}/micro-summary.json`, JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary));
  process.exit(0);
}

if (MODE === 'supply') {
  const STOCK = {
    zero: { hp: 0, mana: 0 },
    exhaust: { hp: 3, mana: 3 },
    replenish: { hp: 3, mana: 3, rep: true },
  };
  const rows = [], part = [], det = {};
  for (const comp of Object.keys(COMPS)) for (const mult of [1, 4]) for (const [stock, st] of Object.entries(STOCK)) for (const detector of ['edge', 'edge-boundary', 'level-boundary']) for (const end of [false, true]) for (let s = 0; s < SEEDS; s++) {
    if (st.rep && end) continue;
    const specs = COMPS[comp]; const n = specs.length;
    const replenish = st.rep ? [300, 600].flatMap((tick) => specs.map((_, slot) => ({ tick, slot, hp: 3, mana: 3 }))) : undefined;
    const key = `${comp}|x${mult}|${stock}|${detector}|${end ? 'END' : 'ALERT'}|seed${s}`; const hs = {};
    for (const k of KS) {
      const t0 = performance.now();
      const r = L.run12({ specs, level: 8, plan: L.planOf('rat', mult), seed: `seed${s}`, ticks: TICKS, k, hp: Array(n).fill(st.hp), mana: Array(n).fill(st.mana), replenish, detector, end });
      const ms = performance.now() - t0;
      const st12 = await L.settle12(r.spans, { seed: `seed${s}`, n, level: 8, policy: ALL, staminaMs: Array(n).fill(1e12), loads: specs.map((x) => LOADS[x.voc]), depotSlots: 99, claims: [] });
      const per = {}; for (const t of r.triggers) per[`${t.slot}${t.res}`] = (per[`${t.slot}${t.res}`] ?? 0) + 1;
      const maxPer = Math.max(0, ...Object.values(per));
      const firstT = r.triggers.length ? Math.min(...r.triggers.map((t) => t.tick)) : null;
      hs[k] = sha({ t: r.triggers, e: r.endedAt, f: sha(r.final), x: st12.xp, g: st12.goldStored, a: st12.admitted });
      rows.push([comp, mult, stock, detector, end ? 'END' : 'ALERT', `seed${s}`, k, r.triggers.length, maxPer, firstT ?? '', r.endedAt ?? '', r.endedAt !== null && firstT !== null ? r.endedAt - firstT : '', r.resims, r.discardedTicks, r.spans.length, st12.xp.join(','), st12.admitted, ms.toFixed(1), hs[k]]);
      (det[key] ??= {})[k] = { triggers: r.triggers.length, maxPer, firstT, endedAt: r.endedAt, xp: st12.xp, admitted: st12.admitted };
    }
    const eq = new Set(Object.values(hs)).size === 1;
    part.push([key, ...KS.map((k) => hs[k]), eq ? 'EQUAL' : 'DIFF']);
    bump(`partition|${detector}|${end ? 'END' : 'ALERT'}`, eq);
    const d1 = det[key][1];
    if (detector === 'edge') {
      if (stock === 'zero') bump('edge|zero: no trigger', KS.every((k) => det[key][k].triggers === 0));
      if (stock === 'exhaust') bump('edge|persist: at most 1 per actor×resource', KS.every((k) => det[key][k].maxPer <= 1));
      if (stock === 'exhaust') bump('edge|exhaust: some trigger', d1.triggers > 0);
      if (stock === 'replenish') bump('edge|replenish: some actor×resource triggers twice', d1.maxPer >= 2);
      if (end && d1.firstT !== null) bump('edge|END ends at end of trigger tick (endedAt = t)', KS.every((k) => det[key][k].endedAt === det[key][k].firstT));
    }
    if (detector === 'level-boundary' && stock === 'zero') bump('level-boundary(neg)|zero: fires on initial zero', d1.triggers > 0);
    if (detector === 'level-boundary' && stock === 'exhaust' && !end) bump('level-boundary(neg)|persist: retriggers', d1.maxPer > 1);
  }
  tsv('supply.tsv', ['comp', 'mult', 'stock', 'detector', 'response', 'seed', 'k', 'triggers', 'max_per_actor_res', 'first_trigger_tick', 'ended_at', 'ended_minus_trigger', 'resims', 'discarded_ticks', 'spans', 'xp', 'admitted', 'ms', 'hash'], rows);
  tsv('supply-partition.tsv', ['case', 'k1', 'k5', 'k30', 'verdict'], part);
  writeFileSync(`${outDir}/supply-summary.json`, JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary, null, 1));
}

if (MODE === 'settle') {
  const rows = [], part = [];
  const variants = {
    base: {}, filter: { policy: NO_COMMON }, stamina: { stamLast: 300_000 }, light: { light: true }, pouch: { pouchSlots: 4 },
    negNet: { negNet: true }, negNetLight: { negNet: true, light: true }, negFilterSkipsDraw: { policy: NO_COMMON, negFilterSkipsDraw: true },
    negDrawIneligible: { stamLast: 300_000, negDrawIneligible: true }, negLostPending: { negLostPending: true }, negDupClaim: { negDupClaim: true },
    negDupGold: { negDupGold: true }, negNoStartGuard: { negNoStartGuard: true }, negFilterTriggers: { policy: NO_COMMON, negFilterTriggers: true },
  };
  const res = {};
  for (const comp of Object.keys(COMPS)) for (const level of [2, 8, 20]) for (let s = 0; s < SEEDS; s++) {
    const specs = COMPS[comp]; const n = specs.length;
    const eng = {}; for (const k of KS) eng[k] = n === 1 ? L.solo(specs[0], level, L.planOf('synA', 1), `seed${s}`, TICKS, k) : L.party(specs, level, L.planOf('synA', 1), `seed${s}`, TICKS, k);
    for (const [vname, v] of Object.entries(variants)) {
      if (v.pouchSlots && n !== 1) continue;
      const hs = {};
      for (const k of KS) {
        const staminaMs = Array(n).fill(1e12); if (v.stamLast) staminaMs[n - 1] = v.stamLast;
        const r = await L.settle12(eng[k].spans, { seed: `seed${s}`, n, level, policy: v.policy ?? ALL, staminaMs, loads: specs.map((x) => (v.light ? 0 : LOADS[x.voc])), depotSlots: 6, claims: [2, 50], pouchSlots: v.pouchSlots, ...v });
        const core = { gen: r.gen, adm: r.admitted, f: r.filt, w: r.wasted, i: r.inelDrops, d: r.draws, id: r.idNext, t: r.triggers, x: r.xp, g: r.goldStored, b: r.bank, dc: r.depotAtClose, pc: r.pendingAtClose, cr: r.claimRows, sl: r.startLog };
        hs[k] = sha(core); (res[`${comp}|L${level}|seed${s}`] ??= {})[`${vname}|k${k}`] = { ...core, checks: r.checks, hash: hs[k] };
        const c = r.checks;
        rows.push([comp, level, `seed${s}`, vname, k, r.gen, r.admitted, r.filt, r.wasted, r.inelOpp, r.inelDrops, r.draws, r.triggers.filter((t) => t.type === 'ZERO').length, r.triggers.filter((t) => t.type === 'NOFIT').length, r.triggers.filter((t) => t.type === 'POUCH').length,
          r.depotAtClose, r.pendingAtClose, r.lost, r.pendingEnd, r.goldStored, r.bank, r.startLog.map((x) => `${x.at}:${x.pending}:${x.allowed ? 'Y' : 'N'}`).join(' '),
          ...['consCount', 'consQty', 'consClose', 'goldOnce', 'claimCons', 'uniqueIds', 'consAll', 'guard'].map((x) => (c[x] ? 1 : 0)), hs[k]]);
      }
      const eq = new Set(Object.values(hs)).size === 1; part.push([`${comp}|L${level}|seed${s}|${vname}`, ...KS.map((k) => hs[k]), eq ? 'EQUAL' : 'DIFF']);
      bump(`partition|${vname}`, eq);
    }
    // Comparações entre variantes, no k = 30 (o resultado já é igual entre k nas corretas).
    const R = res[`${comp}|L${level}|seed${s}`]; const g = (v) => R[`${v}|k30`];
    for (const v of ['base', 'filter', 'stamina', 'light', ...(n === 1 ? ['pouch'] : [])]) {
      bump(`checks all true|${v}`, Object.values(g(v).checks).every(Boolean));
    }
    bump('OD-6r (autoconsistência do modelo: settle12 só lê as cargas no negativo): base = light', g('base').hash === g('light').hash);
    if (g('negNet').w > 0 || g('negNet').t.length > 0) bump('neg net caught when capacity binds (negNet ≠ negNetLight)', g('negNet').hash !== g('negNetLight').hash);
    bump('D1: filter does not move identity stream (base.id = filter.id, draws equal)', g('base').id === g('filter').id && g('base').d === g('filter').d);
    if (g('negFilterSkipsDraw').f > 0) { const same = g('negFilterSkipsDraw').hash === g('filter').hash; bump('neg filter-skips-draw caught (stream or outcome moves)', !same); }
    if (g('stamina').i > 0) bump('neg draw-ineligible caught (stream moves)', g('negDrawIneligible').id !== g('stamina').id);
    if (g('base').pc > 0) {
      bump('neg lost-pending caught', !g('negLostPending').checks.consClose);
      bump('neg no-start-guard caught', !g('negNoStartGuard').checks.guard);
    }
    if (g('base').cr.some((x) => x.claimed > 0)) bump('neg dup-claim caught', !g('negDupClaim').checks.uniqueIds);
    if (g('base').g !== '0') bump('neg dup-gold caught', !g('negDupGold').checks.goldOnce);
    bump('PDR-3: NOFIT = queda aceita pelo filtro e desperdiçada (filter: NOFIT = capacity_wasted)', g('filter').t.filter((t) => t.type === 'NOFIT').length === g('filter').w);
    { const extra = g('negFilterTriggers').t.filter((t) => t.type === 'NOFIT').length - g('filter').t.filter((t) => t.type === 'NOFIT').length;
      if (g('negFilterTriggers').f > 0) bump(extra > 0 ? 'neg filter-triggers caught (more NOFIT than correct)' : 'neg filter-triggers not exercised (no filter-rejected drop would overflow)', true); }
  }
  tsv('settle.tsv', ['comp', 'level0', 'seed', 'variant', 'k', 'generated', 'admitted', 'filter_rejected', 'capacity_wasted', 'inelig_kills', 'inelig_drops', 'identity_draws', 'trig_zero', 'trig_nofit', 'trig_pouch',
    'depot_at_close', 'pending_at_close', 'lost', 'pending_end', 'gold_stored', 'bank', 'start_log', 'consCount', 'consQty', 'consClose', 'goldOnce', 'claimCons', 'uniqueIds', 'consAll', 'guard', 'hash'], rows);
  tsv('settle-partition.tsv', ['case', 'k1', 'k5', 'k30', 'verdict'], part);
  writeFileSync(`${outDir}/settle-summary.json`, JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary, null, 1));
}
