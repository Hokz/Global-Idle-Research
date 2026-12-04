// EXP-04-1: resumo por mapa × party × política (média das sementes e dos dois níveis).
// Uso: node analyze.mjs <metrics.jsonl>... > resumo.tsv
import { readFileSync } from 'node:fs';
const rows = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse));
const g = new Map();
for (const r of rows) { const k = `${r.map}\t${r.n}\t${r.policy}`; (g.get(k) ?? g.set(k, []).get(k)).push(r); }
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
console.log(['map', 'n', 'policy', 'runs', 'kills', 'idleFollowers%', 'blockedIdle%', 'maxStall', 'room3At', 'oocTicks', 'oocFormed%', 'maxGapOoc', 'regroups', 'regroupMed', 'regroupMax', 'censored', 'downed', 'shaDistinct'].join('\t'));
for (const [k, rs] of g) {
  const fol = (r, key) => r[key].slice(1).reduce((a, b) => a + b, 0) / Math.max(1, r.alive.slice(1).reduce((a, b) => a + b, 0));
  const lat = rs.flatMap((r) => r.latencies);
  const r3 = rs.map((r) => r.roomsAt[1]).filter((x) => x != null);
  console.log([k, rs.length, mean(rs.map((r) => r.kills)).toFixed(1), (100 * mean(rs.map((r) => fol(r, 'idle')))).toFixed(1),
    (100 * mean(rs.map((r) => fol(r, 'blockedIdle')))).toFixed(1), Math.max(...rs.map((r) => r.maxStall)),
    r3.length ? `${mean(r3).toFixed(1)} (${r3.length}/${rs.length})` : '-',
    mean(rs.map((r) => r.ooc)).toFixed(1), (100 * rs.reduce((a, r) => a + r.oocFormed, 0) / Math.max(1, rs.reduce((a, r) => a + r.ooc, 0))).toFixed(1),
    Math.max(...rs.map((r) => r.maxGapOoc)), lat.length, med(lat) ?? '-', lat.length ? Math.max(...lat) : '-', rs.reduce((a, r) => a + r.censored, 0),
    rs.reduce((a, r) => a + r.downed, 0), new Set(rs.map((r) => r.sha)).size].join('\t'));
}
