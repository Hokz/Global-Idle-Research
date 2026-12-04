// EXP-04-2: (1) motor do laboratório com as flags desligadas = motor base (solo e party, sha completo);
// (2) controle negativo: a reserva ligada diverge; (3) partição: com a reserva ligada, k=1 = k=n (solo e party).
// Uso: node equiv.mjs <base.bundle.mjs> <lab.bundle.mjs> <saida.json>
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , baseB, labB, out] = process.argv;
const B = await import(baseB); const L = await import(labB);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (r) => createHash('sha256').update(JSON.stringify({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }, rep)).digest('hex').slice(0, 16);
const res = { offEqualsBase: [0, 0], negative: [0, 0], ksplit: [0, 0] };
for (let si = 0; si < 6; si++) for (const v of ['SORCERER', 'MONK']) for (const cr of ['rat', 'x3']) {
  globalThis.__exp042 = undefined;
  const b = sha(B.solo(v, 20, cr, `eq-${si}`, 300, 1)), l = sha(L.solo(v, 20, cr, `eq-${si}`, 300, 1));
  res.offEqualsBase[1]++; if (b === l) res.offEqualsBase[0]++;
  globalThis.__exp042 = { reserve: 50 };
  const n1 = sha(L.solo(v, 20, cr, `eq-${si}`, 300, 1)); const n2 = sha(L.solo(v, 20, cr, `eq-${si}`, 300, 50));
  res.negative[1]++; if (n1 !== b) res.negative[0]++;
  res.ksplit[1]++; if (n1 === n2) res.ksplit[0]++;
  const comp = ['SORCERER', 'DRUID', 'MONK'];
  globalThis.__exp042 = undefined;
  const pb = sha(B.party(comp, 20, cr, `eq-${si}`, 150, 1)), pl = sha(L.party(comp, 20, cr, `eq-${si}`, 150, 1));
  res.offEqualsBase[1]++; if (pb === pl) res.offEqualsBase[0]++;
  globalThis.__exp042 = { reserve: 50 };
  const p1 = sha(L.party(comp, 20, cr, `eq-${si}`, 150, 1)), p2 = sha(L.party(comp, 20, cr, `eq-${si}`, 150, 50));
  res.negative[1]++; if (p1 !== pb) res.negative[0]++;
  res.ksplit[1]++; if (p1 === p2) res.ksplit[0]++;
}
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
