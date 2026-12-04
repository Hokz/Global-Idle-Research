// EXP-04-3 (laboratório): cópia do harness do EXP-04-2 com a cura em party (fatia 3d-β, main ea111dbd), parâmetro `heal` de `party`.
// Original do EXP-04-2: ação por tick do kit (§12.3) no motor puro do snapshot 112a753f ou numa cópia com
// a política do laboratório (make.py). Solo por `simulateHunt` (R2: cura + ataque + poção de mana) e party por
// `simulatePartyHunt` (fatia 3d-α: só ataque + poção de mana; cura e suporte são do R5 e o núcleo os recusa).
// Feitiços, vocações e poção tirados do conteúdo autorado (rookgaard.json); os ratos "x2" e "x3" são SINTÉTICOS (dano ×2 e ×3).
import { readFileSync } from 'node:fs';
import {
  IDENTITY_SKILL_RATES, compileMap, createSeededRandom, initialPartyState, initialState, profileAt,
  restoreSeededRandom, simulateHunt, simulatePartyHunt, startingSkills, xpForLevel,
} from '@global-idle/game-engine';
// @ts-ignore
import { spatialFixtureInput } from '/home/user/research-local/gi-snapshot/tests/support/spatial-fixture.mjs';

const ROOT = '/home/user/research-local/gi-snapshot';
const content = JSON.parse(readFileSync(`${ROOT}/packages/game-data/content/rookgaard.json`, 'utf8'));
const def = (k: string) => content.definitions.find((d: any) => d.key === k);
const fixture = spatialFixtureInput(content);
const MAP = compileMap(fixture.map);
const byRoom = new Map(MAP.regions.map((r: any) => [r.room, r]));
const SPACE: any = { map: MAP, regionFor: (room: number) => byRoom.get(room) ?? byRoom.get(10) };
const RAT_KEY = 'creature.rat';
const RAT_PROFILE = def(RAT_KEY).targeting;
const PLAN0: any = fixture.plan;
const plans: Record<string, any> = {
  rat: PLAN0,
  x2: { ...PLAN0, creatures: { ...PLAN0.creatures, [RAT_KEY]: { ...PLAN0.creatures[RAT_KEY], maxDamage: PLAN0.creatures[RAT_KEY].maxDamage * 2 } } },
  x3: { ...PLAN0, creatures: { ...PLAN0.creatures, [RAT_KEY]: { ...PLAN0.creatures[RAT_KEY], maxDamage: PLAN0.creatures[RAT_KEY].maxDamage * 3 } } },
};
const spell = (k: string) => { const d = def(k); return { key: d.key, group: d.group, mana: d.mana, cooldownMs: d.cooldownMs, groupCooldownMs: d.groupCooldownMs, effect: d.effect }; };
const MANA_RESTORE = def('item.mana-potion').restoreMana;
const VOC: Record<string, { voc: string; heal?: string; attack?: string }> = {
  SORCERER: { voc: 'vocation.sorcerer', heal: 'spell.light-healing', attack: 'spell.energy-strike' },
  DRUID: { voc: 'vocation.druid', heal: 'spell.light-healing', attack: 'spell.ice-strike' },
  MONK: { voc: 'vocation.monk', heal: 'spell.light-healing', attack: 'spell.swift-jab' },
};
export const HEAL_THRESHOLD = 50, MANA_THRESHOLD = 30;
function kitOf(v: string, withHeal: boolean, potions: number) {
  const V = VOC[v]!; const vd = def(V.voc);
  const slots: any[] = [];
  if (withHeal && V.heal) slots.push({ kind: 'HEALING_SPELL', enabled: true, thresholdPercent: HEAL_THRESHOLD, spell: spell(V.heal) });
  slots.push({ kind: 'MANA_POTION', enabled: true, thresholdPercent: MANA_THRESHOLD, restore: MANA_RESTORE });
  if (V.attack) slots.push({ kind: 'ATTACK_SPELL', enabled: true, thresholdPercent: 1, spell: spell(V.attack) });
  return { mana: { noneGain: def('vocation.none').gains.mana, gain: vd.gains.mana, regenTicksMs: vd.regeneration.manaTicksMs, regenAmount: vd.regeneration.manaAmount },
    slots, manaPotionCharges: potions };
}
function derivation(v: string) {
  const vd = def(VOC[v]!.voc);
  return { baseHealth: 150, noneHealthGain: def('vocation.none').gains.health, healthGain: vd.gains.health, baseSpeed: 220, attackSkill: 'CLUB',
    attackValue: 30, armed: true, attackFactor: 1, attackIntervalMs: 2000,
    defense: { branch: 'UNARMED', skill: null, value: 0, scaling: 0.15, multiplier: 1, itemKey: null },
    shield: false, armor: 4, supply: { healMin: 60, healMax: 90, useBelowPercent: 25 }, modifiers: [], weapon: null };
}
function progressionOf(v: string, level: number) {
  return { experience: xpForLevel(level), skills: startingSkills(), bloodHitCount: 0, shieldBlockCount: 0, vocation: v,
    rates: IDENTITY_SKILL_RATES, derivation: derivation(v), stamina: { remainingMs: 1e9, activated: false, premium: false } };
}
const clone = (o: any) => JSON.parse(JSON.stringify(o, (_k, v) => (typeof v === 'bigint' ? { __b: v.toString() } : v)), (_k, v) => (v && typeof v === 'object' && '__b' in v ? BigInt(v.__b) : v));
function nextProgression(p: any, r: any) {
  const st = r.stamina;
  return { ...p, experience: r.experience, skills: r.skills, bloodHitCount: r.bloodHitCount, shieldBlockCount: r.shieldBlockCount,
    ...(r.attackFlags ? { attackFlags: r.attackFlags } : {}),
    stamina: { remainingMs: st.staminaRemainingMs, activated: p.stamina.activated || st.activatedAtTick !== null, premium: p.stamina.premium } };
}

/** Solo: `ticks` ticks em spans de `k`; `onTick(state, events, view)` ao fim de cada span. */
export function solo(v: string, level: number, creature: string, seed: string, ticks: number, k: number, onTick?: (st: any, ev: any[], view: any) => void) {
  const plan = plans[creature];
  let prog: any = progressionOf(v, level); let profile: any = profileAt(prog.derivation, level, prog.skills);
  let kit: any = kitOf(v, true, 20);
  let state: any = { ...initialState(profile, plan, 10), position: MAP.entry };
  let rs: any = null, ls: any = null; const events: any[] = []; let draws = 0;
  for (let i = 0; i < ticks / k; i++) {
    const rng = rs ? restoreSeededRandom(rs) : createSeededRandom(seed);
    const loot = ls ? restoreSeededRandom(ls) : createSeededRandom(`${seed}:loot`);
    const step: any = simulateHunt(state, profile, plan, k, rng, loot, SPACE, { progression: prog, kit, tactics: undefined as any });
    events.push(...step.events); draws += step.drawsConsumed ?? 0;
    state = clone(step.state); rs = clone(rng.snapshot()); ls = clone(loot.snapshot());
    prog = nextProgression(prog, step.progression); profile = step.progression.profile ?? profile;
    kit = { ...kit, manaPotionCharges: kit.manaPotionCharges - step.kit.manaPotionsUsed };
    onTick?.(state, step.events, { maxHealth: profile.maxHealth, kit });
    if (state.ended) break;
  }
  return { state, events, draws, rs, ls };
}

/** Party (n=2..4), só ataque + poção de mana (núcleo da fatia 3d-α). */
export function party(vs: string[], level: number, creature: string, seed: string, ticks: number, k: number, onTick?: (st: any, ev: any[], view: any) => void, heal = false) {
  const plan = plans[creature];
  let actors: any[] = vs.map((v, s) => { const progression = progressionOf(v, level); return { slotIndex: s, profile: profileAt(progression.derivation as any, level, progression.skills), progression, kit: kitOf(v, heal, 20) }; });
  const start: any = initialPartyState(actors.map((a) => ({ slotIndex: a.slotIndex, profile: a.profile, supplyCharges: 10 })) as any, plan, MAP);
  if ('kind' in start) throw new Error(start.code);
  let state = start, rs: any = null, ls: any = null; const events: any[] = []; let draws = 0;
  for (let i = 0; i < ticks / k; i++) {
    const rng = rs ? restoreSeededRandom(rs) : createSeededRandom(seed);
    const loot = ls ? restoreSeededRandom(ls) : createSeededRandom(`${seed}:loot`);
    const step: any = simulatePartyHunt(state, actors, plan, k, rng, loot, SPACE, { [RAT_KEY]: RAT_PROFILE });
    events.push(...step.events); draws += step.drawsConsumed;
    state = clone(step.state); rs = clone(rng.snapshot()); ls = clone(loot.snapshot());
    actors = actors.map((a, s) => { const r = step.actors[s]; return { ...a, profile: r.progression.profile, progression: nextProgression(a.progression, r.progression),
      kit: { ...a.kit, manaPotionCharges: a.kit.manaPotionCharges - r.kit.manaPotionsUsed } }; });
    onTick?.(state, step.events, { maxHealth: actors.map((a) => a.profile.maxHealth) });
    if (state.ended) break;
  }
  return { state, events, draws, rs, ls };
}
export const healCost = (v: string) => (VOC[v]!.heal ? def(VOC[v]!.heal!).mana : 0);
