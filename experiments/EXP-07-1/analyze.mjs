// EXP-07-1: resumos TSV. Uso: node analyze.mjs <order|profiles|effects|taunt> <arquivo.jsonl> [mais.jsonl ...]
// order: por (ml, nível, comp, sorteio, célula); profiles: por (ml, nível, comp, perfil, taunt); effects: efeitos principais e de um fator só
// (modo order, comp KDS e KDsS), na escala "por 60 corridas" (3 criaturas × 20 sementes). Slots no assento KDS: 0 Knight, 1 druida, 2 feiticeiro.
import { readFileSync } from 'node:fs';
const [, , what, ...files] = process.argv;
const rows = files.flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
const f1 = (x) => x.toFixed(1);
const m = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const firstDown = (x) => (x.died.length ? x.died[0][1] : -1);
const downBy = (x, s) => x.died.some((d) => d[1] === s);
// Parcela dos golpes ANTES da primeira queda do Knight (campo hitsPreK, das rodadas pós-Review); '—' nas linhas antigas sem o campo.
function preK(a) {
  if (!a.every((x) => x.hitsPreK)) return ['—', '—', '—'];
  const h = [0, 1, 2].map((s) => sum(a, (x) => x.hitsPreK[s] ?? 0)); const T = h.reduce((p, q) => p + q, 0) || 1;
  return h.map((v) => f1((100 * v) / T));
}
function block(a) {
  const hits = [0, 1, 2].map((s) => sum(a, (x) => x.hitsOn[s] ?? 0)); const H = hits.reduce((p, q) => p + q, 0) || 1;
  const ties = sum(a, (x) => x.acc.ties ?? 0), ch = sum(a, (x) => x.acc.choose ?? 0);
  const dec = (k) => sum(a, (x) => x.acc.dec?.[k] ?? 0);
  return [a.length, a.filter((x) => x.ended === 'DIED').length, a.filter((x) => x.everDown > 0).length,
    a.filter((x) => downBy(x, 0)).length, a.filter((x) => downBy(x, 1)).length, a.filter((x) => downBy(x, 2)).length,
    a.filter((x) => firstDown(x) === 1).length, a.filter((x) => firstDown(x) === 2).length,
    f1(m(a, (x) => x.kills)), f1(m(a, (x) => x.dmg)), ...hits.map((h) => f1((100 * h) / H)),
    f1(m(a, (x) => x.healsBy[1] ?? 0)), f1(m(a, (x) => x.taunts)), f1(m(a, (x) => x.manaPotions)), f1(m(a, (x) => x.hpPotions)),
    ch ? f1((100 * ties) / ch) : '—', f1(m(a, (x) => (x.creatureTicks ? (100 * x.chaseTicks) / x.creatureTicks : 0))),
    dec('PERIODIC'), dec('BLOCKED_SWITCH'), dec('ALL_BLOCKED'), dec('TAUNTED'), dec('HOLD'), sum(a, (x) => x.orderBad), ...preK(a)];
}
const HEAD = ['n', 'wipes', 'c/caído', 'caiu K', 'caiu D', 'caiu S', '1º caído D', '1º caído S', 'abates', 'dano', '%golpes K', '%golpes D', '%golpes S',
  'curas do druida', 'taunts', 'manaPot', 'hpPot', '%escolhas c/ empate', '%tempo perseguindo', 'PERIODIC', 'BLOCKED_SWITCH', 'ALL_BLOCKED', 'TAUNTED', 'HOLD', 'violaçõesDeOrdem', '%golpes K antes da 1ª queda do K', '%golpes D antes', '%golpes S antes'];
const group = (key) => { const g = new Map(); for (const r of rows) { const k = key(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r); } return g; };
if (what === 'order' || what === 'profiles') {
  const key = what === 'order' ? (r) => [r.ml, r.level, r.comp, r.rng, r.cell].join('\t') : (r) => [r.ml, r.level, r.comp, r.profile, r.taunt ? 'taunt' : 'sem taunt'].join('\t');
  const lead = what === 'order' ? ['ml', 'nível', 'comp', 'sorteio', 'célula'] : ['ml', 'nível', 'comp', 'perfil', 'taunt'];
  console.log([...lead, ...HEAD].join('\t'));
  for (const [k, a] of group(key)) console.log([k, ...block(a)].join('\t'));
}
if (what === 'effects') {
  // Pareado por (criatura, semente): efeito do fator = média(célula com o fator em KSD) − média(célula com o fator em KDS), sobre as outras combinações.
  console.log(['ml', 'nível', 'comp', 'sorteio', 'fator', 'métrica', 'efeito principal (por 60)', 'só o fator (por 60)', 'pares que mudam (só o fator)'].join('\t'));
  const metric = { wipes: (x) => (x.ended === 'DIED' ? 1 : 0), 'c/caído': (x) => (x.everDown > 0 ? 1 : 0), 'caiu D': (x) => (downBy(x, 1) ? 1 : 0), abates: (x) => x.kills };
  const g = group((r) => [r.ml, r.level, r.comp, r.rng].join('\t'));
  for (const [k, a] of g) {
    const byCell = new Map(); for (const r of a) { if (r.sched !== 'actor') continue; const c = `${r.F}|${r.P}|${r.H}|${r.T}`; if (!byCell.has(c)) byCell.set(c, []); byCell.get(c).push(r); }
    const per60 = (arr, f) => (60 * sum(arr, f)) / arr.length;
    for (const fac of ['F', 'P', 'H', 'T']) for (const [mn, f] of Object.entries(metric)) {
      let main = '—'; const hi = [], lo = [];
      for (const [c, arr] of byCell) { const v = Object.fromEntries(['F', 'P', 'H', 'T'].map((x, i) => [x, c.split('|')[i]])); (v[fac] === 'KSD' ? hi : lo).push(...arr); }
      if (byCell.size === 16) main = f1(per60(hi, f) - per60(lo, f));
      const base = byCell.get('KDS|KDS|KDS|KDS'), one = byCell.get(['F', 'P', 'H', 'T'].map((x) => (x === fac ? 'KSD' : 'KDS')).join('|'));
      let only = '—', changed = '—';
      if (base && one) { only = f1(per60(one, f) - per60(base, f)); const b = new Map(base.map((x) => [`${x.creature}:${x.seed}`, x])); changed = `${one.filter((x) => b.get(`${x.creature}:${x.seed}`)?.sha !== x.sha).length}/${one.length}`; }
      console.log([k, fac, mn, main, only, changed].join('\t'));
    }
  }
}
// taunt: pares com a mesma semente (Knight com × sem Exeta Res) do modo `profiles`. Uso: node analyze.mjs taunt prof-*.jsonl
if (what === 'taunt') {
  console.log(['ml', 'nível', 'comp', 'perfil', 'pares', 'wipe só c/ taunt', 'wipe só s/ taunt', 'Δabates/corrida', 'Δdano/corrida'].join('\t'));
  for (const f of process.argv.slice(3)) {
    const rows = readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    const T = {}, N = {}; for (const r of rows) (r.taunt ? T : N)[[r.ml, r.level, r.comp, r.profile, r.creature, r.seed].join('|')] = r;
    const g = new Map();
    for (const [k, t] of Object.entries(T)) { const n = N[k]; if (!n) continue; const p = k.split('|').slice(0, 4).join('\t');
      const a = g.get(p) ?? { n: 0, t: 0, s: 0, dk: 0, dd: 0 }; a.n++; const wt = t.ended === 'DIED', wn = n.ended === 'DIED';
      if (wt && !wn) a.t++; if (wn && !wt) a.s++; a.dk += t.kills - n.kills; a.dd += t.dmg - n.dmg; g.set(p, a); }
    for (const [p, a] of g) console.log([p, a.n, a.t, a.s, (a.dk / a.n).toFixed(1), (a.dd / a.n).toFixed(0)].join('\t'));
  }
}
