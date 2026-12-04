// EXP-10-1 (R&D-10 — Scheduler e desempenho): CÓPIA do harness do EXP-08-1 com instrumentação de tempo e tamanho por checkpoint.
// Única mudança de comportamento: nenhuma. Os laços viram geradores (soloGen/partyGen, um yield por checkpoint) para o rodízio de N caçadas;
// solo()/party() drenam o gerador e devolvem o mesmo resultado. Os laços solo/party recebem um objeto `meter` opcional e medem, por checkpoint (span de k ticks):
//   eng = ms dentro de simulateHunt/simulatePartyHunt; per = ms da cópia JSON do estado e dos fluxos (PROXY de serializar/desserializar o checkpoint);
//   bytes = tamanho do JSON do estado + fluxos + progressão (PROXY do que um checkpoint persiste; o GI grava colunas, não este JSON).
// Texto original do EXP-08-1:
// EXP-08-1 (R&D-08 — Loot Intelligence). Laboratório isolado; nada é escrito no Global Idle.
// Motor e domínio: snapshot somente leitura do PR #143 (head e418e549, base ed317a8b), em /home/user/research-local/rd8/s4.
// Importa as funções REAIS: simulateHunt/simulatePartyHunt (testemunha da fatia 4), placeQuantity (regra de colocação do motor),
// settlePartyRewards, goldShares, lootCandidates, placeDrop (D1), rollIdentity e accepts (Loot Policy).
// O que é MODELO do laboratório (não é código do GI): a Loot Pouch e a Capacity em memória (espelham placeInPouch: espaço primeiro,
// depois Capacity, tudo-ou-nada), a carga inicial de cada ator, o nível fixo durante a corrida, os valores de mercado e as tabelas
// de loot sintéticas 'synA'. Criaturas: 'rat' autorado; multiplicadores de dano ×N SINTÉTICOS (como no EXP-07-1).
import { readFileSync } from 'node:fs';
import {
  IDENTITY_SKILL_RATES, compileMap, createSeededRandom, initialPartyState, initialState, profileAt, placeQuantity,
  restoreSeededRandom, simulateHunt, simulatePartyHunt, startingSkills, xpForLevel,
} from '@global-idle/game-engine';
import { settlePartyRewards, lootCandidates, placeDrop, goldShares } from '/home/user/research-local/rd8/s4/packages/domain/src/contexts/hunt/party-rewards.ts';
import { settleRewardsByKill } from '/home/user/research-local/rd8/s4/packages/domain/src/contexts/hunt/rewards.ts';
import { rollIdentity } from '/home/user/research-local/rd8/s4/packages/domain/src/contexts/items/rarity.ts';
import { accepts } from '/home/user/research-local/rd8/s4/packages/domain/src/contexts/items/policy.ts';
import { CAPACITY_BASE_HUNDREDTHS, CAPACITY_PER_LEVEL_HUNDREDTHS } from '@global-idle/shared';
// @ts-ignore
import { spatialFixtureInput } from '/home/user/research-local/rd8/s4/tests/support/spatial-fixture.mjs';

export { settleRewardsByKill, goldShares, placeDrop, lootCandidates, settlePartyRewards, accepts, rollIdentity, placeQuantity, createSeededRandom, restoreSeededRandom };
const ROOT = '/home/user/research-local/rd8/s4';
export const content = JSON.parse(readFileSync(`${ROOT}/packages/game-data/content/rookgaard.json`, 'utf8'));
export const def = (k: string) => content.definitions.find((d: any) => d.key === k);
export const BUNDLE: any = { version: content.name ?? 'rookgaard', definitions: new Map(content.definitions.map((d: any) => [d.key, d])) };
const fixture = spatialFixtureInput(content);
const MAP = compileMap(fixture.map);
const byRoom = new Map(MAP.regions.map((r: any) => [r.room, r]));
const SPACE: any = { map: MAP, regionFor: (room: number) => byRoom.get(room) ?? byRoom.get(10) };
const RAT_KEY = 'creature.rat';
const RAT_PROFILE = def(RAT_KEY).targeting;
const PLAN0: any = fixture.plan;
// SINTÉTICO: 'synA' = o rato autorado + equipamento elegível a raridade e uma lança empilhável. Só para exercitar identidade, espaço e valor.
const SYN_A = [
  { itemKey: 'item.cheese', chance: 0.3941, min: 1, max: 1 },
  { itemKey: 'item.leather-helmet', chance: 0.08, min: 1, max: 1 },
  { itemKey: 'item.coat', chance: 0.04, min: 1, max: 1 },
  { itemKey: 'item.dagger', chance: 0.06, min: 1, max: 1 },
  { itemKey: 'item.spear', chance: 0.10, min: 1, max: 3 },
];
export function planOf(loot: string, mult: number) {
  const c = PLAN0.creatures[RAT_KEY];
  return { ...PLAN0, creatures: { ...PLAN0.creatures, [RAT_KEY]: { ...c, maxDamage: c.maxDamage * mult, ...(loot === 'synA' ? { loot: SYN_A } : {}) } } };
}
export const spell = (k: string) => { const d = def(`spell.${k}`); return { key: d.key, group: d.group, mana: d.mana, cooldownMs: d.cooldownMs, groupCooldownMs: d.groupCooldownMs, effect: d.effect }; };
const MANA_RESTORE = def('item.mana-potion').restoreMana;
export interface Spec { voc: string; ml?: number; heal?: string; healThr?: number; attack?: string; support?: string; manaThr?: number; hpPotThr?: number; manaPotions?: number; hpPotions?: number }
function kitOf(sp: Spec) {
  const vd = def(`vocation.${sp.voc.toLowerCase()}`);
  const slots: any[] = [];
  if (sp.heal) slots.push({ kind: 'HEALING_SPELL', enabled: true, thresholdPercent: sp.healThr ?? 50, spell: spell(sp.heal) });
  slots.push({ kind: 'MANA_POTION', enabled: true, thresholdPercent: sp.manaThr ?? 30, restore: MANA_RESTORE });
  if (sp.support) slots.push({ kind: 'SUPPORT_SPELL', enabled: true, thresholdPercent: 1, spell: spell(sp.support) });
  if (sp.attack) slots.push({ kind: 'ATTACK_SPELL', enabled: true, thresholdPercent: 1, spell: spell(sp.attack) });
  return { mana: { noneGain: def('vocation.none').gains.mana, gain: vd.gains.mana, regenTicksMs: vd.regeneration.manaTicksMs, regenAmount: vd.regeneration.manaAmount },
    slots, manaPotionCharges: sp.manaPotions ?? 20 };
}
function derivation(sp: Spec) {
  const vd = def(`vocation.${sp.voc.toLowerCase()}`);
  return { baseHealth: 150, noneHealthGain: def('vocation.none').gains.health, healthGain: vd.gains.health, baseSpeed: 220, attackSkill: 'CLUB',
    attackValue: 30, armed: true, attackFactor: 1, attackIntervalMs: 2000,
    defense: { branch: 'UNARMED', skill: null, value: 0, scaling: 0.15, multiplier: 1, itemKey: null },
    shield: false, armor: 4, supply: { healMin: 60, healMax: 90, useBelowPercent: sp.hpPotThr ?? 25 }, modifiers: [], weapon: null };
}
function progressionOf(sp: Spec, level: number) {
  const skills: any = { ...startingSkills(), ...(sp.ml ? { MAGIC: { level: sp.ml, tries: 0n } } : {}) };
  return { experience: xpForLevel(level), skills, bloodHitCount: 0, shieldBlockCount: 0, vocation: sp.voc,
    rates: IDENTITY_SKILL_RATES, derivation: derivation(sp), stamina: { remainingMs: 1e9, activated: false, premium: false } };
}
const clone = (o: any) => JSON.parse(JSON.stringify(o, (_k, v) => (typeof v === 'bigint' ? { __b: v.toString() } : v)), (_k, v) => (v && typeof v === 'object' && '__b' in v ? BigInt(v.__b) : v));
function nextProgression(p: any, r: any) {
  const st = r.stamina;
  return { ...p, experience: r.experience, skills: r.skills, bloodHitCount: r.bloodHitCount, shieldBlockCount: r.shieldBlockCount,
    ...(r.attackFlags ? { attackFlags: r.attackFlags } : {}),
    stamina: { remainingMs: st.staminaRemainingMs, activated: p.stamina.activated || st.activatedAtTick !== null, premium: p.stamina.premium } };
}

/** Um span do motor, como a liquidação o vê. */
export interface Span { fromTick: number; toTick: number; rewards: any[]; downedAt: (number | undefined)[] }

/** Solo pelo motor solo (simulateHunt); as recompensas recebem recipients [0] para a comparação com o caminho de party. */
export function* soloGen(sp: Spec, level: number, plan: any, seed: string, ticks: number, k: number, meter?: any) {
  let prog: any = progressionOf(sp, level); let profile: any = profileAt(prog.derivation, level, prog.skills);
  let kit: any = kitOf(sp);
  let state: any = { ...initialState(profile, plan, sp.hpPotions ?? 10), position: MAP.entry };
  let rs: any = null, ls: any = null; const spans: Span[] = []; let tick = 0;
  for (let i = 0; i < ticks / k; i++) {
    const rng = rs ? restoreSeededRandom(rs) : createSeededRandom(seed);
    const loot = ls ? restoreSeededRandom(ls) : createSeededRandom(`${seed}:loot`);
    const t0 = performance.now();
    const step: any = simulateHunt(state, profile, plan, k, rng, loot, SPACE, { progression: prog, kit, tactics: undefined as any });
    const t1 = performance.now();
    spans.push({ fromTick: tick, toTick: step.state.tick, rewards: step.rewards.map((r: any) => ({ ...r, recipients: [0] })), downedAt: [undefined] });
    tick = step.state.tick;
    state = clone(step.state); rs = clone(rng.snapshot()); ls = clone(loot.snapshot());
    if (meter) { const t2 = performance.now(); meter.eng.push(t1 - t0); meter.per.push(t2 - t1); meter.bytes.push(JSON.stringify({ state, rs, ls, p: step.progression }, (_k, v) => (typeof v === 'bigint' ? String(v) : v)).length); }
    prog = nextProgression(prog, step.progression); profile = step.progression.profile ?? profile;
    kit = { ...kit, manaPotionCharges: kit.manaPotionCharges - step.kit.manaPotionsUsed };
    yield spans.at(-1);
    if (state.ended) break;
  }
  return { spans, ended: state.ended ?? null };
}

export function solo(sp: Spec, level: number, plan: any, seed: string, ticks: number, k: number, meter?: any) {
  const g = soloGen(sp, level, plan, seed, ticks, k, meter); let r = g.next(); while (!r.done) r = g.next(); return r.value as { spans: Span[]; ended: any };
}

/** Party pelo motor de party do PR #143: cada recompensa traz a testemunha (recipients). */
export function* partyGen(specs: Spec[], level: number, plan: any, seed: string, ticks: number, k: number, meter?: any) {
  let actors: any[] = specs.map((sp, s) => { const progression = progressionOf(sp, level); return { slotIndex: s, profile: profileAt(progression.derivation as any, level, progression.skills), progression, kit: kitOf(sp) }; });
  const start: any = initialPartyState(actors.map((a, s) => ({ slotIndex: a.slotIndex, profile: a.profile, supplyCharges: specs[s]!.hpPotions ?? 10 })) as any, plan, MAP);
  if ('kind' in start) throw new Error(start.code);
  let state = start, rs: any = null, ls: any = null; const spans: Span[] = []; let tick = 0;
  for (let i = 0; i < ticks / k; i++) {
    const rng = rs ? restoreSeededRandom(rs) : createSeededRandom(seed);
    const loot = ls ? restoreSeededRandom(ls) : createSeededRandom(`${seed}:loot`);
    const t0 = performance.now();
    const step: any = simulatePartyHunt(state, actors, plan, k, rng, loot, SPACE, { [RAT_KEY]: RAT_PROFILE });
    const t1 = performance.now();
    spans.push({ fromTick: tick, toTick: step.state.tick, rewards: step.rewards, downedAt: step.state.actors.map((a: any) => a.downedAtTick) });
    tick = step.state.tick;
    state = clone(step.state); rs = clone(rng.snapshot()); ls = clone(loot.snapshot());
    if (meter) { const t2 = performance.now(); meter.eng.push(t1 - t0); meter.per.push(t2 - t1); meter.bytes.push(JSON.stringify({ state, rs, ls, a: step.actors.map((x: any) => x.progression) }, (_k, v) => (typeof v === 'bigint' ? String(v) : v)).length); }
    actors = actors.map((a, s) => { const r = step.actors[s]; return { ...a, profile: r.progression.profile, progression: nextProgression(a.progression, r.progression),
      kit: { ...a.kit, manaPotionCharges: a.kit.manaPotionCharges - r.kit.manaPotionsUsed } }; });
    yield spans.at(-1);
    if (state.ended) break;
  }
  return { spans, ended: state.ended ?? null };
}

export function party(specs: Spec[], level: number, plan: any, seed: string, ticks: number, k: number, meter?: any) {
  const g = partyGen(specs, level, plan, seed, ticks, k, meter); let r = g.next(); while (!r.done) r = g.next(); return r.value as { spans: Span[]; ended: any };
}

export const capacityFor = (baseLevel: number) => CAPACITY_BASE_HUNDREDTHS + Math.max(0, baseLevel - 1) * CAPACITY_PER_LEVEL_HUNDREDTHS;
