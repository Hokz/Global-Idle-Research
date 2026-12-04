// Uso: node solo-equiv.mjs <dir com solo-<braço>.bundle.mjs> <braços csv>
const [, , dir, armsCsv] = process.argv; const arms = armsCsv.split(',');
const mods = Object.fromEntries(await Promise.all(arms.map(async (a) => [a, await import(`${dir}/solo-${a}.bundle.mjs`)])));
const out = { cases: 0, mismatches: [] };
for (const level of [8, 20]) for (let s = 0; s < 6; s++) for (const k of [1, 50, 600]) {
  const ref = mods.base.solo(level, `solo-${s}`, 600, k);
  const refWhole = k === 1 ? null : null;
  for (const a of arms) { if (a === 'base') continue; out.cases++; const h = mods[a].solo(level, `solo-${s}`, 600, k); if (h !== ref) out.mismatches.push({ a, level, s, k }); }
}
// partição no próprio base: k=1, 50 e 600 iguais
let split = 0; for (const level of [8, 20]) for (let s = 0; s < 6; s++) { const h = [1, 50, 600].map((k) => mods.base.solo(level, `solo-${s}`, 600, k)); if (new Set(h).size !== 1) split++; }
out.baseSplitMismatches = split;
const byArm = {}; for (const m of out.mismatches) byArm[m.a] = (byArm[m.a] ?? 0) + 1; out.byArm = byArm;
console.log(JSON.stringify(out));
