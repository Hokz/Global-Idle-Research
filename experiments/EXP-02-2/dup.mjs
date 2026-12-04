// EXP-02-2: conta, por beat, as chamadas ao stepToward com ENTRADA IDÊNTICA (origem, metas, teto e o mapa
// de ocupação avaliado tile a tile). Uma memória exata dentro do beat pularia exatamente essas.
// Uso: node dup.mjs <bundle-instrumentado> <profile> <offset> [seed]
const [, , bundle, prof, off, seed = 'exp-02-2'] = process.argv;
let beatNo = 0, inWindow = false;
const st = { calls: 0, ms: 0, nullCalls: 0, nullMs: 0, dupWithin: 0, dupWithinMs: 0, dupWithinNull: 0, dupWithinNullMs: 0,
  dupAcross: 0, dupAcrossMs: 0, byCaller: {}, beats: 0, maxCallsPerBeat: 0 };
let seenBeat = new Map(), seenPrev = new Map(), callsThisBeat = 0;
globalThis.__exp = {
  onBeat() { if (!inWindow) return; seenPrev = seenBeat; seenBeat = new Map(); st.beats++; st.maxCallsPerBeat = Math.max(st.maxCallsPerBeat, callsThisBeat); callsThisBeat = 0; beatNo++; },
  call(map, from, goals, blocked, limit, run) {
    if (!inWindow) return run();
    const caller = (new Error().stack.split('\n')[3] || '').trim().split(' ')[1] || '?';
    let occ = '';
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) occ += blocked({ x, y, z: from.z }) ? '1' : '0';
    const key = `${from.x},${from.y},${from.z}|${goals.map((g) => `${g.x},${g.y},${g.z}`).sort().join(';')}|${limit}|${occ}`;
    const t0 = process.hrtime.bigint(); const res = run(); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    st.calls++; st.ms += ms; callsThisBeat++;
    const c = (st.byCaller[caller] ??= { calls: 0, ms: 0, nullCalls: 0, dupWithin: 0, dupWithinMs: 0 });
    c.calls++; c.ms += ms;
    if (res === null) { st.nullCalls++; st.nullMs += ms; c.nullCalls++; }
    if (seenBeat.has(key)) { st.dupWithin++; st.dupWithinMs += ms; c.dupWithin++; c.dupWithinMs += ms; if (res === null) { st.dupWithinNull++; st.dupWithinNullMs += ms; } }
    else if (seenPrev.has(key)) { st.dupAcross++; st.dupAcrossMs += ms; }
    const r = JSON.stringify(res);
    if (seenBeat.has(key) && seenBeat.get(key) !== r) throw new Error('impuro?');
    seenBeat.set(key, r);
    return res;
  },
};
const h = await import(bundle);
const sc = h.scenario(prof, 4, 20, true, seed);
let s0 = sc.state, rng = null, loot = null, acts = sc.actors;
if (+off > 0) ({ state: s0, rng, loot, actors: acts } = h.advance(sc, s0, rng, loot, +off));
inWindow = true; h.advance(sc, s0, rng, loot, 90, acts); inWindow = false;
const r1 = (v) => +v.toFixed(1);
for (const k of ['ms', 'nullMs', 'dupWithinMs', 'dupWithinNullMs', 'dupAcrossMs']) st[k] = r1(st[k]);
for (const c of Object.values(st.byCaller)) { c.ms = r1(c.ms); c.dupWithinMs = r1(c.dupWithinMs); }
console.log(JSON.stringify({ profile: prof, offset: +off, seed, ...st }));
