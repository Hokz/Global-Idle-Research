// EXP-02-2: repete a janela medida N vezes para o --cpu-prof (a preparação até o offset fica fora do laço medido,
// mas dentro do perfil; analyze.mjs separa pelo nó raiz `window`).
const [, , bundle, prof, off, n, seed = 'exp-02-2'] = process.argv;
const h = await import(bundle);
const sc = h.scenario(prof, 4, 20, true, seed);
let st = sc.state, rng = null, loot = null, acts = sc.actors;
if (+off > 0) ({ state: st, rng, loot, actors: acts } = h.advance(sc, st, rng, loot, +off));
function window() { return h.advance(sc, st, rng, loot, 90, acts); }
let last = null;
for (let i = 0; i < +n; i++) { const r = window(); const s = JSON.stringify(r.state); if (last && last !== s) throw new Error('nd'); last = s; }
console.error('ok', prof, off, n);
