// EXP-03-1: agrega matrix.jsonl por (mapa, party, nível, política); compara com P0 pareado por semente.
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sum = (a) => a.reduce((x, y) => x + y, 0);
const groups = new Map();
for (const r of rows) { const k = `${r.map}|${r.n}|${r.level}`; if (!groups.has(k)) groups.set(k, new Map()); const g = groups.get(k); if (!g.has(r.policy)) g.set(r.policy, []); g.get(r.policy).push(r); }
const out = [];
for (const [k, g] of groups) {
  const [map, n, level] = k.split('|'); const base = g.get('P0');
  for (const [policy, rs] of g) {
    const followers = (r) => r.reach.slice(1).reduce((a, x, i) => a + x, 0) / Math.max(1, r.alive.slice(1).reduce((a, x) => a + x, 0));
    const fIdle = (r) => r.idle.slice(1).reduce((a, x) => a + x, 0) / Math.max(1, r.alive.slice(1).reduce((a, x) => a + x, 0));
    const row = {
      map, n: +n, level: +level, policy, seeds: rs.length,
      kills: +mean(rs.map((r) => r.kills)).toFixed(1),
      dmg: Math.round(mean(rs.map((r) => sum(r.dmg)))),
      minShare: +mean(rs.map((r) => Math.min(...r.dmg) / Math.max(1, sum(r.dmg)))).toFixed(3),
      followerUptime: +mean(rs.map(followers)).toFixed(3),
      followerIdle: +mean(rs.map(fIdle)).toFixed(3),
      leaderUptime: +mean(rs.map((r) => r.reach[0] / Math.max(1, r.alive[0]))).toFixed(3),
      taken: Math.round(mean(rs.map((r) => sum(r.taken)))),
      takenMax: Math.round(mean(rs.map((r) => Math.max(...r.taken)))),
      downed: +mean(rs.map((r) => r.downed)).toFixed(2),
      maxStall: +mean(rs.map((r) => r.maxStall)).toFixed(1),
      firstHit: +mean(rs.map((r) => r.firstHit ?? r.ticks)).toFixed(1),
      spread: +mean(rs.map((r) => r.spread ?? 0)).toFixed(2),
    };
    if (base && policy !== 'P0') {
      const byS = new Map(base.map((b) => [b.seed, b]));
      const d = rs.map((r) => r.kills - byS.get(r.seed).kills);
      row.killsVsP0 = `${(100 * (row.kills / mean(base.map((b) => b.kills)) - 1)).toFixed(0)}%`;
      row.seedsBetter = `${d.filter((x) => x > 0).length}/${d.length}`;
    }
    out.push(row);
  }
}
if (process.argv[3] === 'json') console.log(JSON.stringify(out, null, 1));
else {
  const cols = ['map', 'n', 'level', 'policy', 'kills', 'killsVsP0', 'seedsBetter', 'dmg', 'minShare', 'leaderUptime', 'followerUptime', 'followerIdle', 'taken', 'takenMax', 'downed', 'maxStall', 'firstHit', 'spread'];
  console.log(cols.join('\t')); for (const r of out) console.log(cols.map((c) => r[c] ?? '').join('\t'));
}
