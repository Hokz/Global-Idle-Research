// EXP-03-1: métricas de posicionamento por política. Uso: node metrics.mjs <lab.bundle.mjs> <saida.jsonl> [seeds] [ticks]
import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out, nSeeds = '10', T = '300'] = process.argv;
const L = await import(bundle);
const POLICIES = {
  P0: null,
  P1: { p1: true, p2: false, p3: false, ranged: [], range: 1 },
  P2: { p1: false, p2: true, p3: false, ranged: [], range: 1 },
  'P1+P2': { p1: true, p2: true, p3: false, ranged: [], range: 1 },
  P3: { p1: false, p2: false, p3: true, ranged: 'back', range: 4 },
  'P2+P3': { p1: false, p2: true, p3: true, ranged: 'back', range: 4 },
  'P1+P2+P3': { p1: true, p2: true, p3: true, ranged: 'back', range: 4 },
  // revisão 2: variantes de custo limitado da opção B/C (perseguem só criatura a Chebyshev ≤ 4, numa busca)
  P1d4: { p1: true, p1d: 4, p2: false, p3: false, ranged: [], range: 1 },
  'P1d4+P2': { p1: true, p1d: 4, p2: true, p3: false, ranged: [], range: 1 },
};
const ONLY = process.env.POLS ? process.env.POLS.split(',') : null;
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const tileOf = (a) => a.position?.tile ?? a.position?.movement?.from ?? null;
function los(map, a, b) {
  const line = (x0, y0, x1, y1) => {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) {
      if (x === x1 && y === y1) return true;
      if (!(x === x0 && y === y0) && L.blocksProjectile(map, { x, y, z: a.z })) return false;
      const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; }
    }
  };
  return line(a.x, a.y, b.x, b.y) && line(b.x, b.y, a.x, a.y);
}
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
writeFileSync(out, '');
const maps = (process.env.MAPS ?? L.MAP_NAMES.join(',')).split(',');
for (const map of maps) for (const n of [2, 4]) for (const level of [8, 20]) for (const [pname, pol0] of Object.entries(POLICIES).filter(([k]) => !ONLY || ONLY.includes(k))) {
  const pol = pol0 && { ...pol0, ranged: pol0.ranged === 'back' ? Array.from({ length: n }, (_, s) => s).filter((s) => s >= Math.ceil(n / 2)) : pol0.ranged };
  for (let si = 0; si < Number(nSeeds); si++) {
    globalThis.__exp031 = pol ?? undefined;
    const m = L.mapOf(map); const reach = Array(n).fill(0), idle = Array(n).fill(0), moving = Array(n).fill(0), alive = Array(n).fill(0);
    let stall = 0, maxStall = 0, spreadSum = 0, spreadN = 0, ticks = 0, firstHit = null;
    const r = L.run(map, n, level, `exp031-${si}`, Number(T), 1, (st, ev) => {
      ticks++;
      const live = st.creatures.filter((c) => c.health > 0 && c.position);
      const hit = ev.some((e) => e.kind === 'hit');
      if (hit && firstHit === null) firstHit = ticks;
      if (live.length && !hit) { stall++; maxStall = Math.max(maxStall, stall); } else stall = 0;
      const lead = tileOf(st.actors[0]);
      st.actors.forEach((a, s) => {
        const t = tileOf(a); if (!t || a.health <= 0 || a.downed) return; alive[s]++;
        if (a.position.movement) moving[s]++;
        const ranged = pol?.p3 && pol.ranged.includes(s);
        const inR = live.some((c) => c.position.z === t.z && (cheb(c.position, t) <= 1 || (ranged && cheb(c.position, t) <= pol.range && los(m, t, c.position))));
        if (inR) reach[s]++; else if (live.length) idle[s]++;
        if (lead && s > 0) { spreadSum += cheb(lead, t); spreadN++; }
      });
    });
    const dmg = Array(n).fill(0), taken = Array(n).fill(0);
    let kills = 0, rooms = 0;
    for (const e of r.events) {
      if (e.kind === 'hit' && e.actorSlot !== undefined) dmg[e.actorSlot] += e.damage;
      if (e.kind === 'taken' && e.targetSlot !== undefined) taken[e.targetSlot] += e.damage;
      if (e.kind === 'kill') kills++;
      if (e.kind === 'room-cleared') rooms++;
    }
    const downed = r.state.actors.filter((a) => a.health <= 0 || a.downed).length;
    appendFileSync(out, JSON.stringify({ map, n, level, policy: pname, seed: si, ticks, dmg, taken, kills, rooms, room: r.state.room, downed,
      reach, idle, moving, alive, maxStall, firstHit, spread: spreadN ? +(spreadSum / spreadN).toFixed(2) : null,
      sha: sha({ e: r.events, s: r.state, rng: r.rng, loot: r.loot, d: r.draws }) }) + '\n');
  }
}
console.log('ok');
