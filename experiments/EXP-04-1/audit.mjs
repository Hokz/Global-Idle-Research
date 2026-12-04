// EXP-04-1: com que frequência um limite de nós muda a decisão da busca do ocioso (p1audit; a busca de 4096 é pura e só
// conta). Uso: node audit.mjs <lab.bundle.mjs> <d13-lab.bundle.mjs> <saida.json>
import { writeFileSync } from 'node:fs';
const [, , lab, d13, out] = process.argv;
const L = await import(lab); const D = await import(d13);
const C = { p1: true, p1d: 4, p2: true, p3: false, ranged: [], range: 1, p1audit: true };
const res = [];
for (const lim of [32, 64, 128, 256]) {
  // mapas do laboratório: n=4, nível 8 e 20, 10 sementes, 300 ticks
  for (const map of ['hall1', 'hall2', 'bend1', 'sewers', 'open', 'corridor1', 'corridor2']) {
    globalThis.__exp041audit = undefined; globalThis.__exp031 = { ...C, p1lim: lim };
    for (const level of [8, 20]) for (let si = 0; si < 10; si++) L.run(map, 4, level, `exp041-${si}`, 300, 1);
    res.push({ lim, scenario: map, ...globalThis.__exp041audit });
  }
  // cenário do D-4 (EXP-02-2): 4 perfis, 450 ticks
  for (const prof of ['authored', 'worst', 'ct1000', 'ct1000c100']) {
    globalThis.__exp041audit = undefined; globalThis.__exp031 = { ...C, p1lim: lim };
    const sc = D.scenario(prof, 4, 20, true, 'exp-02-2'); D.advance(sc, sc.state, null, null, 450);
    res.push({ lim, scenario: `d13-${prof}`, ...globalThis.__exp041audit });
  }
}
writeFileSync(out, JSON.stringify(res, null, 1)); console.log('ok');
