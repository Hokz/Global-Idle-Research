// EXP-02-2: mede a janela de 90 ticks em cada offset e (opcional) roda só a janela medida sob --cpu-prof.
// Uso: node run.mjs <bundle.mjs> <profile> <offsets csv> <warmups> <reps> [kit=1] [seed]
const [, , bundle, prof, offs, w, r, kitArg = '1', seed = 'exp-02-2', spanArg = '90'] = process.argv;
const SPAN = +spanArg; // ticks por chamada dentro da janela de 90 (90 = uma chamada; 1 = 90 chamadas)
const h = await import(bundle);
const offsets = offs.split(',').map(Number);
const out = { profile: prof, kit: kitArg === '1', seed, node: process.version, results: [] };
for (const off of offsets) {
  const sc = h.scenario(prof, 4, 20, kitArg === '1', seed);
  let st = sc.state, rng = null, loot = null, acts = sc.actors;
  if (off > 0) ({ state: st, rng, loot, actors: acts } = h.advance(sc, st, rng, loot, off));
  const times = []; let sig = null;
  for (let i = 0; i < +w + +r; i++) {
    const t0 = process.hrtime.bigint();
    let res = { state: st, rng, loot, actors: acts };
    for (let k = 0; k < 90 / SPAN; k++) res = h.advance(sc, res.state, res.rng, res.loot, SPAN, res.actors);
    const dt = Number(process.hrtime.bigint() - t0) / 1e6;
    const s = JSON.stringify(res.state);
    if (sig === null) sig = s; else if (sig !== s) throw new Error('não determinístico');
    if (i >= +w) times.push(dt);
  }
  times.sort((a, b) => a - b);
  const q = (p) => times[Math.min(times.length - 1, Math.ceil(p * times.length) - 1)];
  const fin = JSON.parse(sig); out.results.push({ offset: off, room: fin.room, alive: fin.creatures.filter((c) => c.health > 0).length, ended: fin.ended, p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +times.at(-1).toFixed(1), sigLen: sig.length });
  console.error(`${prof} span=${SPAN} off=${off} room=${fin.room} p50=${q(0.5).toFixed(1)} p95=${q(0.95).toFixed(1)} max=${times.at(-1).toFixed(1)}`);
}
console.log(JSON.stringify(out));
