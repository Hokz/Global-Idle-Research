// EXP-02-2: (1) equivalência byte a byte de cada variante contra o motor do snapshot (estado, eventos,
// recompensas, draws, snapshots de RNG), em perfis × sementes × offsets; (2) tempo da janela de 90 ticks,
// intercalando os braços para dividir o ruído da máquina.
// Uso: node compare.mjs <dir dos bundles> <seeds> <warmups> <reps> <out.json>
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const [, , dir, nSeeds, w, r, outPath] = process.argv;
const ARMS = (process.env.ARMS ?? 'base,heap-pure,heap-module,hcache,occset,heap-module+occset').split(',');
const mods = Object.fromEntries(await Promise.all(ARMS.map(async (a) => [a, await import(`${dir}/${a}.bundle.mjs`)])));
const PROFS = ['authored', 'worst', 'ct1000', 'ct1000c100'];
const OFFS = [0, 90, 180, 270, 360];
const sha = (s) => createHash('sha256').update(s).digest('hex');
function full(h, prof, seed, total, k) {
  const sc = h.scenario(prof, 4, 20, true, seed);
  let x = { state: sc.state, rng: null, loot: null, actors: sc.actors }; const ev = [], rw = []; let d = 0;
  for (let i = 0; i < total / k; i++) { x = h.advance(sc, x.state, x.rng, x.loot, k, x.actors);
    ev.push(...x.step.events); rw.push(...x.step.rewards); d += x.step.drawsConsumed; }
  return sha(JSON.stringify({ ev, rw, d, state: x.state, rng: x.rng, loot: x.loot, actors: x.actors.map((a) => a.progression) }, (_k, v) => (typeof v === "bigint" ? `${v}n` : v)));
}
const eq = { cases: 0, mismatches: [] };
for (const prof of PROFS) for (let si = 0; si < +nSeeds; si++) {
  const seed = `exp-02-2:${si}`;
  const ref = full(mods.base, prof, seed, 450, 90);
  for (const a of ARMS) { for (const k of [90, 1]) { if (a === 'base' && k === 90) continue;
    const got = full(mods[a], prof, seed, 450, k); eq.cases++;
    if (got !== ref) eq.mismatches.push({ arm: a, prof, seed, k }); } }
}
console.error('equivalência', eq.cases, 'casos,', eq.mismatches.length, 'divergências');
const timing = {};
for (const prof of PROFS) for (const off of OFFS) {
  const prep = {}; for (const a of ARMS) { const h = mods[a]; const sc = h.scenario(prof, 4, 20, true, 'exp-02-2');
    let x = { state: sc.state, rng: null, loot: null, actors: sc.actors }; if (off > 0) x = h.advance(sc, x.state, null, null, off); prep[a] = { h, sc, x }; }
  const t = Object.fromEntries(ARMS.map((a) => [a, []]));
  for (let i = 0; i < +w + +r; i++) for (const a of (i % 2 ? [...ARMS].reverse() : ARMS)) {
    const { h, sc, x } = prep[a]; const t0 = process.hrtime.bigint(); h.advance(sc, x.state, x.rng, x.loot, 90, x.actors);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6; if (i >= +w) t[a].push(ms); }
  const q = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)].toFixed(2); };
  timing[`${prof}@${off}`] = Object.fromEntries(ARMS.map((a) => [a, { p50: q(t[a], 0.5), p95: q(t[a], 0.95) }]));
  console.error(prof, off, ARMS.map((a) => `${a}=${q(t[a], 0.5)}/${q(t[a], 0.95)}`).join(' '));
}
writeFileSync(outPath, JSON.stringify({ node: process.version, seeds: +nSeeds, warmups: +w, reps: +r, equivalence: eq, timing }, null, 1));
