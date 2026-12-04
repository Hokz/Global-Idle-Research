import { createHash } from 'node:crypto';
const rep = (k, v) => typeof v === 'bigint' ? v.toString() + 'n' : v;
const h = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
const base = await import('/home/user/research-local/exp031/base.bundle.mjs');
const lab = await import('/home/user/research-local/exp031/lab.bundle.mjs');
let n = 0, bad = 0;
for (const m of base.MAP_NAMES) for (const party of [2, 3, 4]) for (const lvl of [8, 20]) for (let s = 0; s < 3; s++) for (const k of [1, 30]) {
  globalThis.__exp031 = undefined;
  const a = base.run(m, party, lvl, 'eq' + s, 240, k); const b = lab.run(m, party, lvl, 'eq' + s, 240, k);
  n++; if (h(a) !== h(b)) { bad++; console.log('DIFF', m, party, lvl, s, k); }
}
console.log('casos', n, 'divergências', bad);
