// EXP-09-1 (R&D-09). Uso: node run9.mjs <lab.bundle.mjs> <saída> <grid|parity|partition> [seeds] [ticks]
// Mesmo motor e mesmas composições do EXP-08-1 (nível 20, cargas e synA/×4 SINTÉTICOS). Compara o contrato atual por membro (V*)
// com o MODELO do contrato revisado (C*: elegibilidade coletiva, pool compartilhado sem slots, Gold num depósito só).
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, outDir, MODE, nSeeds = '10', nTicks = '3600'] = process.argv;
const L = await import(new URL(bundle, `file://${process.cwd()}/`).href);
mkdirSync(outDir, { recursive: true });
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const SEEDS = Number(nSeeds), TICKS = Number(nTicks);
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const P = { voc: 'PALADIN', heal: 'light-healing' };
const DS = { voc: 'DRUID', heal: 'light-healing', attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: 'light-healing', attack: 'energy-strike' };
const COMPS = { n1: [K], n2: [K, S], n3: [K, DS, S], n4: [K, P, DS, S] };
const LOAD = { KNIGHT: 15000, PALADIN: 12000, DRUID: 8000, SORCERER: 8000 };
const ALL = { mode: 'COLLECT_ALL_EXCEPT_SKIPPED', rules: [] };
const NO_COMMODITY = { mode: 'COLLECT_ALL_EXCEPT_SKIPPED', rules: [{ category: 'FOOD', accept: false }, { itemKey: 'item.spear', accept: false }] };
const LEVEL = 20, EXH = 1_200_000; // 20 min de Stamina
const members = (specs, over = {}) => specs.map((sp, s) => ({ characterId: `c${s}`, level: LEVEL, baseLoad: LOAD[sp.voc], policy: ALL, staminaMs: 1e9, activated: true, ...(over[s] ?? {}) }));
const engine = (specs, loot, mult, seed, k = 30) => specs.length === 1
  ? L.solo(specs[0], LEVEL, L.planOf(loot, mult), seed, TICKS, k) : L.party(specs, LEVEL, L.planOf(loot, mult), seed, TICKS, k);
// XP do contrato atual: cada membro pelo seu portão (settlePartyRewards), 100 % do Base XP por membro recompensado.
function xpPerMember(spans, ms) {
  const st = ms.map((m) => ({ r: m.staminaMs, a: m.activated })); let xp = 0n;
  for (const sp of spans) {
    const out = L.settlePartyRewards({ fromTick: sp.fromTick, toTick: sp.toTick, rewards: sp.rewards, roster: ms.map((m) => m.characterId),
      members: ms.map((m, s) => ({ staminaRemaining: st[s].r, activated: st[s].a, premium: false, ...(sp.downedAt[s] === undefined ? {} : { downedAtTick: sp.downedAt[s] }) })) });
    out.forEach((r, s) => { xp += r.experience; st[s] = { r: Number(r.staminaRemaining), a: st[s].a || r.activatedAtTick !== null }; });
  }
  return xp;
}
const ids = (drops) => drops.map((d) => (d.rarity === null ? null : `${d.rarity}|${d.affixes}`));
const itemsOf = (drops) => drops.map((d) => d.item);
const diff = (a, b) => a.reduce((t, x, j) => t + (x !== null && b[j] !== null && x !== b[j] ? 1 : 0), 0);
const drawnBoth = (a, b) => a.reduce((t, x, j) => t + (x !== null && b[j] !== null ? 1 : 0), 0);
// Só as quedas de item elegível à raridade consomem sorteio (rarity.ts :26-37): as demais saem COMMON sem sorteio e não podem divergir.
const eligibleBoth = (a, b, items) => a.reduce((t, x, j) => t + (x !== null && b[j] !== null && L.def(items[j]).rarityEligible ? 1 : 0), 0);
function perMember(r, spans, ms) {
  const placed = r.drops.filter((d) => d.kind === 'placed'), sk = r.drops.filter((d) => d.kind === 'skipped');
  return { gold: String(r.goldPosted), goldUnowned: String(r.goldUnrewarded), xp: String(xpPerMember(spans, ms)),
    placedQty: placed.reduce((t, d) => t + d.qty, 0), valuePlaced: placed.reduce((t, d) => t + d.value, 0), skipCap: sk.filter((d) => d.reason === 'over-capacity').length,
    skipSpace: sk.filter((d) => d.reason === 'no-space').length, firstSkipTick: sk.find((d) => d.reason !== 'policy')?.tick ?? null, draws: r.identityDraws, ineligible: r.drops.filter((d) => d.kind === 'ineligible').length };
}
function shared(r) {
  const placed = r.drops.filter((d) => d.kind === 'placed'), sk = r.drops.filter((d) => d.kind === 'skipped');
  return { gold: String(r.goldStored), goldUnowned: String(r.goldUnowned), xp: String(r.xp), xpBlocked: String(r.xpBlocked), blockedKills: r.blockedKills, rewardedKills: r.rewardedKills,
    firstBlockedTick: r.firstBlockedTick, placedQty: placed.reduce((t, d) => t + d.qty, 0), valuePlaced: placed.reduce((t, d) => t + d.value, 0),
    skipCap: sk.filter((d) => d.reason === 'over-capacity').length, firstSkipTick: sk.find((d) => d.reason !== 'policy')?.tick ?? null, draws: r.identityDraws,
    ineligible: r.drops.filter((d) => d.kind === 'ineligible').length, endLoad: r.load, capAll: r.capAll, poolValue: r.poolValue, maxOverflow: r.maxOverflow,
    refusedWhileOver: r.refusedWhileOver, poolAtDown: r.poolAtDown, burnedDuringBlock: r.burnedDuringBlock, rewardedAfterBlock: r.rewardedAfterBlock, conserve: placed.reduce((t, d) => t + d.qty, 0) === r.pool.reduce((t, [, q]) => t + q, 0) };
}

if (MODE === 'grid') {
  const rows = [];
  for (const [comp, specs] of Object.entries(COMPS)) for (const mult of [1, 4]) for (const loot of ['rat', 'synA']) for (let i = 0; i < SEEDS; i++) {
    const seed = `rd8-${i}`; const n = specs.length; const last = n - 1;
    const eng = engine(specs, loot, mult, seed);
    const G = eng.spans.flatMap((s) => s.rewards).reduce((t, x) => t + BigInt(x.gold), 0n);
    const XPMAX = eng.spans.flatMap((s) => s.rewards).reduce((t, x) => t + BigInt(x.experience) * BigInt(x.recipients.length), 0n);
    const V = {}, C = {}, I = {}; let ITEMS = null;
    for (const [v, over] of Object.entries({ V0: {}, Vstam0: { 0: { staminaMs: EXH } }, VstamL: { [last]: { staminaMs: EXH } } })) {
      const ms = members(specs, over); const r = await L.settleRun(eng.spans, ms, { seed }); V[v] = perMember(r, eng.spans, ms); I[v] = ids(r.drops);
    }
    const CV = { Cnet: [{}, 'net', true], Cfull: [{}, 'full', true], CnoShrink: [{}, 'net', false], Cstam0: [{ 0: { staminaMs: EXH } }, 'net', true], CstamL: [{ [last]: { staminaMs: EXH } }, 'net', true], Cpol0: [{ 0: { policy: NO_COMMODITY } }, 'net', true] };
    for (const [v, [over, contrib, shrink]] of Object.entries(CV)) {
      const r = await L.settleShared(eng.spans, members(specs, over), { seed, contrib, shrink }); C[v] = shared(r); I[v] = ids(r.drops); ITEMS ??= itemsOf(r.drops);
    }
    const inv = { CnetVsV0: diff(I.Cnet, I.V0), CnetVsV0_drawnBoth: drawnBoth(I.Cnet, I.V0), CnetVsV0_eligibleBoth: eligibleBoth(I.Cnet, I.V0, ITEMS), CfullVsCnet_eligibleBoth: eligibleBoth(I.Cfull, I.Cnet, ITEMS), Cpol0VsCnet_eligibleBoth: eligibleBoth(I.Cpol0, I.Cnet, ITEMS), Cstam0VsCnet_eligibleBoth: eligibleBoth(I.Cstam0, I.Cnet, ITEMS), CfullVsCnet: diff(I.Cfull, I.Cnet), Cpol0VsCnet: diff(I.Cpol0, I.Cnet), Cstam0VsCnet: diff(I.Cstam0, I.Cnet),
      CstamLVsCstam0: diff(I.CstamL, I.Cstam0), CstamLEqualsCstam0: sha(I.CstamL) === sha(I.Cstam0) };
    rows.push({ comp, n, mult, loot, seed, kills: eng.spans.reduce((t, s) => t + s.rewards.length, 0), G: String(G), XPMAX: String(XPMAX),
      downs: eng.spans.at(-1).downedAt.map((x) => x ?? null), lastTick: eng.spans.at(-1).toTick, V, C, inv, engineHash: sha(eng.spans) });
    process.stderr.write(`${comp} x${mult} ${loot} ${seed}\n`);
  }
  writeFileSync(`${outDir}/grid9.json`, JSON.stringify(rows, rep, 0));
}

if (MODE === 'parity') {
  // n = 1: o contrato revisado coincide com o solo VERIFIED? Solo (réplica de run.ts, 20 espaços) × pool coletivo de um membro (sem slots).
  const rows = [];
  for (const loot of ['rat', 'synA']) for (const staminaMs of [1e9, EXH]) for (let i = 0; i < SEEDS; i++) {
    const seed = `rd8-solo-${i}`; const eng = L.solo(K, LEVEL, L.planOf(loot, 1), seed, TICKS, 30);
    const ms = members([K], { 0: { staminaMs } });
    const solo = await L.settleRun(eng.spans, ms, { seed, path: 'soloReplica' });
    const c = await L.settleShared(eng.spans, ms, { seed, contrib: 'net', shrink: true });
    const key = (d) => `${d.tick}|${d.item}|${d.qty}|${d.kind}|${d.reason}|${d.rarity}|${d.affixes}`;
    const same = solo.drops.length === c.drops.length && solo.drops.every((d, j) => key(d) === key(c.drops[j]));
    rows.push({ loot, staminaMs, seed, drops: solo.drops.length, outcomeEqual: same && solo.goldPosted === c.goldStored, drawsEqual: solo.identityDraws === c.identityDraws,
      soloSkipSpace: solo.drops.filter((d) => d.reason === 'no-space').length, soloSkipCap: solo.drops.filter((d) => d.reason === 'over-capacity').length,
      sharedSkipCap: c.drops.filter((d) => d.reason === 'over-capacity').length, firstMismatch: same ? null : solo.drops.findIndex((d, j) => key(d) !== key(c.drops[j] ?? {})) });
  }
  writeFileSync(`${outDir}/parity9.json`, JSON.stringify(rows, rep, 1));
}

if (MODE === 'partition') {
  const rows = [];
  // n4 synA ×1/×4 (bloqueio OU queda) e n2 synA ×1 com o slot 0 esgotável (bloqueio, queda do esgotado e desbloqueio na mesma corrida).
  for (const [comp, mult] of [['n4', 1], ['n4', 4], ['n2', 1]]) for (let i = 0; i < SEEDS; i++) {
    const seed = comp === 'n2' ? `rd8-${i}` : `rd8-part-${i}`; const h = {}; let flags = null;
    for (const k of [1, 5, 30]) {
      const eng = engine(COMPS[comp], 'synA', mult, seed, k);
      const r = await L.settleShared(eng.spans, members(COMPS[comp], { 0: { staminaMs: EXH } }), { seed, contrib: 'net', shrink: true });
      flags ??= { blocked: r.blockedKills > 0, down: eng.spans.at(-1).downedAt.some((x) => x !== undefined), unblocked: r.rewardedAfterBlock > 0 };
      h[k] = sha({ d: r.drops, g: r.goldStored, u: r.goldUnowned, x: r.xp, p: r.pool, o: r.maxOverflow, a: r.poolAtDown }); // burnedDuringBlock fica fora: é métrica aproximada por span (depende da partição por construção)
    }
    rows.push({ comp, mult, seed, h, ...flags, equal: h[1] === h[5] && h[5] === h[30] });
  }
  writeFileSync(`${outDir}/partition9.json`, JSON.stringify(rows, rep, 1));
}
