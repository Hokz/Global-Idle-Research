// EXP-07-1: controle POSITIVO da prioridade de cura (Review HIGH, MINOR-3). O remendo `heal` só reordena a lista que `alliesOf` entrega a
// `lowestHealthAlly` (kit.ts:449-466, sem remendo). Aqui: com percentuais exatamente iguais, a ordem decide; com percentuais diferentes, não.
import { lowestHealthAlly } from '@global-idle/game-engine/kit.ts';
const K = { id: 'K', health: 50, maxHealth: 100 }, S = { id: 'S', health: 25, maxHealth: 50 }, S2 = { id: 'S', health: 24, maxHealth: 50 };
const out = {
  empateKantesS: lowestHealthAlly([K, S], 'D', 60, false), empateSantesK: lowestHealthAlly([S, K], 'D', 60, false),
  semEmpateKantesS: lowestHealthAlly([K, S2], 'D', 60, false), semEmpateSantesK: lowestHealthAlly([S2, K], 'D', 60, false),
};
const ok = out.empateKantesS === 'K' && out.empateSantesK === 'S' && out.semEmpateKantesS === 'S' && out.semEmpateSantesK === 'S';
console.log(JSON.stringify({ ...out, ok }));
