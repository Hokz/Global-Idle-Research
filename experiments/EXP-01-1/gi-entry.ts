// Lab-only entry: re-exports pure GI engine modules from the read-only snapshot (112a753f).
export { compileMap, stepToward, meleeGoals, isAdjacent, chebyshev, canOccupy } from '../gi-snapshot/packages/game-engine/src/space.ts';
export { selectTarget } from '../gi-snapshot/packages/game-engine/src/tactics.ts';
export { selectTargetsForTick } from '../gi-snapshot/packages/game-engine/src/party-targeting.ts';
export { staticReachability } from '../gi-snapshot/packages/game-engine/src/party-space.ts';
export { createSeededRandom } from '../gi-snapshot/packages/game-engine/src/random.ts';
export { uniformRandom } from '../gi-snapshot/packages/game-engine/src/distributions.ts';
