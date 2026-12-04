// EXP-02-1 — esgotos com a POPULAÇÃO AUTORADA (Re-verificação da Review HIGH, achado 1). Código DO LABORATÓRIO.
// Geometria e população vêm do conteúdo do snapshot 112a753f, lido em tempo de execução (não copiado):
// solo (Rookgaard é solo), entrada `entry`, salas 1..10 uma por vez, N ratos da sala nos primeiros spawns livres da
// região da sala (aproximação de `arbitrateSpawn`), sala seguinte só quando a atual é limpa.
// Durações de passo: REAL = as do GI para o Main nível 1 (speed 110 → 550 ms = 11 beats) e o rato (speed 67 → 900 ms
// = 18 beats), chão padrão 150, calculadas com a curva de `step.ts` (calculatedStepSpeed/stepArithmetic) fora deste
// arquivo; LAB = as do run.mjs (ator 4 beats, criatura 3–8 sorteado), só como sensibilidade.
// Sem combate: criatura engajada (adjacente ao ator) "morre" depois de K beats adjacentes (K sorteado por semente).
// Braços: SEM_MEMO (o GI hoje) e MEMO_TODA_ENTRADA (versão sobe em chegada, partida, morte e spawn) — ambos com o
// `stepToward`/`meleeGoals` reais. Mede: travas, salas limpas, buscas, rastro.
// Uso: node sewers_authored.mjs <gi-engine-02.bundle.mjs> <rookgaard.json> <out.json>
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const [, , bundlePath, contentPath, outFile] = process.argv;
const gi = await import(bundlePath);
const content = JSON.parse(readFileSync(contentPath, 'utf8'));
const src = content.definitions.find((d) => d.key === 'map.rookgaard.sewers');
const hunt = content.definitions.find((d) => d.key === 'hunt.rookgaard.sewers');
const map = gi.compileMap(src); const W = map.width; const Z = map.z;
const tid = (p) => p.y * W + p.x; const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function rng32(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function run(policy, seed, speeds = 'REAL') {
  const r = rng32(seed); const actor = { p: { x: src.entry.x, y: src.entry.y, z: Z }, mv: null, speed: speeds === 'REAL' ? 11 : 4 };
  let creatures = []; let room = 0; let version = 1; const memo = new Map(); const th = createHash('sha256');
  const m = { searches: 0, skipped: 0, roomsCleared: 0, deadlockBeats: 0, maxIdle: 0 }; let lastMove = 0;
  const spawnRoom = () => { const rm = hunt.rooms[room]; const reg = src.regions.find((g) => g.room === rm.number); const n = rm.creatures.reduce((s, c) => s + c.count, 0);
    const taken = new Set([tid(actor.p), ...creatures.map((c) => tid(c.p))]); let k = 0;
    for (const s of reg.spawns) { if (k >= n) break; if (taken.has(s.y * W + s.x)) continue; creatures.push({ p: { x: s.x, y: s.y, z: Z }, mv: null, speed: speeds === 'REAL' ? (r(), 18) : 3 + Math.floor(r() * 6), killIn: 10 + Math.floor(r() * 30), idle: 0 }); taken.add(s.y * W + s.x); k++; }
    version++; };
  spawnRoom();
  const takenFor = (self) => { const s = new Set(); for (const e of [actor, ...creatures]) { if (e === self) continue; s.add(tid(e.p)); if (e.mv) s.add(tid(e.mv.to)); } return s; };
  const depart = (e, key, goalsFor) => {
    if (policy === 'MEMO_TODA_ENTRADA' && memo.get(key) === version) { m.skipped++; return false; }
    const set = takenFor(e); const bl = (p) => set.has(tid(p)); m.searches++;
    const next = gi.stepToward(map, e.p, goalsFor(bl), bl);
    if (!next) { memo.set(key, version); return false; }
    const diag = next.x !== e.p.x && next.y !== e.p.y; e.mv = { to: next, at: beat + e.speed * (diag ? 3 : 1) }; version++; th.update(`${beat}:${key}:${tid(next)};`); return true;
  };
  let beat = 0;
  for (beat = 0; beat < 6000 && room < hunt.rooms.length; beat++) {
    for (const e of [actor, ...creatures]) if (e.mv && beat >= e.mv.at) { e.p = e.mv.to; e.mv = null; version++; lastMove = beat; }
    // mortes (sem combate): adjacente há killIn beats
    const before = creatures.length; creatures = creatures.filter((c) => !(cheb(c.p, actor.p) === 1 && c.mv === null && --c.killIn <= 0)); if (creatures.length !== before) { version++; th.update(`${beat}:death;`); }
    if (creatures.length === 0) { m.roomsCleared++; room++; if (room < hunt.rooms.length) spawnRoom(); continue; }
    if (!actor.mv && !creatures.some((c) => cheb(c.p, actor.p) === 1)) { creatures.some((c, i) => depart(actor, `A|${tid(c.p)}`, (bl) => gi.meleeGoals(map, c.p, bl))); }
    creatures.forEach((c, i) => { if (c.mv || cheb(c.p, actor.p) === 1) { c.idle = 0; return; } const moved = depart(c, `C${i}|${tid(actor.p)}`, (bl) => gi.meleeGoals(map, actor.p, bl)); c.idle = moved ? 0 : c.idle + 1; m.maxIdle = Math.max(m.maxIdle, c.idle); });
    if (beat - lastMove > 200) { m.deadlockBeats = beat - lastMove; break; }
  }
  th.update(`${beat}|${room}`);
  return { seed, speeds, beats: beat, ...m, finished: room >= hunt.rooms.length, trace: th.digest('hex') };
}
const seeds = Array.from({ length: 20 }, (_, i) => 101 + i);
const out = { scenario: 'map.rookgaard.sewers + hunt.rookgaard.sewers (solo, salas 1..10 uma por vez, 1–4 ratos por sala)', arms: {}, summary: {} };
for (const sp of ['REAL', 'LAB']) {
  for (const p of ['SEM_MEMO', 'MEMO_TODA_ENTRADA']) out.arms[`${sp}_${p}`] = seeds.map((s) => run(p, s, sp));
  const a = out.arms[`${sp}_SEM_MEMO`], b = out.arms[`${sp}_MEMO_TODA_ENTRADA`];
  out.summary[sp] = { runs: a.length, finished_all_rooms: a.filter((x) => x.finished).length, deadlocked_runs: a.filter((x) => x.deadlockBeats > 0).length, unfinished_moving_runs: a.filter((x) => !x.finished && x.deadlockBeats === 0).length, max_idle_beats_max: Math.max(...a.map((x) => x.maxIdle)), beats_mean_finished: Math.round(a.filter((x) => x.finished).reduce((s, x) => s + x.beats, 0) / Math.max(1, a.filter((x) => x.finished).length)), searches_mean: a.reduce((s, x) => s + x.searches, 0) / a.length, memo_skipped_mean: b.reduce((s, x) => s + x.skipped, 0) / b.length, memo_traces_identical: a.every((x, i) => x.trace === b[i].trace), reproducible: run('SEM_MEMO', 101, sp).trace === a[0].trace };
}
writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.summary));
