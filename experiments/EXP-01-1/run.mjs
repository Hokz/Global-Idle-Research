// EXP-01-1 — políticas de alvo do ator e retarget de criatura em cenários SINTÉTICOS.
// Código do laboratório. Importa o motor puro do GI (snapshot 112a753f) a partir de um bundle LOCAL.
// Nenhum código de referência externa é executado. Resultados sintéticos, não evidência de produção.
//
// Uso: node run.mjs <caminho do gi-engine.bundle.mjs> <diretório de saída>
import { createHash } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';

const [bundlePath, outDir] = process.argv.slice(2);
const GI = await import(bundlePath);
const { compileMap, stepToward, meleeGoals, isAdjacent, chebyshev, selectTarget,
  selectTargetsForTick, staticReachability, createSeededRandom, uniformRandom } = GI;
mkdirSync(outDir, { recursive: true });

// ---------------------------------------------------------------- mapas sintéticos
const LEGEND = { '#': 'wall', '.': 'floor' };
const mk = (key, rows) => compileMap({ key, z: 7, rows, legend: LEGEND,
  entry: { x: 1, y: 1 }, regions: [{ id: 'r', rect: [0, 0, rows[0].length, rows.length], room: 1, spawns: [{ x: 1, y: 1 }] }] });
const OPEN = mk('open', ['#############', '#...........#', '#...........#', '#...........#',
  '#...........#', '#...........#', '#...........#', '#...........#', '#############']);
const CORRIDOR = mk('corridor', ['####################', '#..................#', '####################']);

// ---------------------------------------------------------------- cenários
// actors: posições fixas (atores ESTACIONÁRIOS — simplificação declarada); creatures: spawn e HP.
const P = (x, y) => ({ x, y, z: 7 });
const SCENARIOS = {
  // 1 ator no centro, 8 criaturas ao redor com HP variados: estabilidade da escolha.
  SOLO_SURROUND: { map: OPEN, actors: [P(6, 4)], reach: 1,
    creatures: [[P(3, 1), 30], [P(9, 1), 18], [P(3, 7), 25], [P(9, 7), 12], [P(1, 4), 30], [P(11, 4), 22], [P(6, 1), 15], [P(6, 7), 28]] },
  // party de 4 em fila num corredor de 1 tile: só o slot 0 alcança — teste de fallback e foco.
  PARTY_CORRIDOR: { map: CORRIDOR, actors: [P(4, 1), P(3, 1), P(2, 1), P(1, 1)], reach: 1,
    creatures: [[P(18, 1), 30], [P(17, 1), 20], [P(16, 1), 25], [P(15, 1), 15], [P(14, 1), 30], [P(13, 1), 20]] },
  // party de 4 em bloco numa sala aberta: foco/dispersão de dano.
  PARTY_OPEN: { map: OPEN, actors: [P(6, 4), P(5, 4), P(6, 5), P(5, 5)], reach: 1,
    creatures: [[P(1, 1), 30], [P(11, 1), 18], [P(1, 7), 25], [P(11, 7), 12], [P(6, 1), 30], [P(6, 7), 22], [P(1, 4), 15], [P(11, 4), 28]] },
  // SONDA HIPOTÉTICA: alcance 4 (como um ataque à distância), sem regra equivalente no GI hoje.
  RANGED_PROBE: { map: OPEN, actors: [P(6, 4)], reach: 4,
    creatures: [[P(1, 1), 30], [P(11, 1), 18], [P(1, 7), 25], [P(11, 7), 12], [P(6, 1), 30], [P(6, 7), 22]] },
};

// ---------------------------------------------------------------- políticas do ATOR
// Cada política recebe a visão do tick e devolve o índice da criatura (ou -1).
const hpPct = (c) => (100 * c.health) / c.maxHealth;
const inReachList = (v) => v.creatures.map((c, i) => i).filter((i) => v.inReach(i));
function argBest(ids, key) { // menor chave; empate → menor índice (determinístico)
  let best = -1, bk = Infinity;
  for (const i of ids) { const k = key(i); if (k < bk) { bk = k; best = i; } }
  return best;
}
// Pontuação aditiva NEUTRA do laboratório (valores próprios, nenhuma constante de bot transcrita):
// quanto menor o HP% e menor a distância, maior a nota.
const scoreOf = (v, i) => (100 - hpPct(v.creatures[i])) + 100 / v.dist(i);

const POLICIES = {
  // GI real (tactics.ts:274-283)
  FIRST_IN_REACH: (v) => selectTarget('FIRST_IN_REACH', v.creatures, v.inReach),
  // especificação do GI (PHASE_4_SPEC §11.5), HP absoluto
  LOWEST_HEALTH_IN_REACH: (v) => argBest(inReachList(v), (i) => v.creatures[i].health),
  // variante de bot: HP percentual
  LOWEST_HEALTH_PCT_IN_REACH: (v) => argBest(inReachList(v), (i) => hpPct(v.creatures[i])),
  NEAREST_IN_REACH: (v) => argBest(inReachList(v), (i) => v.dist(i)),
  // forma do vBot (creature_priority.lua): +1 alvo atual, +10 dist 1, +5 dist ≤3, faixas de HP; estrito >
  VBOT_PRIORITY: (v) => {
    let best = -1, bp = 0;
    for (const i of inReachList(v)) {
      const d = v.dist(i), p = hpPct(v.creatures[i]);
      let s = (v.current === i ? 1 : 0) + 1 + (d === 1 ? 10 : d <= 3 ? 5 : 0);
      s += p < 20 ? 2.5 : p < 40 ? 1.5 : p < 60 ? 0.5 : p < 80 ? 0.2 : 0;
      if (s > bp) { bp = s; best = i; }
    }
    return best;
  },
  // pontuação aditiva sem histerese
  WEIGHTED_SCORE: (v) => argBest(inReachList(v), (i) => -scoreOf(v, i)),
  // pontuação + histerese: só troca com vantagem ≥ 40 sobre o atual
  WEIGHTED_SCORE_HYST: (v) => {
    const ids = inReachList(v);
    const best = argBest(ids, (i) => -scoreOf(v, i));
    if (v.current >= 0 && ids.includes(v.current)) {
      if (scoreOf(v, best) < scoreOf(v, v.current) + 40) return v.current;
    }
    return best;
  },
  // HIPOTÉTICA (não aprovada): manter o alvo atual enquanto vivo e em alcance; senão FIRST_IN_REACH
  KEEP_CURRENT_IN_REACH: (v) =>
    (v.current >= 0 && v.inReach(v.current) ? v.current : selectTarget('FIRST_IN_REACH', v.creatures, v.inReach)),
  // especificação do GI (PHASE_4_SPEC §11.5): alvo do Frontline (slot 0) se em alcance; senão FIRST_IN_REACH
  ASSIST_FRONTLINE: (v) => {
    if (v.slot === 0) return selectTarget('FIRST_IN_REACH', v.creatures, v.inReach);
    const f = v.frontlineTarget;
    return f >= 0 && v.inReach(f) ? f : selectTarget('FIRST_IN_REACH', v.creatures, v.inReach);
  },
  // Leitura alternativa de ASSIST_FRONTLINE: alvo do Frontline no tick ANTERIOR
  ASSIST_FRONTLINE_PREV_TICK: (v) => {
    if (v.slot === 0) return selectTarget('FIRST_IN_REACH', v.creatures, v.inReach);
    const f = v.frontlinePrev;
    return f >= 0 && v.inReach(f) ? f : selectTarget('FIRST_IN_REACH', v.creatures, v.inReach);
  },
};

// ---------------------------------------------------------------- retarget da CRIATURA
const RAT = { changeTarget: { intervalMs: 4000, chancePercent: 0 }, strategies: { nearest: 100, health: 0, damage: 0, random: 0 } };
const SWITCHY = { changeTarget: { intervalMs: 2000, chancePercent: 30 }, strategies: { nearest: 100, health: 0, damage: 0, random: 0 } };
const SWITCHY_MIXED = { changeTarget: { intervalMs: 2000, chancePercent: 30 }, strategies: { nearest: 70, health: 10, damage: 10, random: 10 } };
const SWITCHY_RANDOM = { changeTarget: { intervalMs: 2000, chancePercent: 30 }, strategies: { nearest: 0, health: 0, damage: 0, random: 100 } };
// Variante fiel ao Canary-baseline para melee: a troca periódica é RANDOM (monster.cpp:2186-2190 em f6b81a85),
// a busca inicial é NEAREST (onThink_async :1745). Reimplementada aqui em paráfrase, sem código copiado.
function canaryMeleeRetarget(tick, creatures, actors, reach, rng, profile) {
  const k = Math.ceil(profile.changeTarget.intervalMs / 1000);
  return creatures.map((c) => {
    if (c.health <= 0) return c.state;
    const cand = actors.filter((a) => a.health > 0 && reach.reaches(c.position, a.tile)).sort((a, b) => a.slotIndex - b.slotIndex);
    const s = { ...c.state };
    if (cand.length === 0) { delete s.target; return s; }
    const nearest = () => { let b = cand[0], bd = chebyshev(c.position, b.tile); for (const a of cand) { const d = chebyshev(c.position, a.tile); if (d < bd) { b = a; bd = d; } } return b.slotIndex; };
    if (s.target === undefined || !cand.some((a) => a.slotIndex === s.target)) { s.target = nearest(); s.next = tick + k; return s; }
    if (s.next === undefined || tick >= s.next) {
      s.next = tick + k;
      if (profile.changeTarget.chancePercent >= uniformRandom(rng, 1, 100) && cand.length >= 2) {
        s.target = cand[uniformRandom(rng, 0, cand.length - 1)].slotIndex;
      }
    }
    return s;
  });
}

// ---------------------------------------------------------------- simulação
function run({ scenario, policy, seed, creatureMode = 'GI', profile = RAT, maxTicks = 400, dmgScale = false }) {
  const sc = SCENARIOS[scenario];
  const map = sc.map;
  const reach = staticReachability(map);
  const rng = createSeededRandom(`exp01:${scenario}:${seed}`);
  const actors = sc.actors.map((tile, slotIndex) => ({ slotIndex, tile, health: 100000, downed: false, current: -1 }));
  // HP máximo alterna 30/60 para separar HP absoluto de HP percentual
  const creatures = sc.creatures.map(([pos, hp], i) => ({ position: pos, health: i % 2 ? hp * 2 : hp, maxHealth: i % 2 ? 60 : 30, state: {} }));
  const log = [];
  const m = { ticks: 0, voluntarySwitches: 0, forcedSwitches: 0, actorPingPong: 0, damageTaken: 0,
    distinctTargetsSum: 0, partyAttackTicks: 0, overkill: 0, creatureRetargets: 0, creaturePingPong: 0, idleActorTicks: 0 };
  const actorHistory = actors.map(() => []);
  let frontlinePrev = -1;
  const creatureHistory = creatures.map(() => []);
  const occupied = (except) => (t) =>
    actors.some((a) => a !== except && a.tile.x === t.x && a.tile.y === t.y) ||
    creatures.some((c) => c !== except && c.health > 0 && c.position.x === t.x && c.position.y === t.y);

  for (let tick = 1; tick <= maxTicks; tick += 1) {
    if (creatures.every((c) => c.health <= 0)) break;
    m.ticks = tick;
    // 1) alvo das criaturas
    const tActors = actors.map((a) => ({ slotIndex: a.slotIndex, tile: a.tile, health: a.health, downed: false }));
    let states;
    if (creatureMode === 'GI') {
      states = selectTargetsForTick({ tick, actors: tActors, reach, blocked: () => false,
        creatures: creatures.map((c) => ({ health: c.health, position: c.health > 0 ? c.position : undefined, state: c.state, profile })) }, rng).states;
    } else {
      states = canaryMeleeRetarget(tick, creatures, tActors, reach, rng, profile);
    }
    states.forEach((s, i) => {
      const before = creatures[i].state.target;
      if (creatures[i].health > 0 && before !== undefined && s.target !== undefined && s.target !== before) {
        m.creatureRetargets += 1;
        const h = creatureHistory[i];
        if (h.length >= 2 && h[h.length - 2] === s.target) m.creaturePingPong += 1;
      }
      if (s.target !== undefined && creatureHistory[i].at(-1) !== s.target) creatureHistory[i].push(s.target);
      creatures[i].state = s;
    });
    // 2) movimento das criaturas (planejador real do GI)
    creatures.forEach((c) => {
      if (c.health <= 0 || c.state.target === undefined) return;
      const goal = actors[c.state.target].tile;
      if (isAdjacent(c.position, goal)) return;
      const occ = occupied(c);
      const next = stepToward(map, c.position, meleeGoals(map, goal, occ), occ);
      if (next) c.position = next;
    });
    // 3) atores agem em ordem de slot
    let frontlineTarget = -1;
    const attacked = new Set();
    actors.forEach((a) => {
      const view = {
        slot: a.slotIndex, current: a.current, frontlineTarget, frontlinePrev,
        creatures: creatures.map((c) => ({ health: Math.max(0, c.health), maxHealth: c.maxHealth })),
        inReach: (i) => creatures[i].health > 0 && chebyshev(a.tile, creatures[i].position) <= sc.reach,
        dist: (i) => chebyshev(a.tile, creatures[i].position),
      };
      const choice = POLICIES[policy](view);
      if (a.slotIndex === 0) frontlineTarget = choice;
      if (a.current >= 0 && choice !== a.current) {
        const prevAlive = creatures[a.current].health > 0 && view.inReach(a.current);
        if (prevAlive && choice >= 0) m.voluntarySwitches += 1; else if (choice >= 0) m.forcedSwitches += 1;
      }
      if (choice >= 0 && actorHistory[a.slotIndex].at(-1) !== choice) {
        const h = actorHistory[a.slotIndex];
        if (h.length >= 2 && h[h.length - 2] === choice && creatures[h[h.length - 1]].health > 0) m.actorPingPong += 1;
        h.push(choice);
      }
      if (choice < 0) { m.idleActorTicks += 1; a.current = -1; return; }
      a.current = choice;
      const dmg = uniformRandom(rng, 4, 12);
      m.overkill += Math.max(0, dmg - creatures[choice].health);
      creatures[choice].health -= dmg;
      attacked.add(choice);
      log.push([tick, 'a', a.slotIndex, choice, dmg]);
    });
    frontlinePrev = frontlineTarget;
    if (actors.length > 1 && attacked.size > 0) { m.distinctTargetsSum += attacked.size; m.partyAttackTicks += 1; }
    // 4) criaturas atacam se adjacentes ao alvo
    creatures.forEach((c, i) => {
      if (c.health <= 0 || c.state.target === undefined) return;
      const t = actors[c.state.target];
      if (!isAdjacent(c.position, t.tile)) return;
      // dmgScale: dano da criatura proporcional ao HP máximo (30 → 0..3, 60 → 0..6)
      const dmg = uniformRandom(rng, 0, dmgScale ? (3 * c.maxHealth) / 30 : 3);
      t.health -= dmg; m.damageTaken += dmg;
      log.push([tick, 'c', i, c.state.target, dmg]);
    });
  }
  m.cleared = creatures.every((c) => c.health <= 0);
  m.hash = createHash('sha256').update(JSON.stringify(log)).digest('hex').slice(0, 16);
  m.draws = rng.drawCount;
  return m;
}

// ---------------------------------------------------------------- execução
const SEEDS = 200;
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs) => { const mu = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - mu) ** 2))); };
const stat = (ms, k) => { const xs = ms.map((x) => x[k]); return { mean: +mean(xs).toFixed(3), sd: +sd(xs).toFixed(3) }; };
const rows = [];
let determinismFailures = 0;
let pairs = 0;
const cell = (args) => {
  const ms = [];
  for (let s = 0; s < SEEDS; s += 1) {
    const a = run({ ...args, seed: s });
    const b = run({ ...args, seed: s });
    pairs += 1;
    if (a.hash !== b.hash || a.draws !== b.draws) determinismFailures += 1;
    ms.push(a);
  }
  return ms;
};
// A: alvo do ator; A2 = mesmo, com dano da criatura proporcional ao HP máximo
for (const dmgScale of [false, true]) {
  for (const scenario of Object.keys(SCENARIOS)) {
    const pols = SCENARIOS[scenario].actors.length > 1 ? Object.keys(POLICIES)
      : Object.keys(POLICIES).filter((p) => !p.startsWith('ASSIST'));
    for (const policy of pols) {
      const ms = cell({ scenario, policy, dmgScale });
      rows.push({ exp: dmgScale ? 'A2' : 'A', scenario, policy, runs: SEEDS, cleared: ms.filter((x) => x.cleared).length,
        ticks: stat(ms, 'ticks'), voluntarySwitches: stat(ms, 'voluntarySwitches'), forcedSwitches: stat(ms, 'forcedSwitches'),
        actorPingPong: stat(ms, 'actorPingPong'), damageTaken: stat(ms, 'damageTaken'), idleActorTicks: stat(ms, 'idleActorTicks'),
        overkill: stat(ms, 'overkill'),
        distinctTargetsPerPartyTick: SCENARIOS[scenario].actors.length > 1
          ? +mean(ms.map((x) => x.distinctTargetsSum / Math.max(1, x.partyAttackTicks))).toFixed(3) : null });
    }
  }
}
// B: retarget da criatura — GI P6 × Canary-baseline melee, varrendo perfis
const PROFILES = { 'RAT(chance0)': RAT, 'nearest100(30%/2s)': SWITCHY, 'misto70/10/10/10(30%/2s)': SWITCHY_MIXED, 'random100(30%/2s)': SWITCHY_RANDOM };
for (const [name, profile] of Object.entries(PROFILES)) {
  for (const mode of ['GI', 'CANARY_MELEE']) {
    const ms = cell({ scenario: 'PARTY_OPEN', policy: 'FIRST_IN_REACH', creatureMode: mode, profile });
    rows.push({ exp: 'B', scenario: 'PARTY_OPEN', policy: `creature:${mode}:${name}`, runs: SEEDS,
      cleared: ms.filter((x) => x.cleared).length, ticks: stat(ms, 'ticks'),
      creatureRetargets: stat(ms, 'creatureRetargets'), creaturePingPong: stat(ms, 'creaturePingPong'),
      damageTaken: stat(ms, 'damageTaken') });
  }
}
// C: custo por decisão. 'pior caso': só a ÚLTIMA criatura está em alcance (varredura completa)
const bench = [];
for (const kase of ['pior_caso', 'todas_em_alcance']) {
  for (const n of [8, 64]) {
    for (const policy of Object.keys(POLICIES)) {
      const v = { slot: 1, current: -1, frontlineTarget: -1, frontlinePrev: -1,
        creatures: Array.from({ length: n }, (_, i) => ({ health: 5 + ((i * 7) % 25), maxHealth: 30 })),
        inReach: kase === 'pior_caso' ? (i) => i === n - 1 : () => true, dist: (i) => 1 + (i % 4) };
      const N = 200000; let sink = 0;
      for (let i = 0; i < 20000; i += 1) sink += POLICIES[policy](v);
      const t0 = process.hrtime.bigint();
      for (let i = 0; i < N; i += 1) sink += POLICIES[policy](v);
      bench.push({ exp: 'C', case: kase, creatures: n, policy, nsPerDecision: +(Number(process.hrtime.bigint() - t0) / N).toFixed(1), sink: sink % 7 });
    }
  }
}
const out = { experiment: 'EXP-01-1', revision: 2, giSnapshot: '112a753fc32d7ededecfd3a4f82595e1bddad172', node: process.version,
  seedsPerCell: SEEDS, pairs, determinismFailures, rows, bench };
writeFileSync(`${outDir}/EXP-01-1_results.json`, JSON.stringify(out, null, 2));
// sem o bloco bench (dependente da máquina), para o hash de reprodutibilidade
writeFileSync(`${outDir}/EXP-01-1_results_deterministic.json`, JSON.stringify({ ...out, node: undefined, bench: undefined }, null, 2));
console.log(JSON.stringify({ pairs, determinismFailures, rows: rows.length, bench: bench.length }));
