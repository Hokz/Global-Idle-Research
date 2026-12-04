// EXP-04-1: reagrupar e corredor da forma decidida pelo PO para a RIP-0012 (C = P1d4+P2) contra o P0 e os limites de busca.
// Uso: node metrics.mjs <lab.bundle.mjs> <saida.jsonl> [seeds=10] [ticks=300]   (MAPS, POLS, NS filtram)
import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out, nSeeds = '10', T = '300'] = process.argv;
const L = await import(bundle);
const C = { p1: true, p1d: 4, p2: true, p3: false, ranged: [], range: 1 };
const POLICIES = { P0: null, C, 'C-lim32': { ...C, p1lim: 32 }, 'C-lim64': { ...C, p1lim: 64 }, 'C-lim128': { ...C, p1lim: 128 } };
const R = 4; // raio decidido pelo PO
const ONLY = process.env.POLS ? process.env.POLS.split(',') : null;
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const tileOf = (a) => a.position?.tile ?? a.position?.movement?.from ?? null;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
writeFileSync(out, '');
const maps = (process.env.MAPS ?? 'hall1,hall2,bend1,sewers,open,corridor1,corridor2').split(',');
const ns = (process.env.NS ?? '2,3,4').split(',').map(Number);
for (const map of maps) for (const n of ns) for (const level of [8, 20]) for (const [pname, pol] of Object.entries(POLICIES).filter(([k]) => !ONLY || ONLY.includes(k))) {
  for (let si = 0; si < Number(nSeeds); si++) {
    globalThis.__exp031 = pol ?? undefined;
    const idle = Array(n).fill(0), blockedIdle = Array(n).fill(0), alive = Array(n).fill(0);
    let stall = 0, maxStall = 0, ticks = 0, roomsAt = [], ooc = 0, oocFormed = 0, maxGapOoc = 0;
    let inCombatPrev = false, regroupStart = null; const latencies = []; let censored = 0;
    const r = L.run(map, n, level, `exp041-${si}`, Number(T), 1, (st, ev) => {
      ticks++;
      if (ev.some((e) => e.kind === 'room-cleared')) roomsAt.push(ticks);
      const live = st.creatures.filter((c) => c.health > 0 && c.position);
      const hit = ev.some((e) => e.kind === 'hit');
      if (live.length && !hit) { stall++; maxStall = Math.max(maxStall, stall); } else stall = 0;
      const tiles = st.actors.map((a) => (a.health > 0 && !a.downed ? tileOf(a) : null));
      let followerInCombat = false;
      tiles.forEach((t, s) => {
        if (!t) return; alive[s]++;
        const adj = live.some((c) => c.position.z === t.z && cheb(c.position, t) <= 1);
        const near = live.some((c) => c.position.z === t.z && cheb(c.position, t) <= R);
        if (s > 0 && near) followerInCombat = true;
        if (!adj && live.length) {
          idle[s]++;
          if (near && !st.actors[s].position.movement) blockedIdle[s]++;
        }
      });
      // formação de trilha: cada seguidor vivo a Chebyshev ≤ 1 do predecessor vivo
      let formed = true, gap = 0; let prev = tiles[0];
      for (let s = 1; s < n; s++) { if (!tiles[s]) continue; if (prev) { const d = cheb(prev, tiles[s]); gap = Math.max(gap, d); if (d > 1) formed = false; } prev = tiles[s]; }
      if (!followerInCombat) {
        ooc++; if (formed) oocFormed++; maxGapOoc = Math.max(maxGapOoc, gap);
        if (inCombatPrev) regroupStart = ticks;
        if (regroupStart !== null && formed) { latencies.push(ticks - regroupStart); regroupStart = null; }
      } else if (regroupStart !== null) { censored++; regroupStart = null; }
      inCombatPrev = followerInCombat;
    });
    if (regroupStart !== null) censored++;
    let kills = 0; const dmg = Array(n).fill(0);
    for (const e of r.events) { if (e.kind === 'kill') kills++; if (e.kind === 'hit' && e.actorSlot !== undefined) dmg[e.actorSlot] += e.damage; }
    const downed = r.state.actors.filter((a) => a.health <= 0 || a.downed).length;
    appendFileSync(out, JSON.stringify({ map, n, level, policy: pname, seed: si, ticks, kills, dmg, roomsAt: roomsAt.slice(0, 3), downed,
      idle, blockedIdle, alive, maxStall, ooc, oocFormed, maxGapOoc, latencies, censored,
      sha: sha({ e: r.events, s: r.state, rng: r.rng, loot: r.loot, d: r.draws }) }) + '\n');
  }
}
console.log('ok');
