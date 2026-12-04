// EXP-04-1: resumo do cost2.jsonl. Uso: node cost2-summary.mjs cost2.jsonl > cost2-summary.tsv
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const base = {};
const out = ['profile\tengine\tpolicy\ttotal_ms(3 sementes)\tx_P0base_total\tmaxWindow_ms\tx_P0base_max'];
for (const r of rows) {
  const p = r.run.profile;
  const total = r.run.runs.reduce((s, x) => s + x.total, 0);
  const max = Math.max(...r.run.runs.map((x) => x.max));
  if (r.engine === 'lab' && r.policy === 'P0') base[p] = { total, max };
  const b = base[p];
  out.push([p, r.engine, r.policy, Math.round(total), (total / b.total).toFixed(2), Math.round(max), (max / b.max).toFixed(2)].join('\t'));
}
console.log(out.join('\n'));
