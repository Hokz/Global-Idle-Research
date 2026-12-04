// EXP-10-1: prova de equivalência entre engine10.ts (lab10.bundle) e o harness original do EXP-08-1 (bundle do EXP-09-1).
// sha256 (16 hex) do resultado INTEIRO de solo()/party() (JSON completo, com spans), synA ×4, 600 ticks, semente 'x', k ∈ {1, 30}, n1 e n2.
// Uso: node equiv.mjs <lab10.bundle.mjs> <EXP-09-1/lab.bundle.mjs> > harness-equivalence.txt
import { createHash } from 'node:crypto';
const [, , a, b] = process.argv;
const imp = (p) => import(new URL(p, `file://${process.cwd()}/`).href);
const [N, O] = [await imp(a), await imp(b)];
const rep = (_k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const K = { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const S = { voc: 'SORCERER', heal: 'light-healing', attack: 'energy-strike' };
const go = (L, comp, k) => (comp === 'n1' ? L.solo(K, 20, L.planOf('synA', 4), 'x', 600, k) : L.party([K, S], 20, L.planOf('synA', 4), 'x', 600, k));
console.log('# EXP-10-1: engine10.ts (lab10.bundle) x harness original do EXP-08-1 (bundle do EXP-09-1). sha256 (16 hex) do resultado inteiro de solo()/party(), synA x4, 600 ticks, semente x. Gerado por equiv.mjs.');
console.log(['caso', 'k', 'engine10', 'original', 'igual'].join('\t'));
for (const comp of ['n1', 'n2']) for (const k of [1, 30]) { const x = sha(go(N, comp, k)), y = sha(go(O, comp, k)); console.log([comp, k, x, y, x === y ? 'SIM' : 'NAO'].join('\t')); }
