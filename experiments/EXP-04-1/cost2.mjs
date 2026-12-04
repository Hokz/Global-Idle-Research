// EXP-04-1 custo agregado: o custo de UMA janela depende muito da trajetória (a política muda o estado), então
// mede-se também a corrida inteira: 5 janelas consecutivas de 90 ticks (0..450), 3 sementes, mediana de 5 repetições
// por janela. Uso: POL='<json>' node cost2.mjs <bundle d13> <perfil> <sementes csv>
globalThis.__exp031 = process.env.POL ? JSON.parse(process.env.POL) : undefined;
const [, , bundle, prof, seedsArg] = process.argv;
const h = await import(bundle);
const out = [];
for (const seed of seedsArg.split(',')) {
  const sc = h.scenario(prof, 4, 20, true, seed);
  let res = { state: sc.state, rng: null, loot: null, actors: sc.actors }; const win = [];
  for (let w = 0; w < 5; w++) {
    const times = []; let next = null;
    for (let i = 0; i < 6; i++) {
      const t0 = process.hrtime.bigint(); const r = h.advance(sc, res.state, res.rng, res.loot, 90, res.actors);
      const dt = Number(process.hrtime.bigint() - t0) / 1e6; if (i > 0) times.push(dt); next = r;
    }
    times.sort((a, b) => a - b); win.push(+times[2].toFixed(1)); res = next;
  }
  out.push({ seed, windows: win, total: +win.reduce((a, b) => a + b, 0).toFixed(1), max: Math.max(...win) });
}
console.log(JSON.stringify({ profile: prof, runs: out }));
