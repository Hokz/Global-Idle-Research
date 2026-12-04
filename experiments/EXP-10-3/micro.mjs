// EXP-10-3, caso construído (sintético): mostra QUANDO a leitura 'checkpoint' depende da partição. Solo, nível 1, pool cheio no limite
// (100 abates com 1 queijo cada, XP 0), abate no tick 101 com XP 100 (sobe ao nível 2: +10 oz) e sem loot, abate no tick 102 com 1 queijo.
// Caso A. Os mesmos abates são cortados em spans de k ticks; o motor não roda (testemunha montada à mão). Uso: node micro.mjs <lab103.bundle.mjs> <saída>
import { writeFileSync, mkdirSync } from 'node:fs';
const [, , bundle, outDir] = process.argv;
const L = await import(new URL(bundle, `file://${process.cwd()}/`).href); mkdirSync(outDir, { recursive: true });
const kill = (tick, experience, loot) => ({ tick, creatureKey: 'creature.rat', experience, gold: 0, loot, recipients: [0] });
const rewards = [...Array.from({ length: 100 }, (_, i) => kill(i + 1, 0, [{ itemKey: 'item.cheese', quantity: 1 }])), kill(101, 100, []), kill(102, 0, [{ itemKey: 'item.cheese', quantity: 1 }])];
// Caso B: o próprio abate que sobe de nível traz o queijo (XP 100 e 1 queijo no tick 101): separa 'kill-xp' de 'kill-loot'.
const rewardsB = [...rewards.slice(0, 100), kill(101, 100, [{ itemKey: 'item.cheese', quantity: 1 }])];
const T = 180; const rows = [['case', 'k', 'mode', 'placed', 'rejected', 'load', 'final_level']];
for (const [cname, rw] of [['A', rewards], ['B', rewardsB]]) for (const k of [1, 5, 30, 90]) {
  const spans = []; for (let t = 0; t < T; t += k) spans.push({ fromTick: t, toTick: t + k, rewards: rw.filter((r) => r.tick > t && r.tick <= t + k), downedAt: [undefined] });
  for (const mode of ['static', 'checkpoint', 'kill-xp', 'kill-loot']) { const r = await L.settleDyn(spans, 1, 1, mode, 'micro'); rows.push([cname, k, mode, r.placed, r.rejected, r.load, r.finalLevels[0]]); }
}
writeFileSync(`${outDir}/dyncap-micro.tsv`, rows.map((r) => r.join('\t')).join('\n') + '\n'); console.log(rows.map((r) => r.join('\t')).join('\n'));
