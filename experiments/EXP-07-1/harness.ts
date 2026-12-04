// EXP-07-1 (R&D-07): harness do EXP-06-1 com duas mudanças: (1) com globalThis.__exp07.trail, as posições iniciais (assentos de seatParty) são
// permutadas pela mesma ordem da trilha (o slot trail[r] senta no assento r); (2) `party` aceita um TargetingProfile de laboratório para o rato.
// Original EXP-06-1: harness idêntico ao do EXP-05-1 (cópia). Original: harness de cura e suporte no motor puro do main ea111dbd (fatia 3d-β) ou na cópia do laboratório (make.py).
// Base: harness do EXP-04-3. Muda: o kit por ator vem de um `Spec` (cura, ataque, suporte, limiares, poções), com Knight e Paladin,
// heal-friend (ALLY) e Challenge (Exeta Res). Feitiços, vocações e poções do conteúdo autorado (rookgaard.json, idêntico em ea111dbd).
// Criaturas: 'rat' autorado; 'x2'..'x8' SINTÉTICOS (dano máximo ×2..×8).
import { readFileSync } from 'node:fs';
import {
  IDENTITY_SKILL_RATES, compileMap, createSeededRandom, initialPartyState, initialState, profileAt,
  restoreSeededRandom, simulateHunt, simulatePartyHunt, startingSkills, xpForLevel,
} from '@global-idle/game-engine';
// @ts-ignore
import { spatialFixtureInput } from '/home/user/research-local/gi-snapshot/tests/support/spatial-fixture.mjs';

const ROOT = '/home/user/research-local/gi-snapshot';
const content = JSON.parse(readFileSync(`${ROOT}/packages/game-data/content/rookgaard.json`, 'utf8'));
export const def = (k: string) => content.definitions.find((d: any) => d.key === k);
const fixture = spatialFixtureInput(content);
const MAP = compileMap(fixture.map);
const byRoom = new Map(MAP.regions.map((r: any) => [r.room, r]));
const SPACE: any = { map: MAP, regionFor: (room: number) => byRoom.get(room) ?? byRoom.get(10) };
const RAT_KEY = 'creature.rat';
const RAT_PROFILE = def(RAT_KEY).targeting;
const PLAN0: any = fixture.plan;
const mult = (m: number) => ({ ...PLAN0, creatures: { ...PLAN0.creatures, [RAT_KEY]: { ...PLAN0.creatures[RAT_KEY], maxDamage: PLAN0.creatures[RAT_KEY].maxDamage * m } } });
const plans: Record<string, any> = { rat: PLAN0, x2: mult(2), x3: mult(3), x4: mult(4), x5: mult(5), x6: mult(6), x8: mult(8) };
export const spell = (k: string) => { const d = def(`spell.${k}`); return { key: d.key, group: d.group, mana: d.mana, cooldownMs: d.cooldownMs, groupCooldownMs: d.groupCooldownMs, effect: d.effect }; };
const MANA_RESTORE = def('item.mana-potion').restoreMana;

/** Um ator: vocação e slots. heal/attack/support = chave do feitiço sem 'spell.'. */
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

/** Solo: `ticks` ticks em spans de `k`; `onTick(state, events, view)` ao fim de cada span. */
export function solo(sp: Spec, level: number, creature: string, seed: string, ticks: number, k: number, onTick?: (st: any, ev: any[], view: any) => void) {
  const plan = plans[creature];
  let prog: any = progressionOf(sp, level); let profile: any = profileAt(prog.derivation, level, prog.skills);
  let kit: any = kitOf(sp);
  let state: any = { ...initialState(profile, plan, sp.hpPotions ?? 10), position: MAP.entry };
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

/** Party (n = 2..4) com os slots da 3d-β (Healing SELF/ALLY, Support = Exeta Res). */
export function party(specs: Spec[], level: number, creature: string, seed: string, ticks: number, k: number, onTick?: (st: any, ev: any[], view: any) => void, ratProfile?: any) {
  const plan = plans[creature];
  let actors: any[] = specs.map((sp, s) => { const progression = progressionOf(sp, level); return { slotIndex: s, profile: profileAt(progression.derivation as any, level, progression.skills), progression, kit: kitOf(sp) }; });
  const start: any = initialPartyState(actors.map((a, s) => ({ slotIndex: a.slotIndex, profile: a.profile, supplyCharges: specs[s]!.hpPotions ?? 10 })) as any, plan, MAP);
  if ('kind' in start) throw new Error(start.code);
  const trail: number[] | undefined = (globalThis as any).__exp07?.trail;
  if (trail) { const seats = start.actors.map((a: any) => a.position); start.actors = start.actors.map((a: any, s: number) => ({ ...a, position: seats[trail.indexOf(s)] })); }
  let state = start, rs: any = null, ls: any = null; const events: any[] = []; let draws = 0;
  for (let i = 0; i < ticks / k; i++) {
    const rng = rs ? restoreSeededRandom(rs) : createSeededRandom(seed);
    const loot = ls ? restoreSeededRandom(ls) : createSeededRandom(`${seed}:loot`);
    const step: any = simulatePartyHunt(state, actors, plan, k, rng, loot, SPACE, { [RAT_KEY]: ratProfile ?? RAT_PROFILE });
    events.push(...step.events); draws += step.drawsConsumed;
    state = clone(step.state); rs = clone(rng.snapshot()); ls = clone(loot.snapshot());
    actors = actors.map((a, s) => { const r = step.actors[s]; return { ...a, profile: r.progression.profile, progression: nextProgression(a.progression, r.progression),
      kit: { ...a.kit, manaPotionCharges: a.kit.manaPotionCharges - r.kit.manaPotionsUsed } }; });
    onTick?.(state, step.events, { maxHealth: actors.map((a) => a.profile.maxHealth), maxMana: state.actors.map((x: any) => x.maxMana) });
    if (state.ended) break;
  }
  return { state, events, draws, rs, ls };
}
