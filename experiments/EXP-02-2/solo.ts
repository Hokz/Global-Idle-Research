// EXP-02-2 (revisão): equivalência do SOLO (`simulateHunt` com espaço, esgotos autorados) entre o motor
// base e cada variante. Mesma montagem de perfil do harness; sem extras de progressão.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { compileMap, createSeededRandom, initialState, profileAt, restoreSeededRandom, simulateHunt, startingSkills } from '@global-idle/game-engine';
// @ts-ignore
import { spatialFixtureInput } from '/home/user/research-local/gi-snapshot/tests/support/spatial-fixture.mjs';
const content = JSON.parse(readFileSync('/home/user/research-local/gi-snapshot/packages/game-data/content/rookgaard.json', 'utf8'));
const fixture = spatialFixtureInput(content);
const MAP = compileMap(fixture.map);
const byRoom = new Map(MAP.regions.map((r: any) => [r.room, r]));
const SPACE: any = { map: MAP, regionFor: (room: number) => byRoom.get(room) ?? byRoom.get(10) };
const PLAN: any = fixture.plan;
const D = { baseHealth: 150, noneHealthGain: 5, healthGain: 15, baseSpeed: 220, attackSkill: 'CLUB', attackValue: 30, armed: true,
  attackFactor: 1, attackIntervalMs: 2000, defense: { branch: 'UNARMED', skill: null, value: 0, scaling: 0.15, multiplier: 1, itemKey: null },
  shield: false, armor: 4, supply: { healMin: 60, healMax: 90, useBelowPercent: 40 }, modifiers: [], weapon: null };
const rep = (_k: string, v: any) => (typeof v === 'bigint' ? `${v}n` : v);
/** sha de todos os eventos, estado final, sorteios e RNG de uma corrida solo de `ticks` ticks em spans de `k`. */
export function solo(level: number, seed: string, ticks: number, k: number): string {
  const profile = profileAt(D as any, level, startingSkills());
  let state: any = initialState(profile, PLAN, 20), rs: any = null, ls: any = null; const ev: any[] = []; let draws = 0;
  for (let i = 0; i < ticks / k; i++) {
    const rng = rs ? restoreSeededRandom(rs) : createSeededRandom(seed);
    const loot = ls ? restoreSeededRandom(ls) : createSeededRandom(`${seed}:loot`);
    const step: any = simulateHunt(state, profile, PLAN, k, rng, loot, SPACE);
    ev.push(...step.events); draws += step.drawsConsumed ?? 0;
    state = JSON.parse(JSON.stringify(step.state, rep)); rs = JSON.parse(JSON.stringify(rng.snapshot(), rep)); ls = JSON.parse(JSON.stringify(loot.snapshot(), rep));
    if (state.ended) break;
  }
  return createHash('sha256').update(JSON.stringify({ ev, state, rs, ls, draws }, rep)).digest('hex').slice(0, 16);
}
