// EXP-04-3: (1) o harness novo com heal=false = o harness do EXP-04-2 (mesmo motor do main); (2) cura ligada muda a
// corrida (controle negativo); (3) partição com cura e reserva ligadas: k=1 = k=50.
// Uso: node equiv.mjs <EXP-04-2 lab bundle (main)> <EXP-04-3 lab bundle (main)> <saida.json>
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , oldB, newB, out] = process.argv;
const O = await import(oldB), N = await import(newB);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (r) => createHash('sha256').update(JSON.stringify({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }, rep)).digest('hex').slice(0, 16);
const res = { noHealEqualsOld: [0, 0], healDiffers: [0, 0], ksplitHeal: [0, 0] };
for (let si = 0; si < 6; si++) for (const cr of ['rat', 'x3']) for (const comp of [['SORCERER', 'DRUID'], ['SORCERER', 'DRUID', 'MONK', 'SORCERER']]) for (const reserve of [undefined, 30]) {
  globalThis.__exp042 = reserve === undefined ? undefined : { reserve };
  const a = sha(O.party(comp, 20, cr, `eq43-${si}`, 150, 1)), b = sha(N.party(comp, 20, cr, `eq43-${si}`, 150, 1, undefined, false));
  res.noHealEqualsOld[1]++; if (a === b) res.noHealEqualsOld[0]++;
  const h1 = sha(N.party(comp, 20, cr, `eq43-${si}`, 150, 1, undefined, true)), h2 = sha(N.party(comp, 20, cr, `eq43-${si}`, 150, 50, undefined, true));
  res.healDiffers[1]++; if (h1 !== b) res.healDiffers[0]++;
  res.ksplitHeal[1]++; if (h1 === h2) res.ksplitHeal[0]++;
}
writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
