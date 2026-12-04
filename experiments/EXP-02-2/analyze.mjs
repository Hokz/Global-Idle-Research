// EXP-02-2: agrega um .cpuprofile. Self time por função; tempo inclusivo por função de interesse
// (contado uma vez por amostra, mesmo em recursão), só nas amostras sob `window`.
import { readFileSync } from 'node:fs';
const p = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const dt = new Map(); // node -> total sample time
for (let i = 0; i < p.samples.length; i++) dt.set(p.samples[i], (dt.get(p.samples[i]) ?? 0) + (p.timeDeltas[i] ?? 0));
const name = (n) => { const f = n.callFrame; const file = f.url.split('/').pop() || '(native)'; return `${f.functionName || '(anon)'} ${file}:${f.lineNumber + 1}`; };
const self = new Map(), incl = new Map(); let total = 0;
for (const [id, t] of dt) {
  // caminho até a raiz
  const chain = []; let x = id; while (x !== undefined) { chain.push(byId.get(x)); x = parent.get(x); }
  if (!chain.some((n) => n.callFrame.functionName === 'window')) continue;
  total += t;
  const top = name(chain[0]); self.set(top, (self.get(top) ?? 0) + t);
  const seen = new Set(chain.map(name));
  for (const k of seen) incl.set(k, (incl.get(k) ?? 0) + t);
}
const pct = (v) => ((100 * v) / total).toFixed(1);
const fmt = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([f, v]) => `${pct(v).padStart(5)}%  ${f}`).join('\n');
const out = { totalMs: +(total / 1000).toFixed(1), self: [...self].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([f,v])=>[f,+pct(v)]), inclusive: [...incl].sort((a,b)=>b[1]-a[1]).slice(0,60).map(([f,v])=>[f,+pct(v)]) };
if (process.argv[3] === 'json') console.log(JSON.stringify(out)); else console.log(`total ${out.totalMs} ms\n--- self\n${fmt(self, 25)}\n--- inclusive\n${fmt(incl, 45)}`);
