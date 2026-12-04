// EXP-08-1 (R&D-08). Uso: node run.mjs <lab.bundle.mjs> <pasta-de-saída> <grid|parity|partition|bench> [seeds] [ticks]
// grid:      motor de party do PR #143 (n = 1..4, nível 20, ML0) × dano ×1/×4 (×4 SINTÉTICO) × loot 'rat' (autorado) / 'synA' (SINTÉTICO);
//            sobre cada registro do motor, variantes de liquidação: V0 = produção (D1, ordem de slot); rr/ll = ordens de LABORATÓRIO;
//            D2/D3 = desenhos rejeitados; pol = Loot Policy do slot 0 recusando FOOD e a lança; stam = slot 0 com 20 min de Stamina.
// parity:    motor SOLO; caminho solo (réplica de run.ts) × caminho de party com um ator (placeDrop real), com Stamina ampla e esgotável.
// partition: o mesmo registro em spans k ∈ {1, 5, 30}; motor e liquidação devem coincidir.
// bench:     tempo puro da liquidação por queda e do motor por hora de caçada.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, outDir, MODE, nSeeds = '10', nTicks = '3600'] = process.argv;
const L = await import(new URL(bundle, `file://${process.cwd()}/`).href);
mkdirSync(outDir, { recursive: true });
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const SEEDS = Number(nSeeds), TICKS = Number(nTicks);
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' }; // nível 20: Exeta Res permitido (SPEC :1360)
const P = { voc: 'PALADIN', heal: 'light-healing' };
const DS = { voc: 'DRUID', heal: 'light-healing', attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: 'light-healing', attack: 'energy-strike' };
const COMPS = { n1: [K], n2: [K, S], n3: [K, DS, S], n4: [K, P, DS, S] };
// Carga inicial SINTÉTICA (centésimos de onça): equipamento + poções. Capacity no nível 20 = 59 000.
const LOAD = { KNIGHT: 15000, PALADIN: 12000, DRUID: 8000, SORCERER: 8000 };
const ALL = { mode: 'COLLECT_ALL_EXCEPT_SKIPPED', rules: [] };
const NO_COMMODITY = { mode: 'COLLECT_ALL_EXCEPT_SKIPPED', rules: [{ category: 'FOOD', accept: false }, { itemKey: 'item.spear', accept: false }] };
const LEVEL = 20;
const members = (specs, over = {}) => specs.map((sp, s) => ({ characterId: `c${s}`, level: LEVEL, baseLoad: LOAD[sp.voc], policy: ALL, staminaMs: 1e9, activated: true, ...(over[s] ?? {}) }));
const VARIANTS = {
  V0: { opt: {}, over: {} },
  rr: { opt: { order: 'roundRobin' }, over: {} },
  ll: { opt: { order: 'leastLoaded' }, over: {} },
  pol: { opt: {}, over: { 0: { policy: NO_COMMODITY } } },
  stam: { opt: {}, over: { 0: { staminaMs: 1_200_000 } } },
  D2: { opt: { draw: 'D2' }, over: {} },
  D2pol: { opt: { draw: 'D2' }, over: { 0: { policy: NO_COMMODITY } } },
  D2stam: { opt: { draw: 'D2' }, over: { 0: { staminaMs: 1_200_000 } } },
  D3: { opt: { draw: 'D3' }, over: {} },
  D3pol: { opt: { draw: 'D3' }, over: { 0: { policy: NO_COMMODITY } } },
  D3stam: { opt: { draw: 'D3' }, over: { 0: { staminaMs: 1_200_000 } } },
};
const idSeq = (r) => r.drops.map((d) => (d.rarity === null ? null : `${d.rarity}|${d.affixes}`));
function summarize(r, spans, n) {
  const dropped = spans.flatMap((s) => s.rewards).reduce((t, x) => t + x.loot.reduce((u, l) => u + l.quantity, 0), 0);
  const G = spans.flatMap((s) => s.rewards).reduce((t, x) => t + BigInt(x.gold), 0n);
  const by = (k) => r.drops.filter((d) => d.kind === k);
  const sk = by('skipped');
  const placedPerSlot = Array(n).fill(0), valuePerSlot = Array(n).fill(0);
  for (const d of by('placed')) { placedPerSlot[d.slot] += d.qty; valuePerSlot[d.slot] += d.value; }
  const pouchQty = r.pouch.flat().reduce((t, x) => t + x.quantity, 0);
  const placedQty = by('placed').reduce((t, d) => t + d.qty, 0);
  const firstSkip = sk.filter((d) => d.reason !== 'policy')[0]?.tick ?? null;
  return {
    drops: r.drops.length, droppedQty: dropped, placedQty, skippedQty: sk.reduce((t, d) => t + d.qty, 0), ineligibleQty: by('ineligible').reduce((t, d) => t + d.qty, 0),
    skipPolicy: sk.filter((d) => d.reason === 'policy').length, skipSpace: sk.filter((d) => d.reason === 'no-space').length, skipCap: sk.filter((d) => d.reason === 'over-capacity').length,
    pooledRoom: sk.filter((d) => d.pooledRoom).length, outsiderRoom: r.drops.filter((d) => d.outsiderRoom).length,
    valueDropped: r.drops.reduce((t, d) => t + d.value, 0), valuePlaced: by('placed').reduce((t, d) => t + d.value, 0), valueSkipped: sk.reduce((t, d) => t + d.value, 0),
    valueEvictable: sk.filter((d) => d.evictable).reduce((t, d) => t + d.value, 0), firstSkipTick: firstSkip,
    placedPerSlot, valuePerSlot, gold: r.gold.map(String), goldPosted: String(r.goldPosted), goldUnrewarded: String(r.goldUnrewarded), G: String(G),
    identityDraws: r.identityDraws, attempts: r.attempts,
    conserveItems: placedQty + sk.reduce((t, d) => t + d.qty, 0) + by('ineligible').reduce((t, d) => t + d.qty, 0) === dropped && pouchQty === placedQty,
    conserveGold: r.goldPosted + r.goldUnrewarded === G,
    hash: sha({ d: r.drops, g: r.gold, p: r.pouch }),
  };
}

if (MODE === 'grid') {
  const rows = [];
  for (const [comp, specs] of Object.entries(COMPS)) for (const mult of [1, 4]) for (const loot of ['rat', 'synA']) for (let i = 0; i < SEEDS; i++) {
    const seed = `rd8-${i}`; const t0 = Date.now();
    const eng = specs.length === 1 ? L.solo(specs[0], LEVEL, L.planOf(loot, mult), seed, TICKS, 30) : L.party(specs, LEVEL, L.planOf(loot, mult), seed, TICKS, 30); // n = 1: motor solo (o de party exige 2..4)
    const engMs = Date.now() - t0; const n = specs.length;
    const downs = eng.spans.at(-1).downedAt.map((x) => x ?? null);
    const kills = eng.spans.reduce((t, s) => t + s.rewards.length, 0);
    const lastTick = eng.spans.at(-1).toTick;
    const res = {};
    for (const [v, { opt, over }] of Object.entries(VARIANTS)) {
      const t1 = performance.now();
      const r = await L.settleRun(eng.spans, members(specs, over), { seed, ...opt });
      const ms = performance.now() - t1;
      res[v] = { ...summarize(r, eng.spans, n), settleMs: Math.round(ms * 100) / 100, ids: idSeq(r) };
    }
    // Só as quedas que têm identidade sorteada nas DUAS variantes (uma queda sem candidato não tem identidade em D1/D2/D3).
    // Oráculo POOLED (DOMAIN_MODEL.md §5.7: um orçamento só): um ator virtual com a soma das Capacities, das cargas e dos espaços.
    // Só onde o conjunto de candidatos nunca muda (sem queda; Stamina ampla), para que o oráculo seja comparável.
    if (n > 1 && downs.every((d) => d === null)) {
      const ms = members(specs); const capSum = ms.reduce((t, m) => t + L.capacityFor(m.level), 0);
      const virt = [{ characterId: 'pool', level: 1 + (capSum - L.capacityFor(1)) / 1000, baseLoad: ms.reduce((t, m) => t + m.baseLoad, 0), policy: ALL, staminaMs: 1e9, activated: true }];
      const pspans = eng.spans.map((sp) => ({ ...sp, rewards: sp.rewards.map((rw) => ({ ...rw, recipients: [0] })), downedAt: [undefined] }));
      const r = await L.settleRun(pspans, virt, { seed, pouchSpaces: 20 * n });
      res.pool = { ...summarize(r, pspans, 1), ids: idSeq(r) };
    }
    const diff = (a, b) => res[a].ids.reduce((t, x, j) => t + (x !== null && res[b].ids[j] !== null && x !== res[b].ids[j] ? 1 : 0), 0);
    const inv = { D1_pol: diff('pol', 'V0'), D1_stam: diff('stam', 'V0'), D1_rr: diff('rr', 'V0'), D1_ll: diff('ll', 'V0'),
      D2_pol: diff('D2pol', 'D2'), D2_stam: diff('D2stam', 'D2'), D3_pol: diff('D3pol', 'D3'), D3_stam: diff('D3stam', 'D3') };
    for (const v of Object.keys(res)) delete res[v].ids;
    rows.push({ comp, n, mult, loot, seed, ticks: lastTick, kills, downs, engMs, ended: eng.ended, inv, res, engineHash: sha(eng.spans) });
    process.stderr.write(`${comp} x${mult} ${loot} ${seed} kills=${kills} eng=${engMs}ms\n`);
  }
  writeFileSync(`${outDir}/grid.json`, JSON.stringify(rows, rep, 0));
}

if (MODE === 'parity') {
  const rows = [];
  for (const loot of ['rat', 'synA']) for (const staminaMs of [1e9, 1_200_000]) for (let i = 0; i < SEEDS; i++) {
    const seed = `rd8-solo-${i}`;
    const eng = L.solo(K, LEVEL, L.planOf(loot, 1), seed, TICKS, 30);
    const m = members([K], { 0: { staminaMs } });
    const solo = await L.settleRun(eng.spans, m, { seed, path: 'soloReplica' });
    const p1 = await L.settleRun(eng.spans, m, { seed });
    const d3 = await L.settleRun(eng.spans, m, { seed, draw: 'D3' });
    const same = (a, b) => sha({ d: a.drops, g: a.gold, p: a.pouch, x: a.identityDraws }) === sha({ d: b.drops, g: b.gold, p: b.pouch, x: b.identityDraws });
    const exhaustedKills = solo.drops.filter((d) => d.kind === 'ineligible').length;
    rows.push({ loot, staminaMs, seed, kills: eng.spans.reduce((t, s) => t + s.rewards.length, 0), drops: solo.drops.length, exhaustedDrops: exhaustedKills,
      party1EqualsSolo: same(solo, p1), d3EqualsSolo: same(solo, d3), d3OutcomeEqualsSolo: sha({ d: solo.drops, g: solo.gold, p: solo.pouch }) === sha({ d: d3.drops, g: d3.gold, p: d3.pouch }), soloDraws: solo.identityDraws, p1Draws: p1.identityDraws, d3Draws: d3.identityDraws,
      goldSolo: String(solo.goldPosted), goldP1: String(p1.goldPosted) });
  }
  writeFileSync(`${outDir}/parity.json`, JSON.stringify(rows, rep, 1));
}

if (MODE === 'partition') {
  const rows = [];
  for (const mult of [1, 4]) for (let i = 0; i < SEEDS; i++) {
    const seed = `rd8-part-${i}`; const hashes = {};
    for (const k of [1, 5, 30]) {
      const eng = L.party(COMPS.n4, LEVEL, L.planOf('synA', mult), seed, TICKS, k);
      const flat = eng.spans.flatMap((s) => s.rewards);
      const r = await L.settleRun(eng.spans, members(COMPS.n4, { 0: { staminaMs: 1_200_000 } }), { seed });
      hashes[k] = { engine: sha(flat), settle: sha({ d: r.drops, g: r.gold, p: r.pouch, x: r.identityDraws }), kills: flat.length };
    }
    rows.push({ mult, seed, hashes, engineEqual: hashes[1].engine === hashes[5].engine && hashes[5].engine === hashes[30].engine,
      settleEqual: hashes[1].settle === hashes[5].settle && hashes[5].settle === hashes[30].settle });
  }
  writeFileSync(`${outDir}/partition.json`, JSON.stringify(rows, rep, 1));
}

if (MODE === 'bench') {
  const eng = L.party(COMPS.n4, LEVEL, L.planOf('synA', 1), 'rd8-bench', TICKS, 30);
  const drops = eng.spans.reduce((t, s) => t + s.rewards.reduce((u, r) => u + r.loot.length, 0), 0);
  const res = {};
  for (const v of ['V0', 'D2', 'll']) {
    const { opt, over } = VARIANTS[v]; const times = [];
    for (let j = 0; j < 7; j++) { const t = performance.now(); await L.settleRun(eng.spans, members(COMPS.n4, over), { seed: 'rd8-bench', ...opt }); times.push(performance.now() - t); }
    times.sort((a, b) => a - b); res[v] = { medianMs: times[3], perDropUs: (times[3] * 1000) / drops };
  }
  const et = []; for (let j = 0; j < 3; j++) { const t = performance.now(); L.party(COMPS.n4, LEVEL, L.planOf('synA', 1), `rd8-bench-${j}`, TICKS, 30); et.push(performance.now() - t); }
  et.sort((a, b) => a - b);
  writeFileSync(`${outDir}/bench.json`, JSON.stringify({ ticks: TICKS, drops, settle: res, engineMsPerHuntHour: (et[1] * 3600) / TICKS, node: process.version }, rep, 1));
}
