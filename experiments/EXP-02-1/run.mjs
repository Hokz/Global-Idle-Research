// EXP-02-1 — Pathfinding e colisão (R&D-02). Código DO LABORATÓRIO.
// Nenhum código de referência copiado: os modelos "Canary" são paráfrases escritas a partir da leitura
// (S7 map.cpp:1009-1193, astarnodes.cpp; checkSightLine map.cpp:845-948), nunca compilados nem executados.
// O braço GI_REAL chama o `stepToward` real do snapshot 112a753f (bundle local, nunca publicado).
//
// Uso: node --expose-gc run.mjs <gi-engine-02.bundle.mjs> <outDir> [quick]
import { createHash } from 'node:crypto';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const SEWERS_PATH = '/home/user/research-local/gi-snapshot/packages/game-data/content/rookgaard.json';
import { PerformanceObserver } from 'node:perf_hooks';
import os from 'node:os';

const [, , bundlePath, outDir, modeArg] = process.argv;
if (!bundlePath || !outDir) throw new Error('uso: node --expose-gc run.mjs <bundle> <outDir> [quick]');
const QUICK = modeArg === 'quick';
const PARTS = process.env.PARTS ?? 'ABCD'; // fragmentação opcional (PARTS=A|B|C|D, SCN=lista de cenários); merge.mjs recompõe o JSON
const gi = await import(bundlePath);
mkdirSync(outDir, { recursive: true });

// ───────────────────────── utilidades ─────────────────────────
function rng32(seed) { // mulberry32 (domínio público), só para gerar cenários
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sha = (o) => createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex');
const pct = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const r3 = (x) => (x === null || x === undefined ? x : Math.round(x * 1000) / 1000);
const dist = (ns) => ({ n: ns.length, mean_us: r3(mean(ns) / 1000), p50_us: r3(pct(ns, 0.5) / 1000), p90_us: r3(pct(ns, 0.9) / 1000), p99_us: r3(pct(ns, 0.99) / 1000), max_us: r3(Math.max(...ns) / 1000) });

const SOLID = 1, PATH = 2, PROJ = 4, WALL = SOLID | PATH | PROJ;
const Z = 7;
const STEPS = gi.STEPS; // mesma ordem do GI
const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
const stepCost = (dx, dy) => (dx !== 0 && dy !== 0 ? 35 : 10);

function makeMap(width, height, flags) { return { key: `lab-${width}x${height}`, width, height, z: Z, flags }; }
function walled(w, h) { const f = new Uint8Array(w * h); for (let x = 0; x < w; x++) { f[x] = WALL; f[(h - 1) * w + x] = WALL; } for (let y = 0; y < h; y++) { f[y * w] = WALL; f[y * w + w - 1] = WALL; } return f; }
/** Mapa aberto com paredes aleatórias (densidade d) e alguns tiles só `blockPathFind` (sludge). */
function openMap(w, h, d, seed, pathOnly = 0.01) {
  const r = rng32(seed); const f = walled(w, h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const u = r(); if (u < d) f[y * w + x] = WALL; else if (u < d + pathOnly) f[y * w + x] = PATH; }
  return makeMap(w, h, f);
}
/** Duas salas 13×13 ligadas por um corredor de 1 tile e comprimento L. */
function corridorMap(L) {
  const room = 13, w = room * 2 + L + 2, h = room + 2; const f = new Uint8Array(w * h).fill(WALL);
  for (let y = 1; y <= room; y++) for (let x = 1; x <= room; x++) { f[y * w + x] = 0; f[y * w + x + room + L] = 0; }
  const cy = 1 + (room >> 1); for (let x = room + 1; x < room + 1 + L; x++) f[cy * w + x] = 0;
  return { map: makeMap(w, h, f), roomA: { x0: 1, x1: room, y0: 1, y1: room }, roomB: { x0: room + L + 1, x1: room * 2 + L, y0: 1, y1: room } };
}
const standable = (m, x, y) => x >= 0 && y >= 0 && x < m.width && y < m.height && (m.flags[y * m.width + x] & SOLID) === 0;
const through = (m, x, y) => standable(m, x, y) && (m.flags[y * m.width + x] & PATH) === 0;
const pos = (x, y) => ({ x, y, z: Z });

// ───────────────────────── planejadores do laboratório ─────────────────────────
// (1) GI_REPLICA — paráfrase instrumentada do `stepToward` do GI (mesma regra, mesmo desempate f, g, índice).
function giReplica(map, from, goals, blocked, limit = 4096, st = {}) {
  st.expanded = 0; st.scanned = 0; st.hEvals = 0; st.blockedCalls = 0; st.peakOpen = 0; st.entries = 0; st.cost = null;
  if (goals.length === 0) return null;
  const here = goals.filter((g) => g.z === from.z); if (here.length === 0) return null;
  const W = map.width; const goalIds = new Set(here.map((g) => g.y * W + g.x)); const start = from.y * W + from.x;
  if (goalIds.has(start)) return null;
  const h = (x, y) => { let b = Infinity; for (const g of here) { st.hEvals++; const e = (Math.abs(g.x - x) + Math.abs(g.y - y)) * 10; if (e < b) b = e; } return b; };
  const came = new Map(); const gm = new Map([[start, 0]]); const open = new Set([start]);
  while (open.size > 0 && st.expanded < limit) {
    let best = -1, bf = Infinity, bg = Infinity;
    for (const n of open) { st.scanned++; const ng = gm.get(n); const f = ng + h(n % W, Math.floor(n / W)); if (f < bf || (f === bf && (ng < bg || (ng === bg && n < best)))) { best = n; bf = f; bg = ng; } }
    open.delete(best); st.expanded++;
    if (goalIds.has(best)) { st.cost = gm.get(best); st.entries = gm.size + came.size; let n = best; while (came.get(n) !== start) { const p = came.get(n); if (p === undefined) return null; n = p; } return pos(n % W, Math.floor(n / W)); }
    const bx = best % W, by = Math.floor(best / W);
    for (const [dx, dy] of STEPS) {
      const nx = bx + dx, ny = by + dy; const id = ny * W + nx; const goal = goalIds.has(id);
      if (!standable(map, nx, ny)) continue; if (!goal && !through(map, nx, ny)) continue;
      if (!goal) { st.blockedCalls++; if (blocked(pos(nx, ny))) continue; }
      const t = bg + stepCost(dx, dy);
      if (t < (gm.get(id) ?? Infinity)) { gm.set(id, t); came.set(id, best); open.add(id); if (open.size > st.peakOpen) st.peakOpen = open.size; }
    }
  }
  st.entries = gm.size + came.size; return null;
}

// (2) HEAP — A* com heap binário, mesma ordem total (f, g, índice), conjunto fechado, rascunho reaproveitado
//     (marcação por geração). `weight` > 0 transforma ocupação em custo (planejamento), nunca em permissão.
const scratch = new Map();
function scratchFor(n, pure = false) {
  let s = pure ? null : scratch.get(n);
  if (!s) { s = { gen: 0, stamp: new Uint32Array(n), g: new Int32Array(n), parent: new Int32Array(n), closed: new Uint32Array(n), hst: new Uint32Array(n), h: new Int32Array(n), goal: new Uint32Array(n), hf: [], hg: [], hid: [] }; if (!pure) scratch.set(n, s); }
  s.gen = (s.gen + 1) >>> 0; if (s.gen === 0) { s.stamp.fill(0); s.closed.fill(0); s.hst.fill(0); s.goal.fill(0); s.gen = 1; }
  s.hf.length = 0; s.hg.length = 0; s.hid.length = 0; return s;
}
function hless(s, i, j) { return s.hf[i] < s.hf[j] || (s.hf[i] === s.hf[j] && (s.hg[i] < s.hg[j] || (s.hg[i] === s.hg[j] && s.hid[i] < s.hid[j]))); }
function hswap(s, i, j) { let t = s.hf[i]; s.hf[i] = s.hf[j]; s.hf[j] = t; t = s.hg[i]; s.hg[i] = s.hg[j]; s.hg[j] = t; t = s.hid[i]; s.hid[i] = s.hid[j]; s.hid[j] = t; }
function hpush(s, f, g, id) { s.hf.push(f); s.hg.push(g); s.hid.push(id); let i = s.hf.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (!hless(s, i, p)) break; hswap(s, i, p); i = p; } }
function hpop(s) { const n = s.hf.length - 1; hswap(s, 0, n); const r = [s.hf.pop(), s.hg.pop(), s.hid.pop()]; let i = 0; const m = s.hf.length; for (;;) { const l = 2 * i + 1, rr = l + 1; let b = i; if (l < m && hless(s, l, b)) b = l; if (rr < m && hless(s, rr, b)) b = rr; if (b === i) break; hswap(s, i, b); i = b; } return r; }
function heapAstar(map, from, goals, blocked, limit = 4096, st = {}, opt = {}) {
  const weight = opt.weight ?? 0; const hybrid = !!opt.hybrid; const wantPath = !!opt.path;
  st.expanded = 0; st.blockedCalls = 0; st.peakOpen = 0; st.cost = null; st.path = null; st.entries = 0;
  if (goals.length === 0) return null;
  const here = goals.filter((g) => g.z === from.z); if (here.length === 0) return null;
  const W = map.width; const s = scratchFor(W * map.height, !!opt.pure); const gen = s.gen;
  for (const g of here) s.goal[g.y * W + g.x] = gen;
  const start = from.y * W + from.x; if (s.goal[start] === gen) return null;
  const H = (id) => { if (s.hst[id] === gen) return s.h[id]; const x = id % W, y = (id - x) / W; let b = 0x7fffffff; for (const g of here) { const e = (Math.abs(g.x - x) + Math.abs(g.y - y)) * 10; if (e < b) b = e; } s.hst[id] = gen; s.h[id] = b; return b; };
  s.stamp[start] = gen; s.g[start] = 0; s.parent[start] = -1; hpush(s, H(start), 0, start); let created = 1;
  while (st.expanded < limit) {
    let cur = -1, cg = 0;
    while (s.hf.length > 0) { const [, g, id] = hpop(s); if (s.closed[id] === gen || g !== s.g[id]) continue; cur = id; cg = g; break; }
    if (cur < 0) break;
    s.closed[cur] = gen; st.expanded++;
    if (s.goal[cur] === gen) {
      st.cost = cg; st.entries = created; let n = cur; const path = wantPath ? [n] : null;
      while (s.parent[n] !== start) { n = s.parent[n]; if (n < 0) return null; if (path) path.push(n); }
      if (path) st.path = path.reverse().map((id) => pos(id % W, (id - (id % W)) / W));
      return pos(n % W, (n - (n % W)) / W);
    }
    const bx = cur % W, by = (cur - bx) / W;
    for (const [dx, dy] of STEPS) {
      const nx = bx + dx, ny = by + dy; if (!standable(map, nx, ny)) continue; const id = ny * W + nx; const goal = s.goal[id] === gen;
      if (!goal && !through(map, nx, ny)) continue;
      let extra = 0;
      if (!goal) { st.blockedCalls++; if (blocked(pos(nx, ny))) { if (weight <= 0 || (hybrid && cur === start)) continue; extra = weight; } }
      const t = cg + stepCost(dx, dy) + extra;
      if (s.stamp[id] !== gen || t < s.g[id]) { if (s.stamp[id] !== gen) created++; s.stamp[id] = gen; s.g[id] = t; s.parent[id] = cur; hpush(s, t + H(id), t, id); if (s.hf.length > st.peakOpen) st.peakOpen = s.hf.length; }
    }
  }
  st.entries = created; return null;
}

// (3) Guarda estática exata: componentes de tiles "through" (8 vizinhos). Ocupação só REMOVE tiles, logo
//     "estaticamente inalcançável" ⇒ o planejador devolve null de qualquer forma. Verificado abaixo (0 divergências).
function labelThrough(map) {
  const W = map.width, N = W * map.height; const lab = new Int32Array(N).fill(-1); let c = 0; const q = new Int32Array(N);
  for (let id = 0; id < N; id++) { if (lab[id] !== -1 || !through(map, id % W, (id / W) | 0)) continue; let h = 0, t = 0; q[t++] = id; lab[id] = c;
    while (h < t) { const cur = q[h++]; const x = cur % W, y = (cur / W) | 0; for (const [dx, dy] of STEPS) { const nx = x + dx, ny = y + dy; if (!through(map, nx, ny)) continue; const n = ny * W + nx; if (lab[n] === -1) { lab[n] = c; q[t++] = n; } } } c++; }
  return lab;
}
function staticallyReachable(map, lab, from, goals) {
  const W = map.width; const S = new Set();
  for (const [dx, dy] of STEPS) { const nx = from.x + dx, ny = from.y + dy; if (through(map, nx, ny)) S.add(lab[ny * W + nx]); }
  for (const g of goals) { if (g.z !== from.z) continue; if (cheb(g.x, g.y, from.x, from.y) <= 1) return true; if (!standable(map, g.x, g.y)) continue;
    for (const [dx, dy] of STEPS) { const nx = g.x + dx, ny = g.y + dy; if (through(map, nx, ny) && S.has(lab[ny * W + nx])) return true; } }
  return false;
}

// (4) Ótimo exato (Dijkstra) para medir correção de custo, mesma semântica de bloqueio do GI.
function exactCost(map, from, goals, blocked) {
  const W = map.width, N = W * map.height; const goalIds = new Set(goals.map((g) => g.y * W + g.x)); const start = from.y * W + from.x; if (goalIds.has(start)) return 0;
  const d = new Float64Array(N).fill(Infinity); d[start] = 0; const s = { hf: [], hg: [], hid: [] }; hpush(s, 0, 0, start); const done = new Uint8Array(N);
  while (s.hf.length) { const [c, , id] = hpop(s); if (done[id]) continue; done[id] = 1; if (goalIds.has(id)) return c; const x = id % W, y = (id / W) | 0;
    for (const [dx, dy] of STEPS) { const nx = x + dx, ny = y + dy; if (!standable(map, nx, ny)) continue; const n = ny * W + nx; const goal = goalIds.has(n); if (!goal && (!through(map, nx, ny) || blocked(pos(nx, ny)))) continue; const t = c + stepCost(dx, dy); if (t < d[n]) { d[n] = t; hpush(s, t, 0, n); } } }
  return null;
}

// (5) Modelo do A* de perseguição do Canary baseline (paráfrase da leitura de S7 map.cpp:1009-1193 /
//     getPathMatchingCond com maxSearchDist=12, astarnodes.cpp; caminho escalar de getBestNode, empate no menor índice).
//     Heurística 8·((dX−sX)+(dY−sY)+max(dX,dY)) contra o tile do ALVO; 5 vizinhos "para frente" após o 1º nó;
//     tabela de 512 nós; ocupação = bloqueio (o caso comum: monstro sem push, ver estudo §3.3).
// Ordem de vizinhos do Canary: oeste, sul, leste, norte, depois NO, NE, SE, SO (map.cpp:1010-1012; a tabela de 5
// vizinhos :1014-1023 é essa ordem com os 3 do lado do pai removidos). Diferenças declaradas do modelo: metas com só
// `blockPathFind` (sludge) não são alcançáveis aqui (o Dijkstra exato as aceita); sem `clearSight`; o teto de 100 nós
// fechados (map.cpp:1147, :1341) não se aplica porque a perseguição usa maxSearchDist = 12.
const CANARY_ORDER = [[-1, 0], [0, 1], [1, 0], [0, -1], [-1, -1], [1, -1], [1, 1], [-1, 1]];
function canaryFollowModel(map, from, target, blocked, st = {}) {
  st.expanded = 0; st.cost = null; st.reason = null;
  const MAXN = 512, MAXD = 12; const W = map.width;
  const nodes = [{ x: from.x, y: from.y, cost: 0, h: 0, parent: -1, open: true }]; const index = new Map([[from.y * W + from.x, 0]]);
  const sX = Math.abs(target.x - from.x), sY = Math.abs(target.y - from.y);
  const isGoal = (x, y) => cheb(x, y, target.x, target.y) === 1;
  let found = -1;
  for (;;) {
    let best = -1, bv = Infinity; for (let i = 0; i < nodes.length; i++) { if (!nodes[i].open) continue; const v = nodes[i].cost + nodes[i].h; if (v < bv) { bv = v; best = i; } }
    if (best < 0) break;
    const n = nodes[best];
    if (isGoal(n.x, n.y)) { found = best; break; }
    let dirs = CANARY_ORDER;
    if (n.parent >= 0) { const p = nodes[n.parent]; const ox = p.x - n.x, oy = p.y - n.y;
      dirs = CANARY_ORDER.filter(([dx, dy]) => (ox !== 0 && oy !== 0) ? !((dx === ox && dy === oy) || (dx === ox && dy === 0) || (dx === 0 && dy === oy)) : (ox !== 0 ? dx !== ox : dy !== oy)); }
    let full = false;
    for (const [dx, dy] of dirs) {
      const nx = n.x + dx, ny = n.y + dy; if (cheb(nx, ny, from.x, from.y) > MAXD) continue;
      const key = ny * W + nx; const ex = index.get(key);
      if (ex === undefined) { if (!through(map, nx, ny) || blocked(pos(nx, ny))) continue; }
      const c = n.cost + stepCost(dx, dy);
      if (ex !== undefined) { const e = nodes[ex]; if (e.cost <= c) continue; e.cost = c; e.parent = best; e.open = true; continue; }
      if (nodes.length >= MAXN) { full = true; break; }
      const dX = Math.abs(target.x - nx), dY = Math.abs(target.y - ny);
      index.set(key, nodes.length); nodes.push({ x: nx, y: ny, cost: c, h: ((dX - sX) << 3) + ((dY - sY) << 3) + (Math.max(dX, dY) << 3), parent: best, open: true });
    }
    n.open = false; st.expanded++;
    if (full) { st.reason = 'TABLE_FULL'; break; }
  }
  if (found < 0) { st.reason = st.reason ?? 'EXHAUSTED'; return null; }
  st.cost = nodes[found].cost; let i = found; while (nodes[i].parent !== 0 && nodes[i].parent !== -1) i = nodes[i].parent; return pos(nodes[i].x, nodes[i].y);
}

// ───────────────────────── linha de visão ─────────────────────────
const blocksP = (m, x, y) => x < 0 || y < 0 || x >= m.width || y >= m.height || (m.flags[y * m.width + x] & PROJ) !== 0;
/**
 * Linha de visão canônica em ponto fixo (algoritmo de Wu/Abrash, publicado), escrita a partir de uma ESPECIFICAÇÃO DE
 * COMPORTAMENTO do S7 checkSightLine (map.cpp:845-948), não do texto: (1) mesma casa ou adjacente ⇒ visível;
 * (2) reta horizontal/vertical ⇒ testa as casas intermediárias; (3) senão, as pontas são ordenadas para o eixo maior
 * crescer; na k-ésima casa intermediária (k = 1..maior−1) o eixo menor já avançou w(k) = ⌊(a0 + k·q)/2^16⌋ casas, com
 * q = ⌊menor·2^16/maior⌋ e a0 = 0 (menor crescente) ou 2^16 − q (decrescente); (4) uma casa bloqueada só é ignorada
 * se a casa anterior do traçado já está a ≤ 1 do fim. Simetria decorre de (3).
 */
function losCanonical(m, a, b) {
  if (cheb(a.x, a.y, b.x, b.y) <= 1) return true;
  const steep = Math.abs(b.y - a.y) > Math.abs(b.x - a.x);
  const growMajor = steep ? b.y > a.y : b.x > a.x;
  const p = growMajor ? a : b, q = growMajor ? b : a;
  const major = steep ? q.y - p.y : q.x - p.x, minorSpan = steep ? q.x - p.x : q.y - p.y;
  const at = (k, w) => (steep ? [p.x + w, p.y + k] : [p.x + k, p.y + w]);
  if (minorSpan === 0) { for (let k = 1; k < major; k++) { const [x, y] = at(k, 0); if (blocksP(m, x, y)) return false; } return true; }
  const dir = Math.sign(minorSpan), step = Math.floor((Math.abs(minorSpan) * 65536) / major), a0 = dir < 0 ? 65536 - step : 0;
  let before = 0;
  for (let k = 1; k < major; k++) {
    const w = dir * Math.floor((a0 + k * step) / 65536); const [x, y] = at(k, w);
    if (blocksP(m, x, y)) { const [cx, cy] = at(k - 1, before); return cheb(cx, cy, q.x, q.y) <= 1; }
    before = w;
  }
  return true;
}
function bresenham(m, a, b) { // Bresenham clássico de a para b (direcional)
  let x = a.x, y = a.y; const dx = Math.abs(b.x - x), dy = -Math.abs(b.y - y), sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1; let err = dx + dy;
  for (;;) { if (x === b.x && y === b.y) return true; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } if ((x !== b.x || y !== b.y) && blocksP(m, x, y)) return false; }
}
const losBresSym = (m, a, b) => cheb(a.x, a.y, b.x, b.y) <= 1 || (bresenham(m, a, b) && bresenham(m, b, a)); // simétrico estrito
function losSupercover(m, a, b) { // todas as células que o segmento centro-a-centro toca; canto exato bloqueia se qualquer lado bloqueia
  if (cheb(a.x, a.y, b.x, b.y) <= 1) return true;
  const dx = b.x - a.x, dy = b.y - a.y, nx = Math.abs(dx), ny = Math.abs(dy), sx = Math.sign(dx), sy = Math.sign(dy); let x = a.x, y = a.y;
  for (let ix = 0, iy = 0; ix < nx || iy < ny;) {
    const dcmp = (1 + 2 * ix) * ny - (1 + 2 * iy) * nx;
    if (dcmp === 0) { if (blocksP(m, x + sx, y) || blocksP(m, x, y + sy)) return false; x += sx; y += sy; ix++; iy++; }
    else if (dcmp < 0) { x += sx; ix++; } else { y += sy; iy++; }
    if ((x !== b.x || y !== b.y) && blocksP(m, x, y)) return false;
  }
  return true;
}
const LOS = { CANONICAL: losCanonical, BRESENHAM_AB: bresenham, BRESENHAM_SYM: losBresSym, SUPERCOVER: losSupercover };

// ───────────────────────── A: correção, equivalência e custo (consultas isoladas) ─────────────────────────
const gc = globalThis.gc ?? (() => {});
let gcCount = 0; new PerformanceObserver((l) => { gcCount += l.getEntries().length; }).observe({ entryTypes: ['gc'] });
const hr = () => process.hrtime.bigint();

function randomFree(map, r, occ) { for (let k = 0; k < 100000; k++) { const x = 1 + Math.floor(r() * (map.width - 2)), y = 1 + Math.floor(r() * (map.height - 2)); if (through(map, x, y) && !occ.has(y * map.width + x) && !(map.island && cheb(x, y, map.island.x, map.island.y) <= 2)) return pos(x, y); } throw new Error('sem tile livre'); }
function sealedBox(map, cx, cy) { // ilha 3×3 murada (alvo inalcançável)
  const W = map.width; for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) map.flags[y * W + x] = (Math.abs(x - cx) === 2 || Math.abs(y - cy) === 2) ? WALL : 0;
  return pos(cx, cy);
}

function queriesFor(map, seed, n, occupants, kind) {
  const r = rng32(seed); const qs = [];
  for (let i = 0; i < n; i++) {
    const occ = new Set(); for (let k = 0; k < occupants; k++) { const t = randomFree(map, r, occ); occ.add(t.y * map.width + t.x); }
    const from = randomFree(map, r, occ); occ.delete(from.y * map.width + from.x);
    let target;
    if (kind === 'UNREACHABLE') target = map.island; else { do { target = randomFree(map, r, occ); } while (target.x === from.x && target.y === from.y); }
    const occSet = new Set(occ); occSet.delete(target.y * map.width + target.x);
    const blocked = (p) => occSet.has(p.y * map.width + p.x);
    qs.push({ from, target, blocked });
  }
  return qs;
}

const MAPS = QUICK ? [['32x32', 32, 32], ['67x37', 67, 37]] : [['32x32', 32, 32], ['67x37', 67, 37], ['128x128', 128, 128], ['256x256', 256, 256]];
const N_Q = QUICK ? 60 : 400, WARM = QUICK ? 20 : 200, REPS = QUICK ? 1 : 3;
const partA = { maps: {}, method: {} };
if (PARTS.includes('A')) for (const [name, w, h] of MAPS) {
  const map = openMap(w, h, 0.2, 1000 + w);
  map.island = sealedBox(map, w - 4, h - 4);
  const lab = labelThrough(map);
  for (const kind of ['REACHABLE', 'UNREACHABLE']) for (const occN of [0, 16, 64]) {
    const key = `${name}|${kind}|occ${occN}`; const qs = queriesFor(map, 77 + w + occN, N_Q, occN, kind);
    const c = { queries: qs.length, gi_null_but_reachable: 0, mism_heap_pure: 0, mism_expanded_per_query: 0, mism_replica: 0, mism_heap: 0, mism_guard: 0, gi_null: 0, gi_suboptimal: 0, canary_model: { evaluated: 0, evaluated_within12: 0, suboptimal_within12: 0, extra_cost_within12_mean_pct: null, suboptimal: 0, false_unreachable: 0, false_unreachable_within12: 0, table_full: 0, beyond12: 0, extra_cost_mean_pct: null }, expanded: [], scanned: [], hEvals: [], peakOpen: [], entries: [], heap_expanded: [] };
    const extra = [], extraIn = [];
    for (const q of qs) {
      const goals = gi.meleeGoals(map, q.target, q.blocked);
      const real = gi.stepToward(map, q.from, goals, q.blocked);
      const st = {}; const rep = giReplica(map, q.from, goals, q.blocked, 4096, st);
      const sh = {}; const hp = heapAstar(map, q.from, goals, q.blocked, 4096, sh); const hpp = heapAstar(map, q.from, goals, q.blocked, 4096, {}, { pure: true });
      const guarded = staticallyReachable(map, lab, q.from, goals) ? real : null;
      const same = (a, b) => (a === null && b === null) || (a && b && a.x === b.x && a.y === b.y);
      if (!same(real, rep)) c.mism_replica++; if (!same(real, hp)) c.mism_heap++; if (!same(real, hpp)) c.mism_heap_pure++; if (st.expanded !== sh.expanded) c.mism_expanded_per_query++; if (!same(real, guarded)) c.mism_guard++;
      if (real === null) c.gi_null++;
      const ex = exactCost(map, q.from, goals, q.blocked);
      if (real === null && ex !== null && ex > 0) c.gi_null_but_reachable++; // corte pelo limite de 4096 expansões
      if (st.cost !== null && ex !== null && st.cost !== ex) c.gi_suboptimal++;
      c.expanded.push(st.expanded); c.scanned.push(st.scanned); c.hEvals.push(st.hEvals); c.peakOpen.push(st.peakOpen); c.entries.push(st.entries); c.heap_expanded.push(sh.expanded);
      if (kind === 'REACHABLE') {
        const cs = {}; canaryFollowModel(map, q.from, q.target, q.blocked, cs); c.canary_model.evaluated++;
        if (cheb(q.from.x, q.from.y, q.target.x, q.target.y) > 13) c.canary_model.beyond12++;
        if (cs.cost === null && ex !== null) { c.canary_model.false_unreachable++; if (cs.reason === 'TABLE_FULL') c.canary_model.table_full++; if (cheb(q.from.x, q.from.y, q.target.x, q.target.y) <= 13) c.canary_model.false_unreachable_within12++; }
        if (cs.cost !== null && ex !== null && cs.cost > ex) { c.canary_model.suboptimal++; extra.push((cs.cost - ex) / ex * 100); }
        if (cheb(q.from.x, q.from.y, q.target.x, q.target.y) <= 13) { c.canary_model.evaluated_within12++; if (cs.cost !== null && ex !== null && cs.cost > ex) { c.canary_model.suboptimal_within12++; extraIn.push((cs.cost - ex) / ex * 100); } }
      }
    }
    c.canary_model.extra_cost_mean_pct = r3(mean(extra)); c.canary_model.extra_cost_within12_mean_pct = r3(mean(extraIn));
    const summ = (a) => ({ mean: r3(mean(a)), p50: pct(a, 0.5), p99: pct(a, 0.99), max: Math.max(...a) });
    for (const k of ['expanded', 'scanned', 'hEvals', 'peakOpen', 'entries', 'heap_expanded']) c[k] = summ(c[k]);
    // latência por chamada, braços intercalados, aquecimento e repetições
    const arms = {
      GI_REAL: (q, g) => gi.stepToward(map, q.from, g, q.blocked),
      GI_REAL_GUARD: (q, g) => (staticallyReachable(map, lab, q.from, g) ? gi.stepToward(map, q.from, g, q.blocked) : null),
      HEAP: (q, g) => heapAstar(map, q.from, g, q.blocked, 4096, {}),
      HEAP_PURE: (q, g) => heapAstar(map, q.from, g, q.blocked, 4096, {}, { pure: true }),
      HEAP_GUARD: (q, g) => (staticallyReachable(map, lab, q.from, g) ? heapAstar(map, q.from, g, q.blocked, 4096, {}) : null),
    };
    const goalsOf = qs.map((q) => gi.meleeGoals(map, q.target, q.blocked));
    const lat = Object.fromEntries(Object.keys(arms).map((a) => [a, []])); const alloc = Object.fromEntries(Object.keys(arms).map((a) => [a, []]));
    for (const a of Object.keys(arms)) for (let i = 0; i < Math.min(WARM, qs.length); i++) arms[a](qs[i], goalsOf[i]);
    const order = Object.keys(arms);
    for (let rep = 0; rep < REPS; rep++) for (let i = 0; i < qs.length; i++) {
      const rot = order.slice((i + rep) % order.length).concat(order.slice(0, (i + rep) % order.length));
      for (const a of rot) { const t0 = hr(); arms[a](qs[i], goalsOf[i]); lat[a].push(Number(hr() - t0)); }
    }
    // alocação: heapUsed antes/depois de 50 chamadas sem GC no meio (amostra descartada se houve GC)
    for (const a of order) for (let k = 0; k < 5; k++) { gc(); const g0 = gcCount; const m0 = process.memoryUsage().heapUsed; for (let i = 0; i < 50; i++) arms[a](qs[(k * 50 + i) % qs.length], goalsOf[(k * 50 + i) % qs.length]); const m1 = process.memoryUsage().heapUsed; if (gcCount === g0) alloc[a].push((m1 - m0) / 50); }
    c.latency = Object.fromEntries(order.map((a) => [a, dist(lat[a])]));
    c.alloc_bytes_per_call = Object.fromEntries(order.map((a) => [a, alloc[a].length ? Math.round(mean(alloc[a])) : 'GC_DURANTE_AMOSTRA']));
    partA.maps[key] = c;
  }
}
partA.method = { queries_per_cell: N_Q, warmup_calls_per_arm: WARM, repetitions: REPS, interleaving: 'rotação de braços por consulta', timer: 'process.hrtime.bigint por chamada', obstacle_density: 0.2, path_only_density: 0.01, limit: 4096 };

// ───────────────────────── B: simulação multiator (modelo do beat do GI, sem combate) ─────────────────────────
// Modelo: chegadas (atores por slot, depois criaturas por índice), partidas na mesma ordem; líder = regra
// chaseStep (para de andar se alguma criatura viva está adjacente; senão tenta criaturas na ordem do índice);
// seguidores = regra D5 (tile `follow` se livre, senão metas de melee do predecessor); criatura = anda até as metas
// de melee do alvo (alvo fixo = ator mais próximo no nascimento; o modelo NÃO roda o targeting nem o combate).
// Ocupação (`taken`) = tile e reserva de todos menos o próprio, como `takenBy`.
const ARMS_B = QUICK ? ['GI_REAL', 'GI_OPT', 'HEAP', 'HEAP_GUARD', 'HEAP_MEMO', 'W40_HYBRID', 'FIELD'] : ['GI_REAL', 'GI_OPT', 'HEAP', 'HEAP_GUARD', 'HEAP_MEMO', 'W40_PURE', 'W40_HYBRID', 'W10_HYBRID', 'W160_HYBRID', 'FIELD', 'CACHE'];
function simulate(scn, arm, seed, measureContention = false) {
  const { map } = scn; const W = map.width; const r = rng32(seed); const lab = scn.lab;
  const ents = []; const occ0 = new Set(); const tid = (p) => p.y * W + p.x;
  const place = (area) => { for (let k = 0; k < 10000; k++) { const x = area.x0 + Math.floor(r() * (area.x1 - area.x0 + 1)), y = area.y0 + Math.floor(r() * (area.y1 - area.y0 + 1)); const id = y * W + x; if (through(map, x, y) && !occ0.has(id)) { occ0.add(id); return pos(x, y); } } throw new Error('lotado'); };
  for (let s = 0; s < scn.party; s++) ents.push({ kind: 'A', slot: s, p: place(scn.partyArea), mv: null, speed: 4, follow: null, last: [], idle: 0, maxIdle: 0, engagedAt: null });
  for (let i = 0; i < scn.unreachable; i++) { const isl = scn.islands[i]; occ0.add(tid(isl)); ents.push({ kind: 'C', idx: i, p: isl, mv: null, speed: 3 + Math.floor(r() * 6), target: 0, last: [], idle: 0, maxIdle: 0, engagedAt: null, unreachable: true }); }
  for (let i = 0; i < scn.creatures; i++) ents.push({ kind: 'C', idx: scn.unreachable + i, p: place(scn.creatureArea), mv: null, speed: 3 + Math.floor(r() * 6), target: 0, last: [], idle: 0, maxIdle: 0, engagedAt: null });
  const actors = ents.filter((e) => e.kind === 'A'), creatures = ents.filter((e) => e.kind === 'C');
  for (const c of creatures) { let b = 0, bd = Infinity; for (const a of actors) { const d = cheb(c.p.x, c.p.y, a.p.x, a.p.y); if (d < bd) { bd = d; b = a.slot; } } c.target = b; }
  const m = { searches: 0, expanded: 0, nullSearches: 0, skippedByGuard: 0, skippedByMemo: 0, waitsOnOccupied: 0, illegal: 0, contention: 0, jitter: 0, cpu_ns: 0, fieldBuilds: 0, cacheHits: 0 };
  const th = createHash('sha256'); let version = 1; const memo = new Map(); const fields = new Map(); const cache = new Map(); let resThisBeat = new Set();
  const takenFor = (self) => { const s = new Set(); for (const e of ents) { if (e === self) continue; s.add(tid(e.p)); if (e.mv) s.add(tid(e.mv.to)); } return s; };
  const pred = (set) => (p) => set.has(tid(p));
  const staticGoalsKey = (goalsFor) => goalsFor(() => false).map(tid).join(',');
  const plan = (self, from, goalsFor, blockedSet) => {
    const blocked = pred(blockedSet); const goals = goalsFor(blocked); m.searches++;
    const st = {}; let next;
    switch (arm) {
      case 'GI_REAL': next = gi.stepToward(map, from, goals, blocked); break;
      case 'HEAP': next = heapAstar(map, from, goals, blocked, 4096, st); m.expanded += st.expanded; break;
      case 'HEAP_MEMO': next = heapAstar(map, from, goals, blocked, 4096, st); m.expanded += st.expanded; break;
      case 'HEAP_GUARD': case 'GI_OPT': if (!staticallyReachable(map, lab, from, goals)) { m.skippedByGuard++; next = null; } else { next = heapAstar(map, from, goals, blocked, 4096, st); m.expanded += st.expanded; } break;
      case 'W40_PURE': next = heapAstar(map, from, goals, blocked, 4096, st, { weight: 40 }); m.expanded += st.expanded; break;
      case 'W40_HYBRID': next = heapAstar(map, from, goals, blocked, 4096, st, { weight: 40, hybrid: true }); m.expanded += st.expanded; break;
      case 'W10_HYBRID': next = heapAstar(map, from, goals, blocked, 4096, st, { weight: 10, hybrid: true }); m.expanded += st.expanded; break;
      case 'W160_HYBRID': next = heapAstar(map, from, goals, blocked, 4096, st, { weight: 160, hybrid: true }); m.expanded += st.expanded; break;
      case 'CACHE': { // caminho completo guardado; reaproveitado enquanto o alvo (metas estáticas) não muda e o próximo tile está livre
        const key = staticGoalsKey(goalsFor); const c = cache.get(self);
        if (c && c.key === key && c.path.length > 0 && cheb(c.path[0].x, c.path[0].y, from.x, from.y) === 1 && !blocked(c.path[0])) { next = c.path.shift(); m.cacheHits++; m.searches--; }
        else { next = heapAstar(map, from, goals, blocked, 4096, st, { path: true }); m.expanded += st.expanded; if (next && st.path) cache.set(self, { key, path: st.path.slice(1) }); else cache.delete(self); }
        break; }
      case 'FIELD': { // campo de distância ESTÁTICO (ignora ocupação) por conjunto de metas; descida gulosa só por tiles livres
        const sg = goalsFor(() => false); const fkey = sg.map(tid).join(',');
        let f = fields.get(fkey); if (!f) { if (fields.size > 64) fields.clear(); f = buildField(map, sg); fields.set(fkey, f); m.fieldBuilds++; }
        const here = f[tid(from)]; let best = null, bv = Infinity;
        for (const [dx, dy] of STEPS) { const nx = from.x + dx, ny = from.y + dy; if (!standable(map, nx, ny)) continue; const id = ny * W + nx; if (!(f[id] < here)) continue; if (f[id] > 0 && !through(map, nx, ny)) continue; if (blocked(pos(nx, ny))) continue; const v = f[id] + stepCost(dx, dy); if (v < bv) { bv = v; best = pos(nx, ny); } }
        next = best; break; }
      default: throw new Error(arm);
    }
    if (next === null) m.nullSearches++;
    return next;
  };
  let beat = 0;
  const depart = (e, goalsFor) => {
    const set = takenFor(e);
    // memo exato: mesma versão do mundo (nenhuma chegada/partida desde a falha) + mesmo mover + mesmas metas estáticas ⇒ mesmo null
    const mkey = arm === 'GI_OPT' || arm === 'HEAP_MEMO' ? `${ents.indexOf(e)}|${staticGoalsKey(goalsFor)}` : null;
    if (mkey && memo.get(mkey) === version) { m.skippedByMemo++; m.searches++; m.nullSearches++; return false; }
    const next = plan(e, e.p, goalsFor, set);
    if (measureContention) { // o plano seria outro sem as reservas feitas antes, no MESMO beat, por quem decidiu primeiro?
      const pre = new Set(set); for (const t of resThisBeat) pre.delete(t); const bl = pred(pre);
      const alt = gi.stepToward(map, e.p, goalsFor(bl), bl);
      if (alt && resThisBeat.has(tid(alt)) && !(next && next.x === alt.x && next.y === alt.y)) m.contention++;
    }
    if (!next) { if (mkey) memo.set(mkey, version); return false; }
    if (set.has(tid(next))) { m.waitsOnOccupied++; return false; } // planejar através ≠ permissão de mover
    if (!standable(map, next.x, next.y) || cheb(next.x, next.y, e.p.x, e.p.y) !== 1) { m.illegal++; return false; }
    const diag = next.x !== e.p.x && next.y !== e.p.y; e.mv = { from: e.p, to: next, at: beat + e.speed * (diag ? 3 : 1) }; th.update(`${beat}:${ents.indexOf(e)}:${tid(next)};`); version++; resThisBeat.add(tid(next));
    return true;
  };
  let lastMoveBeat = 0; let engagedAllAt = null;
  const reachableCreatures = creatures.filter((c) => !c.unreachable);
  const t0 = hr(); const beatNs = []; let cohSum = 0, cohN = 0, cohMax = 0;
  for (beat = 0; beat < scn.beats; beat++) {
    const tb = hr(); resThisBeat = new Set();
    for (const e of [...actors, ...creatures]) if (e.mv && beat >= e.mv.at) {
      const from = e.p; e.p = e.mv.to; e.mv = null; version++; lastMoveBeat = beat;
      e.last.push(tid(e.p)); if (e.last.length > 3) e.last.shift(); if (e.last.length === 3 && e.last[0] === e.last[2]) m.jitter++;
      if (e.kind === 'A') { if (e.follow && e.follow.x === e.p.x && e.follow.y === e.p.y) e.follow = null; const nxt = actors[e.slot + 1]; if (nxt) nxt.follow = from; }
    }
    for (const a of actors) {
      if (a.mv) continue;
      if (a.slot === 0) {
        if (creatures.some((c) => cheb(c.p.x, c.p.y, a.p.x, a.p.y) === 1)) { if (a.engagedAt === null) a.engagedAt = beat; a.idle = 0; continue; }
        let moved = false; for (const c of creatures) { if (depart(a, (bl) => gi.meleeGoals(map, c.p, bl))) { moved = true; break; } }
        a.idle = moved ? 0 : a.idle + 1;
      } else {
        const p = actors[a.slot - 1]; const set = takenFor(a); let goalsFor;
        if (a.follow && !set.has(tid(a.follow))) { const f = a.follow; goalsFor = () => [f]; } else { a.follow = null; goalsFor = (bl) => gi.meleeGoals(map, p.p, bl); }
        const moved = depart(a, goalsFor); a.idle = moved || cheb(a.p.x, a.p.y, p.p.x, p.p.y) === 1 ? 0 : a.idle + 1;
      }
      a.maxIdle = Math.max(a.maxIdle, a.idle);
    }
    for (const c of creatures) {
      if (c.mv) continue; const t = actors[c.target];
      if (cheb(c.p.x, c.p.y, t.p.x, t.p.y) === 1) { if (c.engagedAt === null) c.engagedAt = beat; c.idle = 0; continue; }
      const moved = depart(c, (bl) => gi.meleeGoals(map, t.p, bl)); c.idle = moved ? 0 : c.idle + 1; if (!c.unreachable) c.maxIdle = Math.max(c.maxIdle, c.idle);
    }
    beatNs.push(Number(hr() - tb));
    for (let k = 1; k < actors.length; k++) { const d = cheb(actors[k].p.x, actors[k].p.y, actors[k - 1].p.x, actors[k - 1].p.y); cohSum += d; cohN++; if (d > cohMax) cohMax = d; }
    if (engagedAllAt === null && reachableCreatures.every((c) => cheb(c.p.x, c.p.y, actors[c.target].p.x, actors[c.target].p.y) === 1)) engagedAllAt = beat;
  }
  m.cpu_ns = Number(hr() - t0);
  // classificação final de cada criatura alcançável não engajada: SATURADA (nenhuma meta livre em volta do alvo)
  // ou CAMINHO_BLOQUEADO (há meta livre, mas a ocupação fecha o caminho). Trava = estado estável com CAMINHO_BLOQUEADO.
  let saturated = 0, pathBlocked = 0;
  for (const c of reachableCreatures) { const t = actors[c.target]; if (cheb(c.p.x, c.p.y, t.p.x, t.p.y) === 1) continue; const set = takenFor(c); const bl = pred(set); const goals = gi.meleeGoals(map, t.p, bl); if (goals.length === 0) saturated++; else if (gi.stepToward(map, c.p, goals, bl) === null && staticallyReachable(map, lab, c.p, gi.meleeGoals(map, t.p, () => false))) pathBlocked++; }
  const stable = !ents.some((e) => e.mv) && scn.beats - 1 - lastMoveBeat >= 40;
  const seen = new Set(); let overlap = 0; for (const e of ents) { const id = tid(e.p); if (seen.has(id)) overlap++; seen.add(id); if (!standable(map, e.p.x, e.p.y)) overlap++; }
  const trace = th.update(JSON.stringify(ents.map((e) => [e.p.x, e.p.y, e.engagedAt]))).digest('hex');
  return { ...m, beatNs, cohesionMean: cohN ? cohSum / cohN : null, cohesionMax: cohMax, overlap, engagedAllAt, stable, deadlocked: stable && pathBlocked > 0, saturated, pathBlocked,
    engagedFrac: reachableCreatures.filter((c) => cheb(c.p.x, c.p.y, actors[c.target].p.x, actors[c.target].p.y) === 1).length / Math.max(1, reachableCreatures.length),
    starvedCreatures: reachableCreatures.filter((c) => c.engagedAt === null).length, maxIdleBeats: Math.max(...ents.filter((e) => !e.unreachable).map((e) => e.maxIdle)), trace };
}
function buildField(map, goals) {
  const W = map.width, N = W * map.height; const f = new Float64Array(N).fill(Infinity); const s = { hf: [], hg: [], hid: [] };
  for (const g of goals) { const id = g.y * W + g.x; f[id] = 0; hpush(s, 0, 0, id); }
  while (s.hf.length) { const [c, , id] = hpop(s); if (c !== f[id]) continue; const x = id % W, y = (id / W) | 0; if (c > 0 && !through(map, x, y)) continue;
    for (const [dx, dy] of STEPS) { const nx = x + dx, ny = y + dy; if (!standable(map, nx, ny)) continue; const n = ny * W + nx; const t = c + stepCost(dx, dy); if (t < f[n]) { f[n] = t; hpush(s, t, 0, n); } } }
  return f;
}

const SEEDS = QUICK ? [1, 2, 3] : Array.from({ length: 20 }, (_, i) => 101 + i);
function openScenario(party, creatures, unreachable = 0) {
  const map = openMap(67, 37, 0.1, 4242); const islands = [];
  for (let i = 0; i < unreachable; i++) islands.push(sealedBox(map, 4 + i * 6, 32));
  return { map, lab: labelThrough(map), party, creatures, unreachable, islands, partyArea: { x0: 2, x1: 14, y0: 2, y1: 26 }, creatureArea: { x0: 40, x1: 64, y0: 2, y1: 26 }, beats: 600 };
}
function sewersScenario(party, creatures) { // único mapa real do GI no snapshot, lido em tempo de execução (não copiado)
  const content = JSON.parse(readFileSync(SEWERS_PATH, 'utf8')); const src = content.definitions.find((d) => d.key === 'map.rookgaard.sewers');
  const map = gi.compileMap(src); const r = (rect) => ({ x0: rect[0], x1: rect[0] + rect[2] - 1, y0: rect[1], y1: rect[1] + rect[3] - 1 });
  const rs = src.regions; return { map, lab: labelThrough(map), party, creatures, unreachable: 0, islands: [], partyArea: r(rs[0].rect), creatureArea: { x0: rs[1].rect[0], x1: rs[3].rect[0] + rs[3].rect[2] - 1, y0: 1, y1: 9 }, beats: 800 };
}
function bigScenario(party, creatures) {
  const map = openMap(128, 128, 0.1, 4343); return { map, lab: labelThrough(map), party, creatures, unreachable: 0, islands: [], partyArea: { x0: 2, x1: 20, y0: 2, y1: 40 }, creatureArea: { x0: 60, x1: 120, y0: 2, y1: 120 }, beats: 800 };
}
function corrScenario(party, creatures, L) {
  const c = corridorMap(L); return { map: c.map, lab: labelThrough(c.map), party, creatures, unreachable: 0, islands: [], partyArea: c.roomA, creatureArea: c.roomB, beats: 800 };
}
const SCN = {
  SOLO_D4: openScenario(1, 4), SOLO_D16: openScenario(1, 16),
  PARTY4_D4: openScenario(4, 4), PARTY4_D8: openScenario(4, 8), PARTY4_D16: openScenario(4, 16), PARTY4_D32: openScenario(4, 32),
  CORRIDOR_P4_C4: corrScenario(4, 4, 12), CORRIDOR_P4_C8: corrScenario(4, 8, 12), CORRIDOR_P4_C16: corrScenario(4, 16, 12),
  UNREACH_P4_U2: openScenario(4, 4, 2), UNREACH_P4_U8: openScenario(4, 4, 8),
  SEWERS_P4_C8: sewersScenario(4, 8), SEWERS_P4_C16: sewersScenario(4, 16), OPEN128_P4_D16: bigScenario(4, 16),
};
if (QUICK) for (const k of ['SOLO_D16', 'PARTY4_D8', 'PARTY4_D32', 'CORRIDOR_P4_C8', 'UNREACH_P4_U2', 'SEWERS_P4_C16', 'OPEN128_P4_D16']) delete SCN[k];
const partB = {};
if (!PARTS.includes('B')) for (const k of Object.keys(SCN)) delete SCN[k];
if (process.env.SCN) for (const k of Object.keys(SCN)) if (!process.env.SCN.split(',').includes(k)) delete SCN[k];
for (const [name, scn] of Object.entries(SCN)) {
  partB[name] = {};
  for (const arm of ARMS_B) {
    console.error(`B ${name} ${arm} ${new Date().toISOString().slice(11, 19)}`);
    simulate(scn, arm, 999); // aquecimento (JIT), descartado
    const runs = SEEDS.map((s) => simulate(scn, arm, s));
    const allBeats = runs.flatMap((x) => x.beatNs);
    const again = simulate(scn, arm, SEEDS[0]); // reprodutibilidade
    const col = (k) => runs.map((x) => x[k]);
    const eng = runs.filter((x) => x.engagedAllAt !== null).map((x) => x.engagedAllAt);
    partB[name][arm] = {
      seeds: SEEDS.length, reproducible: again.trace === runs[0].trace,
      traces: sha(col('trace')),
      engagedAll_runs: eng.length, engagedAll_beat_mean: r3(mean(eng)), engagedAll_beat_p90: pct(eng, 0.9),
      engagedFrac_mean: r3(mean(col('engagedFrac'))), engagedFrac_sd: r3(sd(col('engagedFrac'))), cohesion_mean: r3(mean(col('cohesionMean').filter((x) => x !== null))), cohesion_max: Math.max(...col('cohesionMax')), starved_mean: r3(mean(col('starvedCreatures'))), deadlocked_runs: runs.filter((x) => x.deadlocked).length, stable_runs: runs.filter((x) => x.stable).length,
      saturated_mean: r3(mean(col('saturated'))), pathBlocked_mean: r3(mean(col('pathBlocked'))),
      contention_mean: arm === 'GI_REAL' ? r3(mean(SEEDS.map((s) => simulate(scn, arm, s, true).contention))) : undefined,
      maxIdleBeats_p90: pct(col('maxIdleBeats'), 0.9), jitter_mean: r3(mean(col('jitter'))),
      searches_mean: r3(mean(col('searches'))), expanded_mean: r3(mean(col('expanded'))), nullSearches_mean: r3(mean(col('nullSearches'))),
      skippedByGuard_mean: r3(mean(col('skippedByGuard'))), skippedByMemo_mean: r3(mean(col('skippedByMemo'))), cacheHits_mean: r3(mean(col('cacheHits'))), fieldBuilds_mean: r3(mean(col('fieldBuilds'))),
      waitsOnOccupied_mean: r3(mean(col('waitsOnOccupied'))), illegal_total: col('illegal').reduce((a, b) => a + b, 0), overlap_total: col('overlap').reduce((a, b) => a + b, 0),
      beat_latency: dist(allBeats), cpu_ms_per_run: { mean: r3(mean(col('cpu_ns')) / 1e6), sd: r3(sd(col('cpu_ns')) / 1e6), p90: r3(pct(col('cpu_ns'), 0.9) / 1e6) },
    };
  }
  const base = partB[name].GI_REAL.traces; for (const arm of ARMS_B) partB[name][arm].same_trace_as_GI_REAL = partB[name][arm].traces === base;
}

// ───────────────────────── C: linha de visão ─────────────────────────
const partC = {};
if (PARTS.includes('C')) {
  const map = openMap(67, 37, 0.2, 9090, 0); const r = rng32(5150); const N = QUICK ? 2000 : 20000;
  const pairs = []; while (pairs.length < N) { const a = randomFree(map, r, new Set()), b = randomFree(map, r, new Set()); const d = cheb(a.x, a.y, b.x, b.y); if (d >= 2 && d <= 7) pairs.push([a, b, d]); }
  for (const [nm, f] of Object.entries(LOS)) {
    let clear = 0, asym = 0; const byD = {}; const t = []; for (const [a, b, d] of pairs) { const t0 = hr(); const v = f(map, a, b); t.push(Number(hr() - t0)); if (v) clear++; if (v !== f(map, b, a)) asym++; byD[d] = byD[d] ?? [0, 0]; byD[d][0]++; if (!v) byD[d][1]++; }
    partC[nm] = { pairs: pairs.length, clear_frac: r3(clear / pairs.length), asymmetric_pairs: asym, blocked_frac_by_range: Object.fromEntries(Object.entries(byD).map(([d, [n, b]]) => [d, r3(b / n)])), latency: dist(t) };
  }
  const agree = {}; for (const nm of Object.keys(LOS)) { if (nm === 'CANONICAL') continue; let dis = 0, permissive = 0; for (const [a, b] of pairs) { const c = losCanonical(map, a, b), o = LOS[nm](map, a, b); if (c !== o) { dis++; if (o && !c) permissive++; } } agree[nm] = { disagree_with_canonical: dis, of_which_more_permissive: permissive }; }
  partC.agreement = agree;
  // alcance de ataque: fração de pares dentro do alcance (Chebyshev ≤ r) sem linha de visão (impacto de R-01-5)
  const elig = {}; for (const rr of [2, 3, 4, 5, 7]) { const inR = pairs.filter(([, , d]) => d <= rr); elig[rr] = { in_range: inR.length, no_los_canonical: r3(inR.filter(([a, b]) => !losCanonical(map, a, b)).length / inR.length), no_los_supercover: r3(inR.filter(([a, b]) => !losSupercover(map, a, b)).length / inR.length) }; }
  partC.attack_range_eligibility = elig;
  // simetria isolada do modelo canônico em casos de borda: varredura exaustiva numa grade pequena com 1 bloqueio
  let asymSmall = 0, total = 0; const sm = makeMap(9, 9, new Uint8Array(81)); for (let bi = 0; bi < 81; bi++) { sm.flags.fill(0); sm.flags[bi] = PROJ; for (let a = 0; a < 81; a++) for (let b = 0; b < 81; b++) { if (a === b || a === bi || b === bi) continue; total++; const A = pos(a % 9, (a / 9) | 0), B = pos(b % 9, (b / 9) | 0); if (losCanonical(sm, A, B) !== losCanonical(sm, B, A)) asymSmall++; } }
  partC.canonical_exhaustive_9x9_one_blocker = { pairs: total, asymmetric: asymSmall };
}

// ───────────────────────── D: custo do predicado de ocupação (lista × conjunto) ─────────────────────────
const partD = {};
if (PARTS.includes('D')) {
  const r = rng32(31337); for (const k of [5, 20, 40, 80]) { const tiles = Array.from({ length: k }, () => pos(1 + Math.floor(r() * 60), 1 + Math.floor(r() * 30))); const list = (p) => tiles.some((t) => t.x === p.x && t.y === p.y); const set = new Set(tiles.map((t) => t.y * 67 + t.x)); const sp = (p) => set.has(p.y * 67 + p.x);
    const probes = Array.from({ length: 20000 }, () => pos(1 + Math.floor(r() * 60), 1 + Math.floor(r() * 30)));
    const time = (f) => { for (let i = 0; i < 2000; i++) f(probes[i]); const t0 = hr(); let c = 0; for (const p of probes) if (f(p)) c++; return { ns_per_probe: r3(Number(hr() - t0) / probes.length), hits: c }; };
    const perSearch = (build) => { const t0 = hr(); let c = 0; for (let rep = 0; rep < 2000; rep++) { const f = build(); for (let i = 0; i < 400; i++) if (f(probes[(rep * 400 + i) % probes.length])) c++; } return r3(Number(hr() - t0) / 2000 / 1000); };
    const buildList = () => { const l = tiles.map((t) => t); return (p) => l.some((t) => t.x === p.x && t.y === p.y); };
    const buildSet = () => { const st = new Set(tiles.map((t) => t.y * 67 + t.x)); return (p) => st.has(p.y * 67 + p.x); };
    perSearch(buildList); perSearch(buildSet);
    partD[`k${k}`] = { list_some: time(list), set_has: time(sp), per_search_400_probes_us: { list: perSearch(buildList), set: perSearch(buildSet) } }; }
}

const env = { node: process.version, v8: process.versions.v8, cpu: os.cpus()[0]?.model, cores: os.cpus().length, mem_gb: Math.round(os.totalmem() / 2 ** 30), platform: `${os.platform()} ${os.release()}`, quick: QUICK, gc_exposed: !!globalThis.gc };
const det = { partA_correctness: Object.fromEntries(Object.entries(partA.maps).map(([k, v]) => [k, { queries: v.queries, mism_replica: v.mism_replica, mism_heap: v.mism_heap, mism_heap_pure: v.mism_heap_pure, mism_expanded_per_query: v.mism_expanded_per_query, mism_guard: v.mism_guard, gi_null: v.gi_null, gi_null_but_reachable: v.gi_null_but_reachable, gi_suboptimal: v.gi_suboptimal, canary_model: v.canary_model, expanded: v.expanded, scanned: v.scanned, hEvals: v.hEvals, peakOpen: v.peakOpen, entries: v.entries, heap_expanded: v.heap_expanded }])),
  partB: Object.fromEntries(Object.entries(partB).map(([s, arms]) => [s, Object.fromEntries(Object.entries(arms).map(([a, v]) => { const { cpu_ms_per_run, beat_latency, ...rest } = v; return [a, rest]; }))])),
  partC: Object.fromEntries(Object.entries(partC).map(([k, v]) => { if (v && v.latency) { const { latency, ...rest } = v; return [k, rest]; } return [k, v]; })) };
writeFileSync(`${outDir}/EXP-02-1_results.json`, JSON.stringify({ env, partA, partB, partC, partD }, null, 1));
writeFileSync(`${outDir}/EXP-02-1_results_deterministic.json`, JSON.stringify(det, null, 1));
console.log('ok', sha(JSON.stringify(det)));
