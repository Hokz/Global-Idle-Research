// EXP-02-1 — recompõe os fragmentos de run.mjs (PARTS/SCN) num único resultado, com o mesmo
// recorte determinístico e o mesmo hash que uma execução única produziria.
// Uso: node merge.mjs <outDir> <shardDir> [<shardDir> ...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , outDir, ...shards] = process.argv;
const sha = (s) => createHash('sha256').update(s).digest('hex');
const SCN_ORDER = ['SOLO_D4', 'SOLO_D16', 'PARTY4_D4', 'PARTY4_D8', 'PARTY4_D16', 'PARTY4_D32', 'CORRIDOR_P4_C4', 'CORRIDOR_P4_C8', 'CORRIDOR_P4_C16', 'UNREACH_P4_U2', 'UNREACH_P4_U8', 'SEWERS_P4_C8', 'SEWERS_P4_C16', 'OPEN128_P4_D16'];
const out = { env: null, shards: [], partA: { maps: {}, method: null }, partB: {}, partC: {}, partD: {} };
const B = {};
for (const d of shards) {
  const r = JSON.parse(readFileSync(`${d}/EXP-02-1_results.json`, 'utf8'));
  out.env ??= r.env; out.shards.push({ dir: d.split('/').pop(), partA_maps: Object.keys(r.partA.maps), partB: Object.keys(r.partB), partC: Object.keys(r.partC).length > 0, partD: Object.keys(r.partD).length > 0 });
  Object.assign(out.partA.maps, r.partA.maps); out.partA.method ??= r.partA.method;
  Object.assign(B, r.partB); Object.assign(out.partC, r.partC); Object.assign(out.partD, r.partD);
}
for (const k of SCN_ORDER) if (B[k]) out.partB[k] = B[k];
const { partA, partB, partC } = out;
const det = { partA_correctness: Object.fromEntries(Object.entries(partA.maps).map(([k, v]) => [k, { queries: v.queries, mism_replica: v.mism_replica, mism_heap: v.mism_heap, mism_heap_pure: v.mism_heap_pure, mism_expanded_per_query: v.mism_expanded_per_query, mism_guard: v.mism_guard, gi_null: v.gi_null, gi_null_but_reachable: v.gi_null_but_reachable, gi_suboptimal: v.gi_suboptimal, canary_model: v.canary_model, expanded: v.expanded, scanned: v.scanned, hEvals: v.hEvals, peakOpen: v.peakOpen, entries: v.entries, heap_expanded: v.heap_expanded }])),
  partB: Object.fromEntries(Object.entries(partB).map(([s, arms]) => [s, Object.fromEntries(Object.entries(arms).map(([a, v]) => { const { cpu_ms_per_run, beat_latency, ...rest } = v; return [a, rest]; }))])),
  partC: Object.fromEntries(Object.entries(partC).map(([k, v]) => { if (v && v.latency) { const { latency, ...rest } = v; return [k, rest]; } return [k, v]; })) };
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/EXP-02-1_results.json`, JSON.stringify(out, null, 1));
writeFileSync(`${outDir}/EXP-02-1_results_deterministic.json`, JSON.stringify(det, null, 1));
console.log('ok', sha(JSON.stringify(det)));
