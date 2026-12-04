// EXP-02-1 — controle negativo da memória de falha (revisão HIGH, item 2). Código DO LABORATÓRIO.
// Corredor de 1 tile; o ator fica parado na sala A; a criatura X está parada no meio do corredor; a criatura B,
// na sala B, quer as metas de melee do ator e falha (X fecha o corredor). No beat 40, X MORRE (sai da lista).
// Três políticas, todas chamando o `stepToward` real do snapshot 112a753f:
//   SEM_MEMO            — referência (comportamento do GI hoje)
//   MEMO_SO_MOVIMENTO   — versão só incrementa em chegada/partida (a política do braço HEAP_MEMO/GI_OPT de run.mjs)
//   MEMO_TODA_ENTRADA   — versão incrementa em QUALQUER mudança de entrada do `takenBy` (aqui: a morte)
// Esperado: MEMO_SO_MOVIMENTO diverge (B nunca passa: null obsoleto); MEMO_TODA_ENTRADA = SEM_MEMO byte a byte.
// Uso: node memo_negative.mjs <gi-engine-02.bundle.mjs> <outFile.json>
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const [, , bundlePath, outFile] = process.argv;
const gi = await import(bundlePath);
const SOLID = 1, PATH = 2, PROJ = 4, WALL = SOLID | PATH | PROJ, Z = 7;
const pos = (x, y) => ({ x, y, z: Z }); const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const room = 13, L = 12, w = room * 2 + L + 2, h = room + 2; const f = new Uint8Array(w * h).fill(WALL);
for (let y = 1; y <= room; y++) for (let x = 1; x <= room; x++) { f[y * w + x] = 0; f[y * w + x + room + L] = 0; }
const cy = 1 + (room >> 1); for (let x = room + 1; x < room + 1 + L; x++) f[cy * w + x] = 0;
const map = { key: 'lab-corridor', width: w, height: h, z: Z, flags: f };
const tid = (p) => p.y * w + p.x;
function run(policy, deathBeat) {
  const actor = { name: 'A', p: pos(4, cy), mv: null };
  const X = { name: 'X', p: pos(room + 1 + (L >> 1), cy), mv: null };
  const B = { name: 'B', p: pos(room + L + 6, cy), mv: null, speed: 4 };
  let ents = [actor, X, B]; let version = 1; const memo = new Map(); const th = createHash('sha256');
  let searches = 0, skipped = 0, engagedAt = null;
  for (let beat = 0; beat < 300; beat++) {
    if (beat === deathBeat) { ents = ents.filter((e) => e !== X); if (policy === 'MEMO_TODA_ENTRADA') version++; }
    if (B.mv && beat >= B.mv.at) { B.p = B.mv.to; B.mv = null; version++; }
    if (B.mv) continue;
    if (cheb(B.p, actor.p) === 1) { engagedAt ??= beat; continue; }
    const taken = new Set(); for (const e of ents) { if (e === B) continue; taken.add(tid(e.p)); if (e.mv) taken.add(tid(e.mv.to)); }
    const bl = (p) => taken.has(tid(p)); const key = 'B|' + gi.meleeGoals(map, actor.p, () => false).map(tid).join(',');
    if (policy !== 'SEM_MEMO' && memo.get(key) === version) { skipped++; continue; }
    searches++; const next = gi.stepToward(map, B.p, gi.meleeGoals(map, actor.p, bl), bl);
    if (!next) { if (policy !== 'SEM_MEMO') memo.set(key, version); continue; }
    const diag = next.x !== B.p.x && next.y !== B.p.y; B.mv = { to: next, at: beat + B.speed * (diag ? 3 : 1) }; version++; th.update(`${beat}:${tid(next)};`);
  }
  th.update(JSON.stringify([B.p.x, B.p.y, engagedAt]));
  return { policy, engagedAt, finalB: [B.p.x, B.p.y], searches, skippedByMemo: skipped, trace: th.digest('hex') };
}
const out = { scenario: { map: `corredor ${L}, salas ${room}×${room}`, deathBeat: 40, beats: 300 }, runs: ['SEM_MEMO', 'MEMO_SO_MOVIMENTO', 'MEMO_TODA_ENTRADA'].map((p) => run(p, 40)), control_no_death: ['SEM_MEMO', 'MEMO_SO_MOVIMENTO', 'MEMO_TODA_ENTRADA'].map((p) => run(p, -1)) };
const ref = out.runs[0].trace;
out.verdict = { MEMO_SO_MOVIMENTO_diverges: out.runs[1].trace !== ref, MEMO_TODA_ENTRADA_identical: out.runs[2].trace === ref, no_death_all_identical: out.control_no_death.every((r) => r.trace === out.control_no_death[0].trace) };
writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.verdict), out.runs.map((r) => `${r.policy}:${r.engagedAt}`).join(' '));
