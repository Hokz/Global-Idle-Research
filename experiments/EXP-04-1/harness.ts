// EXP-04-1 (laboratório; cópia do harness do EXP-03-1 com mapas de corredor SEM trava de assento): mede posicionamento de party no motor puro do snapshot 112a753f (ou numa cópia com
// política do laboratório). Atores montados como no fixture de teste do GI (phase-4-r4-party-kernel.test.ts).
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
const RAT_KEY = 'creature.rat';
const RAT_PROFILE = content.definitions.find((d: any) => d.key === RAT_KEY).targeting;
const SEWERS_PLAN: any = fixture.plan;
const RAT = SEWERS_PLAN.creatures[RAT_KEY];

function space(map: any) {
  const byRoom = new Map(map.regions.map((r: any) => [r.room, r]));
  const last = Math.max(...map.regions.map((r: any) => r.room));
  return { map, regionFor: (room: number) => byRoom.get(room) ?? byRoom.get(last) };
}
// Mapas sintéticos do laboratório (só geometria; o rato e o perfil são os autorados).
const OPEN_ROWS = ['#######################', ...Array.from({ length: 11 }, () => '#.....................#'), '#######################'];
const CORR1_ROWS = ['###########################################', '#.........................................#', '###########################################'];
const CORR2_ROWS = ['###########################################', '#.........................................#', '#.........................................#', '###########################################'];
// EXP-04-1: antessala 5×5 (a party assenta sem trava), corredor, sala final dividida em duas regiões finitas
// (salas 1 e 2) e a sala 3 sem fim de volta na antessala (a party atravessa o corredor nos dois sentidos).
function grid(w: number, h: number, floor: (x: number, y: number) => boolean): string[] {
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (floor(x, y) ? '.' : '#')).join(''));
}
const ante = (x: number, y: number) => x >= 1 && x <= 5 && y >= 1 && y <= 5;
const HALL1 = grid(36, 7, (x, y) => ante(x, y) || (y === 3 && x >= 6 && x <= 21) || (x >= 22 && x <= 34 && y >= 1 && y <= 5));
const HALL2 = grid(36, 7, (x, y) => ante(x, y) || ((y === 2 || y === 3) && x >= 6 && x <= 21) || (x >= 22 && x <= 34 && y >= 1 && y <= 5));
const BEND1 = grid(22, 21, (x, y) => ante(x, y) || (y === 3 && x >= 6 && x <= 15) || (x === 15 && y >= 3 && y <= 14) || (x >= 10 && x <= 20 && y >= 15 && y <= 19));
const finite = (n1: number, n2: number) => ({ rooms: [{ number: 1, creatures: [{ key: RAT_KEY, count: n1 }], endless: false },
  { number: 2, creatures: [{ key: RAT_KEY, count: n2 }], endless: false }, { number: 3, creatures: [{ key: RAT_KEY, count: 4 }], endless: true }],
  creatures: { [RAT_KEY]: RAT } });
const ANTE_REGION = { id: 'ante', rect: [1, 1, 5, 5], room: 3, spawns: [{ x: 1, y: 1 }, { x: 5, y: 1 }, { x: 1, y: 5 }, { x: 5, y: 5 }] };
const HALL_REGIONS = [
  { id: 'end-a', rect: [22, 1, 6, 5], room: 1, spawns: [{ x: 26, y: 2 }, { x: 27, y: 3 }, { x: 26, y: 4 }, { x: 27, y: 1 }] },
  { id: 'end-b', rect: [28, 1, 7, 5], room: 2, spawns: [{ x: 33, y: 1 }, { x: 34, y: 3 }, { x: 33, y: 5 }, { x: 32, y: 3 }] },
  ANTE_REGION,
];
const BEND_REGIONS = [
  { id: 'end-a', rect: [10, 15, 5, 5], room: 1, spawns: [{ x: 11, y: 17 }, { x: 12, y: 18 }, { x: 11, y: 19 }, { x: 13, y: 16 }] },
  { id: 'end-b', rect: [16, 15, 5, 5], room: 2, spawns: [{ x: 19, y: 16 }, { x: 20, y: 17 }, { x: 19, y: 19 }, { x: 18, y: 18 }] },
  ANTE_REGION,
];
const hall = (key: string, rows: string[], regions: any[]) => ({
  map: compileMap({ key, z: 7, rows, legend: { '#': 'wall', '.': 'floor' }, entry: { x: 3, y: 3 }, regions } as any), plan: finite(4, 4) });
const MAPS: Record<string, { map: any; plan: any }> = {
  sewers: { map: compileMap(fixture.map), plan: SEWERS_PLAN },
  open: {
    map: compileMap({ key: 'lab.open', z: 7, rows: OPEN_ROWS, legend: { '#': 'wall', '.': 'floor' }, entry: { x: 1, y: 6 },
      regions: [{ id: 'open-1', rect: [12, 1, 10, 11], room: 1, spawns: [{ x: 20, y: 2 }, { x: 20, y: 4 }, { x: 20, y: 6 }, { x: 20, y: 8 }, { x: 20, y: 10 }, { x: 18, y: 3 }, { x: 18, y: 6 }, { x: 18, y: 9 }] }] } as any),
    plan: { rooms: [{ number: 1, creatures: [{ key: RAT_KEY, count: 6 }], endless: true }], creatures: { [RAT_KEY]: RAT } },
  },
  corridor1: {
    map: compileMap({ key: 'lab.corridor1', z: 7, rows: CORR1_ROWS, legend: { '#': 'wall', '.': 'floor' }, entry: { x: 1, y: 1 },
      regions: [{ id: 'c1-1', rect: [30, 1, 12, 1], room: 1, spawns: [{ x: 41, y: 1 }, { x: 40, y: 1 }, { x: 39, y: 1 }, { x: 38, y: 1 }] }] } as any),
    plan: { rooms: [{ number: 1, creatures: [{ key: RAT_KEY, count: 4 }], endless: true }], creatures: { [RAT_KEY]: RAT } },
  },
  corridor2: {
    map: compileMap({ key: 'lab.corridor2', z: 7, rows: CORR2_ROWS, legend: { '#': 'wall', '.': 'floor' }, entry: { x: 1, y: 1 },
      regions: [{ id: 'c2-1', rect: [30, 1, 12, 2], room: 1, spawns: [{ x: 41, y: 1 }, { x: 41, y: 2 }, { x: 39, y: 1 }, { x: 39, y: 2 }] }] } as any),
    plan: { rooms: [{ number: 1, creatures: [{ key: RAT_KEY, count: 4 }], endless: true }], creatures: { [RAT_KEY]: RAT } },
  },
  hall1: hall('lab.hall1', HALL1, HALL_REGIONS),
  hall2: hall('lab.hall2', HALL2, HALL_REGIONS),
  bend1: hall('lab.bend1', BEND1, BEND_REGIONS),
};

function derivation(level: number) {
  return {
    baseHealth: 150, noneHealthGain: 5, healthGain: 15, baseSpeed: 220, attackSkill: 'CLUB',
    attackValue: 30, armed: true, attackFactor: 1, attackIntervalMs: 2000,
    defense: { branch: 'UNARMED', skill: null, value: 0, scaling: 0.15, multiplier: 1, itemKey: null },
    shield: false, armor: 4, supply: { healMin: 60, healMax: 90, useBelowPercent: 40 }, modifiers: [], weapon: null,
  };
}
function actor(slotIndex: number, level: number) {
  const d = derivation(level);
  return {
    slotIndex, profile: profileAt(d as any, level, startingSkills()),
    progression: { experience: xpForLevel(level), skills: startingSkills(), bloodHitCount: 0, shieldBlockCount: 0,
      vocation: 'KNIGHT', rates: IDENTITY_SKILL_RATES, derivation: d, stamina: { remainingMs: 1e9, activated: false, premium: false } },
  };
}
function replanKit(kit: any, used: any): any { return { ...kit, manaPotionCharges: kit.manaPotionCharges - used.manaPotionsUsed }; }
function nextInput(input: any, result: any): any {
  const r = result.progression; const st = r.stamina; const p = input.progression;
  return { ...input, profile: r.profile, progression: { ...p, experience: r.experience, skills: r.skills, bloodHitCount: r.bloodHitCount,
    shieldBlockCount: r.shieldBlockCount, ...(r.attackFlags ? { attackFlags: r.attackFlags } : {}),
    stamina: { remainingMs: st.staminaRemainingMs, activated: p.stamina.activated || st.activatedAtTick !== null, premium: p.stamina.premium } },
    ...(input.kit && result.kit ? { kit: replanKit(input.kit, result.kit) } : {}) };
}

export { blocksProjectile } from '@global-idle/game-engine';
export const MAP_NAMES = Object.keys(MAPS);
export function mapOf(name: string) { return MAPS[name]!.map; }

/** Uma corrida de `ticks` ticks em spans de `k` ticks. `onTick` recebe o estado ao fim de cada span. */
export function run(mapName: string, n: number, level: number, seed: string, ticks: number, k: number,
  onTick?: (state: any, events: any[]) => void) {
  const { map, plan } = MAPS[mapName]!;
  const sp = space(map);
  let actors: any[] = Array.from({ length: n }, (_, s) => actor(s, level));
  const start: any = initialPartyState(actors.map((a) => ({ slotIndex: a.slotIndex, profile: a.profile, supplyCharges: 20 })) as any, plan, map);
  if ('kind' in start) throw new Error(start.code);
  let state = start, rngSnap: any = null, lootSnap: any = null; const events: any[] = []; let draws = 0;
  for (let i = 0; i < ticks / k; i++) {
    const rng = rngSnap ? restoreSeededRandom(rngSnap) : createSeededRandom(seed);
    const loot = lootSnap ? restoreSeededRandom(lootSnap) : createSeededRandom(`${seed}:loot`);
    const step: any = simulatePartyHunt(state, actors, plan, k, rng, loot, sp as any, { [RAT_KEY]: RAT_PROFILE });
    events.push(...step.events); draws += step.drawsConsumed;
    state = JSON.parse(JSON.stringify(step.state)); rngSnap = JSON.parse(JSON.stringify(rng.snapshot())); lootSnap = JSON.parse(JSON.stringify(loot.snapshot()));
    actors = actors.map((a, s) => nextInput(a, step.actors[s]));
    onTick?.(state, step.events);
    if (state.ended) break;
  }
  return { state, events, draws, rng: rngSnap, loot: lootSnap };
}
