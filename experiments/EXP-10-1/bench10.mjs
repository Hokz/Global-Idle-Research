// EXP-10-1 (R&D-10 — Scheduler e desempenho). BENCHMARK DE LABORATÓRIO: motor puro do snapshot do PR #143 (head e418e549), sem banco,
// sem rede, sem Prisma, sem API; conteúdo = fixture espacial do rato (não é o Sewers autorado do D13). Os números NÃO são o desempenho do GI.
// Uso: node bench10.mjs <lab10.bundle.mjs> <saída> <batch|span90|resident|unit|pool|blockers> [args]
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, outDir, MODE, ...ARGS] = process.argv;
const L = await import(new URL(bundle, `file://${process.cwd()}/`).href);
mkdirSync(outDir, { recursive: true });
const rep = (_k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const P = { voc: 'PALADIN', heal: 'light-healing' };
const DS = { voc: 'DRUID', heal: 'light-healing', attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: 'light-healing', attack: 'energy-strike' };
const COMPS = { n1: [K], n2: [K, S], n4: [K, P, DS, S] };
const LEVEL = 20;
const ALL = { mode: 'COLLECT_ALL_EXCEPT_SKIPPED', rules: [] };
const members = (n, over = {}) => Array.from({ length: n }, (_, s) => ({ characterId: `c${s}`, level: LEVEL, baseLoad: 0, policy: ALL, staminaMs: 1e9, activated: true, ...(over[s] ?? {}) }));
const run = (comp, loot, mult, seed, ticks, k, meter) => COMPS[comp].length === 1
  ? L.solo(COMPS[comp][0], LEVEL, L.planOf(loot, mult), seed, ticks, k, meter) : L.party(COMPS[comp], LEVEL, L.planOf(loot, mult), seed, ticks, k, meter);
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))] : NaN; };
const sum = (a) => a.reduce((x, y) => x + y, 0);
const f = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : 'NaN');
// Recompensas achatadas (independem de onde caem os limites dos spans) + o tick da queda de cada ator: o que a partição tem de preservar.
const flat = (r) => ({ rewards: r.spans.flatMap((s) => s.rewards), downs: r.spans.at(-1)?.downedAt ?? [], ended: r.ended });
const tsv = (name, header, rows) => writeFileSync(`${outDir}/${name}`, [header.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n') + '\n');

if (MODE === 'batch') {
  // Custo por tamanho de checkpoint k (ticks por avanço). ticks = 1800 (30 min). Uma corrida de aquecimento por (comp, k), depois R repetições.
  const [ticks = '1800', reps = '5', seeds = '3'] = ARGS; const T = Number(ticks), R = Number(reps), NS = Number(seeds);
  const rows = []; const det = {};
  for (const comp of ['n1', 'n2', 'n4']) for (const loot of ['rat', 'synA']) for (const k of [1, 5, 30, 90]) {
    const mult = loot === 'synA' ? 4 : 1;
    run(comp, loot, mult, 'warm', 180, k);
    const eng = [], per = [], bytes = [], hunt = [], chunks = [], simt = [], engT = [], perT = [];
    for (let s = 0; s < NS; s++) for (let r = 0; r < R; r++) {
      const m = { eng: [], per: [], bytes: [] };
      const res = run(comp, loot, mult, `seed${s}`, T, k, m);
      eng.push(...m.eng); per.push(...m.per); bytes.push(...m.bytes); hunt.push(sum(m.eng) + sum(m.per)); engT.push(sum(m.eng)); perT.push(sum(m.per)); chunks.push(m.eng.length); simt.push(res.spans.at(-1)?.toTick ?? 0);
      if (r === 0) det[`${comp}|${loot}|s${s}|k${k}`] = sha(flat(res));
    }
    const simTicks = q(simt, 0.5); // corridas que terminam antes (wipe) simulam menos: o custo por tick divide pelos ticks simulados
    rows.push([comp, loot, k, f(q(hunt, 0.5), 1), f(q(hunt, 0.95), 1), f(q(eng, 0.5)), f(q(eng, 0.95)), f(q(eng, 1)), f(q(per, 0.5)), f(q(per, 0.95)),
      Math.round(q(bytes, 0.5)), Math.round(q(bytes, 1)), f(1000 * q(hunt, 0.5) / simTicks, 3), q(chunks, 0.5), simTicks, f(q(engT, 0.5), 1), f(q(perT, 0.5), 1), f(1000 * q(engT, 0.5) / simTicks, 3)]);
    process.stderr.write(`${comp} ${loot} k=${k} hunt p50 ${f(q(hunt, 0.5), 1)} ms\n`);
  }
  tsv('batch.tsv', ['comp', 'loot', 'k', 'hunt_ms_p50', 'hunt_ms_p95', 'span_eng_ms_p50', 'span_eng_ms_p95', 'span_eng_ms_max', 'span_persist_ms_p50',
    'span_persist_ms_p95', 'ckpt_bytes_p50', 'ckpt_bytes_max', 'us_per_tick_p50', 'spans', 'ticks_simulated_p50', 'engine_ms_total_p50', 'copy_ms_total_p50', 'engine_only_us_per_tick_p50'], rows);
  // Invariância à partição: o hash das recompensas achatadas é igual para todo k?
  const inv = [];
  for (const comp of ['n1', 'n2', 'n4']) for (const loot of ['rat', 'synA']) for (let s = 0; s < NS; s++) {
    const hs = [1, 5, 30, 90].map((k) => det[`${comp}|${loot}|s${s}|k${k}`]);
    inv.push([comp, loot, `seed${s}`, ...hs, hs.every((h) => h === hs[0]) ? 'EQUAL' : 'DIFF']);
  }
  tsv('batch-partition.tsv', ['comp', 'loot', 'seed', 'k1', 'k5', 'k30', 'k90', 'verdict'], inv);
  writeFileSync(`${outDir}/batch-det.json`, JSON.stringify(det, null, 1));
}

if (MODE === 'span90') {
  // Distribuição da latência de UM avanço de 90 ticks (= LIVENESS_WINDOW de 90 s, o maior span de um avanço vivo), em offsets ao longo de 1 h.
  // Análogo de laboratório do teto (ii) do D13 (≤ 500 ms por p95), com outro conteúdo e outra máquina: comparar só a forma, não o valor.
  const [reps = '30'] = ARGS; const R = Number(reps); const rows = [];
  for (const comp of ['n1', 'n2', 'n4']) for (const loot of ['rat', 'synA']) {
    const mult = loot === 'synA' ? 4 : 1; run(comp, loot, mult, 'warm', 270, 90);
    const bySpan = new Map();
    for (let r = 0; r < R; r++) { const m = { eng: [], per: [], bytes: [] }; run(comp, loot, mult, 'seed0', 3600, 90, m); m.eng.forEach((x, i) => { if (!bySpan.has(i)) bySpan.set(i, []); bySpan.get(i).push(x + m.per[i]); }); }
    // Como o D13: por offset, a 2ª maior de R amostras (com R = 30), robusta a um outlier isolado.
    const p95s = [...bySpan.values()].map((a) => [...a].sort((x, y) => y - x)[1] ?? a[0]);
    const all = [...bySpan.values()].flat();
    rows.push([comp, loot, bySpan.size, f(q(all, 0.5), 1), f(q(all, 0.95), 1), f(Math.max(...p95s), 1), f(Math.max(...all), 1)]);
    process.stderr.write(`${comp} ${loot} span90 worst p95 ${f(Math.max(...p95s), 1)} ms\n`);
  }
  tsv('span90.tsv', ['comp', 'loot', 'offsets', 'ms_p50_all', 'ms_p95_all', 'ms_worst_offset_2nd_largest', 'ms_max'], rows);
}

if (MODE === 'resident') {
  // N caçadas residentes num processo, avançadas em rodízio em spans de k = 30 (um "scheduler" de laboratório em memória).
  // Mede: CPU por caçada-tick com N grande e o heap por caçada VIVA (meio do rodízio). Rodar com node --expose-gc.
  const [comp = 'n1', nList = '1,10,50,200', ticks = '300'] = ARGS; const T = Number(ticks); const rows = [];
  for (const N of nList.split(',').map(Number)) {
    globalThis.gc?.(); const base = process.memoryUsage().heapUsed;
    // Rodízio: cada caçada é um gerador que avança k ticks por chamada, mantendo o estado vivo entre chamadas.
    const gens = Array.from({ length: N }, (_, i) => stepper(comp, `seed${i}`, T, 30));
    // Heap retido COM AS CAÇADAS VIVAS: GC e leitura na rodada do meio (todas ainda em curso), fora do tempo medido.
    // Inclui o vetor `spans` que o harness acumula (artefato do laboratório; o GI não o guarda), então é um teto do estado residente.
    let alive = gens.length, round = 0, wall = 0, held = NaN, after = NaN; const mid = Math.floor(T / 30 / 2);
    while (alive > 0) {
      const t0 = performance.now(); alive = 0;
      for (const g of gens) { if (!g.done) { const r = g.it.next(); if (r.done) g.done = true; else alive++; } }
      wall += performance.now() - t0; round++;
      if (round === mid) { globalThis.gc?.(); held = process.memoryUsage().heapUsed - base; }
    }
    globalThis.gc?.(); after = process.memoryUsage().heapUsed - base;
    rows.push([comp, N, T, f(wall, 0), f(wall / N / T * 1000, 1), f(held / N / 1024, 1), f(after / N / 1024, 1)]);
    process.stderr.write(`${comp} N=${N} wall ${f(wall, 0)} ms\n`);
  }
  tsv(`resident-${comp}.tsv`, ['comp', 'N', 'ticks', 'wall_ms', 'us_per_hunt_tick', 'heap_kb_per_live_hunt_mid_run', 'heap_kb_per_hunt_after_end'], rows);
}
function stepper(comp, seed, T, k) {
  // Gerador do motor (um yield por checkpoint de k ticks): o estado da caçada fica vivo entre chamadas, como num scheduler residente.
  const sp = COMPS[comp]; const plan = L.planOf('rat', 1);
  const it = sp.length === 1 ? L.soloGen(sp[0], LEVEL, plan, seed, T, k) : L.partyGen(sp, LEVEL, plan, seed, T, k);
  return { it, done: false };
}

if (MODE === 'unit') {
  // Carga fixa para o teste de paralelismo entre processos (o orquestrador roda W cópias ao mesmo tempo).
  const [comp = 'n1', count = '4', ticks = '600'] = ARGS; const t0 = performance.now();
  for (let i = 0; i < Number(count); i++) run(comp, 'rat', 1, `u${i}`, Number(ticks), 30);
  process.stdout.write(`${performance.now() - t0}\n`);
}

if (MODE === 'pool') {
  // Liquidação: contrato antigo por membro (settleRun do EXP-08-1, bolsas de 20 espaços com fall-through) × modelo do pool compartilhado
  // (settleShared do EXP-09-1, contribuição 100 % da Capacity = 'full', a queda remove a contribuição). Mesmos spans. Tempo em memória.
  const [reps = '20'] = ARGS; const R = Number(reps); const rows = [];
  for (const comp of ['n1', 'n2', 'n4']) for (const loot of ['rat', 'synA']) {
    const mult = loot === 'synA' ? 4 : 1; const eng = run(comp, loot, mult, 'seed0', 3600, 30);
    const kills = eng.spans.reduce((t, s) => t + s.rewards.length, 0); const drops = eng.spans.reduce((t, s) => t + s.rewards.reduce((u, r) => u + r.loot.length, 0), 0);
    const ms = members(COMPS[comp].length);
    for (let w = 0; w < 3; w++) { await L.settleRun(eng.spans, ms, { seed: 'w', draw: 'D1', order: 'firstFit', path: 'party' }); await L.settleShared(eng.spans, ms, { seed: 'w', contrib: 'full', shrink: true }); }
    const a = [], b = []; let rs;
    for (let r = 0; r < R; r++) {
      let t0 = performance.now(); await L.settleRun(eng.spans, ms, { seed: 'seed0', draw: 'D1', order: 'firstFit', path: 'party' }); a.push(performance.now() - t0);
      t0 = performance.now(); rs = await L.settleShared(eng.spans, ms, { seed: 'seed0', contrib: 'full', shrink: true }); b.push(performance.now() - t0);
    }
    rows.push([comp, loot, kills, drops, f(q(a, 0.5)), f(q(b, 0.5)), f(1000 * q(a, 0.5) / Math.max(1, drops), 2), f(1000 * q(b, 0.5) / Math.max(1, drops), 2), rs.pool.length]);
  }
  tsv('pool.tsv', ['comp', 'loot', 'kills_1h', 'drops_1h', 'per_member_ms_p50', 'shared_ms_p50', 'per_member_us_per_drop', 'shared_us_per_drop', 'pool_distinct_keys'], rows);
}

if (MODE === 'blockers') {
  // Bloqueios ratificados pelo PO (02:11 UTC): ações CONTINUE/ALERT/STOP_HUNT; padrões capacidade ALERT, Stamina STOP_HUNT, morte ALERT.
  // MODELO do laboratório: detectados NA LIQUIDAÇÃO, no ponto de processamento do abate (decisão do Diretor). STOP_HUNT = truncar no 1º abate
  // bloqueado por Stamina (a forma "truncar o span" do campo 11 da RIP-0021; a outra forma, Stamina como entrada do motor, não é testável sem
  // mudar o motor). Gatilhos não decididos (OD-13r): capacidade = 1ª queda rejeitada; Stamina = 1º abate bloqueado coletivamente; morte = queda.
  const [ticks = '3600', seeds = '5'] = ARGS; const T = Number(ticks), NS = Number(seeds); const rows = []; const det = {};
  const EXH = 1_200_000;
  const settle = async (spans, ms, seed) => {
    const t0 = performance.now();
    const full = await L.settleShared(spans, ms, { seed, contrib: 'full', shrink: true });
    const stop = full.firstBlockedTick; // Stamina STOP_HUNT: o 1º abate bloqueado (só a Stamina torna um sobrevivente inelegível neste modelo)
    let res = full, cut = spans;
    if (stop !== null) {
      cut = spans.filter((s) => s.fromTick < stop).map((s) => ({ ...s, toTick: Math.min(s.toTick, stop), rewards: s.rewards.filter((r) => r.tick <= stop),
        downedAt: s.downedAt.map((d) => (d !== undefined && d <= stop ? d : undefined)) }));
      res = await L.settleShared(cut, ms, { seed, contrib: 'full', shrink: true });
    }
    const t1 = performance.now();
    const capAlert = res.drops.find((d) => d.reason === 'over-capacity')?.tick ?? null;
    const deathAlerts = res.poolAtDown.map((p) => p.tick);
    return { stop, capAlert, deathAlerts, gold: res.goldStored, xp: res.xp, placed: res.drops.filter((d) => d.kind === 'placed').length, rejected: res.drops.filter((d) => d.reason === 'over-capacity').length, ms: t1 - t0, lastTick: spans.at(-1)?.toTick ?? 0 };
  };
  for (const comp of ['n2', 'n4']) for (const loot of ['rat', 'synA']) for (let s = 0; s < NS; s++) for (const k of [1, 5, 30, 90]) {
    const mult = loot === 'synA' ? 4 : 1; const eng = run(comp, loot, mult, `seed${s}`, T, k);
    const ms = members(COMPS[comp].length, { 0: { staminaMs: EXH } });
    const r = await settle(eng.spans, ms, `seed${s}`);
    const wasted = r.stop === null ? 0 : (Math.ceil(r.stop / k) * k - r.stop); // ticks simulados depois da parada, descartados pela truncagem
    const key = `${comp}|${loot}|s${s}`; const h = sha({ stop: r.stop, cap: r.capAlert, d: r.deathAlerts, g: r.gold, x: r.xp, p: r.placed, j: r.rejected });
    (det[key] ??= {})[`k${k}`] = h;
    rows.push([comp, loot, `seed${s}`, k, r.stop ?? '-', r.capAlert ?? '-', r.deathAlerts.join(',') || '-', String(r.gold), String(r.xp), r.placed, r.rejected, wasted, f(r.ms, 2), h]);
  }
  tsv('blockers.tsv', ['comp', 'loot', 'seed', 'k', 'stamina_stop_tick', 'capacity_alert_tick', 'death_alert_ticks', 'gold', 'xp', 'placed', 'rejected', 'wasted_ticks_after_stop', 'settle_ms', 'hash'], rows);
  const inv = Object.entries(det).map(([key, hs]) => [key, ...['k1', 'k5', 'k30', 'k90'].map((k) => hs[k]), new Set(Object.values(hs)).size === 1 ? 'EQUAL' : 'DIFF']);
  tsv('blockers-partition.tsv', ['case', 'k1', 'k5', 'k30', 'k90', 'verdict'], inv);
  writeFileSync(`${outDir}/blockers-det.json`, JSON.stringify(det, null, 1));
  // Custo da avaliação genérica de 6 bloqueios por abate (sintético: contadores por membro), contra nenhum.
  const n = 4, cfg = ['ALERT', 'STOP_HUNT', 'ALERT', 'ALERT', 'ALERT', 'ALERT'], it = 2_000_000;
  const st = { avail: 1000, stamina: [1, 1, 1, 1], down: [0, 0, 0, 0], hp: [5, 5, 5, 5], mp: [5, 5, 5, 5], ammo: [9, 9, 9, 9] };
  const evalB = (x) => { let a = 0; if (x.avail <= 0) a |= 1; for (let i = 0; i < n; i++) { if (x.down[i]) continue; if (x.stamina[i] <= 0) a |= 2; if (x.hp[i] <= 0) a |= 8; if (x.mp[i] <= 0) a |= 16; if (x.ammo[i] <= 0) a |= 32; } return a; };
  let acc = 0; for (let i = 0; i < 200000; i++) acc ^= evalB(st);
  let t0 = performance.now(); for (let i = 0; i < it; i++) { st.avail = i & 1023; acc ^= evalB(st); } const tb = performance.now() - t0;
  t0 = performance.now(); for (let i = 0; i < it; i++) { st.avail = i & 1023; acc ^= st.avail; } const t0b = performance.now() - t0;
  tsv('blockers-eval.tsv', ['members', 'iterations', 'ns_per_eval_with_6_blockers', 'ns_per_iter_baseline', 'actions_configured', 'checksum'], [[n, it, f(tb * 1e6 / it, 1), f(t0b * 1e6 / it, 1), cfg.join(','), acc]]);
}
