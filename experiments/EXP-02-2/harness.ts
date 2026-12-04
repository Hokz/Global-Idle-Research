// EXP-02-2 (laboratório, somente leitura): reconstrução do cenário D13 do 3d-α e perfil da
// variante de troca de alvo de 1000 ms. Importa o motor puro do snapshot 112a753f; nada é
// escrito no GI. A montagem de atores segue o fixture de teste do próprio GI
// (tests/fixtures/phase-4-r4-party-kernel.test.ts, helpers `derivation`/`actor`/`startFor`).
import { readFileSync } from 'node:fs';
import {
  IDENTITY_SKILL_RATES, compileMap, createSeededRandom, initialPartyState, profileAt,
  restoreSeededRandom, simulatePartyHunt, startingSkills, xpForLevel,
} from '@global-idle/game-engine';
// @ts-ignore
import { spatialFixtureInput } from '/home/user/research-local/gi-snapshot/tests/support/spatial-fixture.mjs';

const ROOT = '/home/user/research-local/gi-snapshot';
const content = JSON.parse(readFileSync(`${ROOT}/packages/game-data/content/rookgaard.json`, 'utf8'));
const fixture = spatialFixtureInput(content);
const RAT = content.definitions.find((d: any) => d.key === 'creature.rat').targeting;
const MAP = compileMap(fixture.map);
const byRoom = new Map(MAP.regions.map((r: any) => [r.room, r]));
const SPACE: any = { map: MAP, regionFor: (room: number) => byRoom.get(room) ?? byRoom.get(10) };
const PLAN: any = fixture.plan;

export const PROFILES: Record<string, any> = {
  authored: RAT,
  worst: { changeTarget: { intervalMs: 4000, chancePercent: 50 }, strategies: { nearest: 25, health: 25, damage: 25, random: 25 } },
  ct1000: { changeTarget: { intervalMs: 1000, chancePercent: 50 }, strategies: { nearest: 25, health: 25, damage: 25, random: 25 } },
  ct1000c100: { changeTarget: { intervalMs: 1000, chancePercent: 100 }, strategies: { nearest: 25, health: 25, damage: 25, random: 25 } },
  ct1000auth: { changeTarget: { intervalMs: 1000, chancePercent: 100 }, strategies: { nearest: 100, health: 0, damage: 0, random: 0 } },
};

function derivation(over: any = {}) {
  return {
    baseHealth: 150, noneHealthGain: 5, healthGain: 15, baseSpeed: 220, attackSkill: 'CLUB',
    attackValue: 30, armed: true, attackFactor: 1, attackIntervalMs: 2000,
    defense: { branch: 'UNARMED', skill: null, value: 0, scaling: 0.15, multiplier: 1, itemKey: null },
    shield: false, armor: 4, supply: { healMin: 60, healMax: 90, useBelowPercent: 40 },
    modifiers: [], weapon: null, ...over,
  };
}
const SPELL_KIT = {
  mana: { noneGain: 0, gain: 0, regenTicksMs: 0, regenAmount: 0 },
  slots: [{ kind: 'ATTACK_SPELL', enabled: true, thresholdPercent: 0, spell: {
    key: 'spell.party-strike', group: 'ATTACK', mana: 0, cooldownMs: 2000, groupCooldownMs: 2000,
    effect: { kind: 'DAMAGE', range: 5, damageType: 'energy', blockedByArmor: false,
      formula: { kind: 'SKILL_FLAT', power: 10, spread: 10 } } } }],
  manaPotionCharges: 0,
};
function actor(slotIndex: number, level: number, kit: boolean) {
  const d = derivation();
  const profile = profileAt(d as any, level, startingSkills());
  return {
    slotIndex, profile,
    progression: {
      experience: xpForLevel(level), skills: startingSkills(), bloodHitCount: 0, shieldBlockCount: 0,
      vocation: 'KNIGHT', rates: IDENTITY_SKILL_RATES, derivation: d,
      stamina: { remainingMs: 1e9, activated: false, premium: false },
    },
    ...(kit ? { kit: SPELL_KIT } : {}),
  };
}

export function scenario(profileName: string, n = 4, level = 20, kit = true, seed = 'exp-02-2') {
  const actors = Array.from({ length: n }, (_, s) => actor(s, level, kit));
  const start: any = initialPartyState(actors.map((a) => ({ slotIndex: a.slotIndex, profile: a.profile, supplyCharges: 20 })) as any, PLAN, MAP);
  if ('kind' in start) throw new Error(start.code);
  const state = kit ? { ...start, actors: start.actors.map((a: any) => ({ ...a, mana: 0 })) } : start;
  return { actors, state, profiles: { 'creature.rat': PROFILES[profileName] }, seed };
}

const TRACE_SINK: unknown[] = [];
// Reconstrução da entrada do próximo span a partir do resultado (cópia do `nextInput`/`replanKit` do
// fixture de teste do GI, phase-4-r4-party-kernel.test.ts :294-358).
function replanKit(kit: any, used: any): any {
  const base: any = { ...kit, manaPotionCharges: kit.manaPotionCharges - used.manaPotionsUsed,
    ...(kit.projectiles !== undefined ? { projectiles: kit.projectiles - used.projectilesUsed } : {}) };
  if (!used.weaponLost) return base;
  const { weapon: _w, projectiles: _p, fallback: _f, ...rest } = base; return rest;
}
function nextInput(input: any, result: any): any {
  const r = result.progression; const stamina = r.stamina;
  const lost = result.kit?.weaponLost === true && input.kit?.fallback !== undefined;
  const p = input.progression;
  return { ...input, profile: r.profile,
    progression: { ...p, experience: r.experience, skills: r.skills, bloodHitCount: r.bloodHitCount,
      shieldBlockCount: r.shieldBlockCount, ...(r.attackFlags ? { attackFlags: r.attackFlags } : {}),
      derivation: lost ? input.kit.fallback : p.derivation,
      stamina: { remainingMs: stamina.staminaRemainingMs, activated: p.stamina.activated || stamina.activatedAtTick !== null, premium: p.stamina.premium } },
    ...(input.kit && result.kit ? { kit: replanKit(input.kit, result.kit) } : {}) };
}
/** Avança `ticks` ticks numa chamada; devolve o estado, os snapshots de RNG e as entradas do próximo span.
 *  `sc.actors` é substituído pelas entradas reconstruídas quando `carry` não é falso. */
export function advance(sc: any, state: any, rngSnap: any, lootSnap: any, ticks: number, actorsIn?: any[]) {
  const rng = rngSnap ? restoreSeededRandom(JSON.parse(JSON.stringify(rngSnap))) : createSeededRandom(sc.seed);
  const loot = lootSnap ? restoreSeededRandom(JSON.parse(JSON.stringify(lootSnap))) : createSeededRandom(`${sc.seed}:loot`);
  const extras = process.env.TRACE === '1' ? { trace: ((e: unknown) => { TRACE_SINK.push(e); }) as any } : {};
  const actors = actorsIn ?? sc.actors;
  const step: any = simulatePartyHunt(state, actors, PLAN, ticks, rng, loot, SPACE, sc.profiles, extras);
  TRACE_SINK.length = 0;
  return { step, state: JSON.parse(JSON.stringify(step.state)), rng: rng.snapshot(), loot: loot.snapshot(),
    actors: actors.map((a: any, i: number) => nextInput(a, step.actors[i])) };
}
