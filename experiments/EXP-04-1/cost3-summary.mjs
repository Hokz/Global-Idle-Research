// EXP-04-1: ruído entre processos. Junta cost2.jsonl (amostra 0) e cost3.jsonl (amostras 1..n) e dá, por configuração,
// o total (3 sementes) de cada amostra, a faixa relativa (máx−mín)/média, e a razão da média contra a média do P0 do
// motor do laboratório sem heap. Uso: node cost3-summary.mjs cost2.jsonl cost3.jsonl > cost3-summary.tsv
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const rows = [...read(process.argv[2]).map((r) => ({ ...r, rep: 0 })), ...read(process.argv[3])];
const g = new Map();
for (const r of rows) {
  const k = `${r.run.profile}\t${r.engine}\t${r.policy}`;
  if (!g.has(k)) g.set(k, { tot: [], max: [] });
  g.get(k).tot.push(r.run.runs.reduce((s, x) => s + x.total, 0)); g.get(k).max.push(Math.max(...r.run.runs.map((x) => x.max)));
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const out = ['profile\tengine\tpolicy\tamostras\ttotais_ms\tfaixa_total%\tx_P0lab_total(média)\tpiores_janelas_ms\tx_P0lab_pior(média)'];
for (const [k, v] of g) {
  const [p] = k.split('\t'); const b = g.get(`${p}\tlab\tP0`);
  out.push([k, v.tot.length, v.tot.map(Math.round).join('/'), (100 * (Math.max(...v.tot) - Math.min(...v.tot)) / mean(v.tot)).toFixed(0),
    (mean(v.tot) / mean(b.tot)).toFixed(2), v.max.map(Math.round).join('/'), (mean(v.max) / mean(b.max)).toFixed(2)].join('\t'));
}
console.log(out.join('\n'));
