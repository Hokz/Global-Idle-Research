// EXP-07-1 (R&D-07). Uso: node run.mjs <lab71.bundle.mjs> <saida.jsonl> <order|profiles|heal> [seeds=20] [ticks=600]
//   ML=real (Magic Level ILUSTRATIVO do laboratório), ONLY_LEVELS, ONLY_RNG (shared|role), ONLY_COMPS filtram.
// Modo `order`: decompõe o efeito da ordem de assento (R&D-06 F-06-10) em fatores, todos no assento KDS (slot 0 Knight, 1 druida, 2 feiticeiro):
//   F = trilha/formação (+ posição inicial e ordem do beat), P = ordem de processamento (S2/S4/S5), H = ordem dos aliados da cura,
//   T = desempate das criaturas; cada fator em "KDS" ([0,1,2], o motor) ou "KSD" ([0,2,1]). 16 células × sorteio compartilhado (GI) e por papel.
//   F+P+H+T todos "KSD" equivale ao assento KSD nativo (controle de completude em equiv.mjs). Mais o agendamento por fase (HIPÓTESE).
// Modo `profiles`: o assento nativo (sem flags de ordem) com perfis de alvo de LABORATÓRIO para o rato e o taunt (Exeta Res) ligado/desligado.
import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [, , bundle, out, MODE, nSeeds = '20', nTicks = '600'] = process.argv;
const L = await import(bundle);
const rep = (k, v) => (typeof v === 'bigint' ? `${v}n` : v);
const sha = (o) => createHash('sha256').update(JSON.stringify(o, rep)).digest('hex').slice(0, 16);
writeFileSync(out, '');
const TICKS = Number(nTicks), SEEDS = Number(nSeeds);
const ML = process.env.ML === 'real' ? { DRUID: 15, SORCERER: 15, PALADIN: 8, KNIGHT: 4 } : {};
const withMl = (sp) => ({ ...sp, ...(ML[sp.voc] ? { ml: ML[sp.voc] } : {}) });
const TAG = process.env.ML === 'real' ? 'mlReal' : 'ml0';
const only = (env, v) => !process.env[env] || process.env[env].split(',').includes(String(v));
const LH = 'light-healing';
// Exeta Res só a partir do nível 20 (PHASE_4_SPEC.md :1360, :1735; spell.challenge.level = 20). NO_TAUNT=1 tira o taunt do Knight (rodadas do nível 18).
const K = process.env.NO_TAUNT === '1' ? { voc: 'KNIGHT', heal: 'wound-cleansing' } : { voc: 'KNIGHT', heal: 'wound-cleansing', support: 'challenge' };
const KnoT = { voc: 'KNIGHT', heal: 'wound-cleansing' };
const DH = { voc: 'DRUID', heal: 'heal-friend', attack: 'ice-strike' };
const DS = { voc: 'DRUID', heal: LH, attack: 'ice-strike' };
const S = { voc: 'SORCERER', heal: LH, attack: 'energy-strike' };
const creatures = process.env.ML === 'real' ? ['x5', 'x6', 'x8'] : ['x3', 'x4', 'x5'];

// Ordem das ações por ator e tick (PO-Q7), como no EXP-06-1.
const HEALS = new Set(['spell.light-healing', 'spell.wound-cleansing', 'spell.heal-friend']);
function rank(e) {
  if (e.kind === 'supply') return 1;
  if (e.kind === 'cast') return HEALS.has(e.spell) ? 2 : e.spell === 'spell.challenge' ? 4 : 5;
  if (e.kind === 'heal') return 2;
  if (e.kind === 'mana' && e.source === 'potion') return 3;
  return 0;
}
function orderViolations(ev) {
  let bad = 0; const last = new Map();
  for (const e of ev) { const r = rank(e); if (!r) continue; const who = e.kind === 'supply' || e.kind === 'mana' ? e.targetSlot : e.actorSlot; const k = `${e.tick}:${who ?? 0}`; if ((last.get(k) ?? 0) > r) bad++; last.set(k, Math.max(last.get(k) ?? 0, r)); }
  return bad;
}
function per(ev, n) {
  const taken = Array(n).fill(0), hitsOn = Array(n).fill(0), dmgBy = Array(n).fill(0), healsBy = Array(n).fill(0), healedOn = Array(n).fill(0), died = [];
  let kills = 0, dmg = 0, taunts = 0, manaPotions = 0, hpPotions = 0;
  for (const e of ev) {
    if (e.kind === 'taken') { taken[e.targetSlot] += e.damage; hitsOn[e.targetSlot] += 1; }
    if (e.kind === 'hit') { dmg += e.damage; dmgBy[e.actorSlot ?? 0] += e.damage; }
    if (e.kind === 'kill') kills++;
    if (e.kind === 'heal') { healsBy[e.actorSlot] += 1; healedOn[e.targetSlot] += e.healed; }
    if (e.kind === 'cast' && e.spell === 'spell.challenge') taunts++;
    if (e.kind === 'mana' && e.source === 'potion') manaPotions++;
    if (e.kind === 'supply') hpPotions++;
    if (e.kind === 'died') died.push([e.tick, e.targetSlot]);
  }
  // Golpes recebidos por slot ANTES da primeira queda do Knight (slot 0) — a corrida inteira se ele não cai (Review HIGH, MAJOR-3).
  const kDown = died.find(([, s]) => s === 0)?.[0] ?? Infinity, hitsPreK = Array(n).fill(0);
  for (const e of ev) if (e.kind === 'taken' && e.tick < kDown) hitsPreK[e.targetSlot] += 1;
  return { kills, dmg, taunts, manaPotions, hpPotions, taken, hitsOn, hitsPreK, dmgBy, healsBy, healedOn, died, orderBad: orderViolations(ev) };
}
function go(base, comp, cr, si, lab, profile) {
  globalThis.__exp07 = lab; globalThis.__exp07acc = undefined; globalThis.__exp07streams = undefined;
  let t = 0, chase = 0, live = 0; const everDown = new Set();
  const seed = `exp071-${si}`;
  const r = L.party(comp, base.level, cr, seed, TICKS, 1, (st) => {
    t++; st.actors.forEach((x, i) => { if (x.health <= 0) everDown.add(i); });
    for (const c of st.creatures) { if (c.health <= 0 || !c.position || c.target === undefined) continue; live++;
      const a = st.actors[c.target]; if (a?.position?.tile && Math.max(Math.abs(a.position.tile.x - c.position.x), Math.abs(a.position.tile.y - c.position.y)) > 1) chase++; }
  }, profile);
  appendFileSync(out, JSON.stringify({ ...base, creature: cr, seed: si, ticks: t, ended: r.state.ended ?? null, everDown: everDown.size,
    creatureTicks: live, chaseTicks: chase, ...per(r.events, comp.length), acc: globalThis.__exp07acc ?? {},
    sha: sha({ e: r.events, s: r.state, rs: r.rs, ls: r.ls, d: r.draws }) }) + '\n');
}
const ID = [0, 1, 2], SW = [0, 2, 1];
if (MODE === 'order') {
  const COMPS = { KDS: [K, DH, S], KDsS: [K, DS, S] };
  const cells = [];
  for (let m = 0; m < 16; m++) cells.push({ F: m & 1 ? 'KSD' : 'KDS', P: m & 2 ? 'KSD' : 'KDS', H: m & 4 ? 'KSD' : 'KDS', T: m & 8 ? 'KSD' : 'KDS', sched: 'actor' });
  cells.push({ F: 'KDS', P: 'KDS', H: 'KDS', T: 'KDS', sched: 'phase' }, { F: 'KSD', P: 'KSD', H: 'KSD', T: 'KSD', sched: 'phase' });
  for (const level of [18, 20]) for (const [cn, comp0] of Object.entries(COMPS)) for (const rng of ['shared', 'role']) for (const c of cells) for (const cr of creatures) {
    if (!only('ONLY_LEVELS', level) || !only('ONLY_RNG', rng) || !only('ONLY_COMPS', cn)) continue;
    // KDsS: só as 6 células de um fator por vez (todos KDS, todos KSD e cada fator sozinho em KSD), sem agendamento por fase.
    const flips = ['F', 'P', 'H', 'T'].filter((f) => c[f] === 'KSD').length;
    if (cn === 'KDsS' && (c.sched === 'phase' || (flips !== 0 && flips !== 1 && flips !== 4))) continue;
    const o = (f) => (c[f] === 'KSD' ? SW : ID);
    const comp = comp0.map(withMl);
    for (let si = 0; si < SEEDS; si++) {
      const lab = { trail: o('F'), proc: o('P'), heal: o('H'), tie: o('T'), audit: true, ...(c.sched === 'phase' ? { sched: 'phase' } : {}),
        ...(rng === 'role' ? { rng: 'role', seed: `exp071-${si}`, roles: ['K', 'D', 'S'] } : {}) };
      go({ mode: 'order', ml: TAG, level, comp: cn, rng, cell: `F${c.F[1]}P${c.P[1]}H${c.H[1]}T${c.T[1]}${c.sched === 'phase' ? '+fase' : ''}`, ...c }, comp, cr, si, lab);
    }
  }
}
if (MODE === 'heal') {
  // Prioridade de cura isolada: no par KDS↔KSD a ordem dos aliados do druida é a mesma (K antes de S) nos dois assentos, então o fator H
  // do modo `order` é nulo por construção. Aqui o druida de heal-friend vê o feiticeiro ANTES do Knight (heal = [2, 0, 1]), contra o motor.
  for (const level of [18, 20]) for (const rng of ['shared', 'role']) for (const [hn, heal] of [['motor', null], ['S-antes-K', [2, 0, 1]]]) for (const cr of creatures) {
    if (!only('ONLY_LEVELS', level) || !only('ONLY_RNG', rng)) continue;
    const comp = [K, DH, S].map(withMl);
    for (let si = 0; si < SEEDS; si++) go({ mode: 'heal', ml: TAG, level, comp: 'KDS', rng, cell: hn }, comp, cr, si,
      { audit: true, ...(heal ? { heal } : {}), ...(rng === 'role' ? { rng: 'role', seed: `exp071-${si}`, roles: ['K', 'D', 'S'] } : {}) });
  }
}
if (MODE === 'profiles') {
  // Perfis de LABORATÓRIO (conteúdo, não regra): o rato do GI é N100c0 (nearest 100, chance 0, 4000 ms).
  const P = (n, h, d, r, c) => ({ changeTarget: { intervalMs: 4000, chancePercent: c }, strategies: { nearest: n, health: h, damage: d, random: r } });
  const PROFILES = { N100c0: P(100, 0, 0, 0, 0), N100c25: P(100, 0, 0, 0, 25), H100c0: P(0, 100, 0, 0, 0), D100c0: P(0, 0, 100, 0, 0),
    R100c25: P(0, 0, 0, 100, 25), MIXc25: P(70, 10, 10, 10, 25), R100c0: P(0, 0, 0, 100, 0) }; // R100c0: braço pós-Review (MINOR-6), separa estratégia random × troca periódica
  const COMPS = { KDS: (t) => [t ? K : KnoT, DH, S], KDsS: (t) => [t ? K : KnoT, DS, S] };
  for (const level of [18, 20]) for (const [cn, mk] of Object.entries(COMPS)) for (const [pn, prof] of Object.entries(PROFILES)) for (const taunt of [true, false]) for (const cr of creatures) {
    if (!only('ONLY_LEVELS', level) || !only('ONLY_COMPS', cn) || !only('ONLY_PROFILES', pn)) continue;
    const comp = mk(taunt).map(withMl);
    for (let si = 0; si < SEEDS; si++) go({ mode: 'profiles', ml: TAG, level, comp: cn, profile: pn, taunt }, comp, cr, si, { audit: true }, prof);
  }
}
globalThis.__exp07 = undefined;
console.log('ok', MODE);
