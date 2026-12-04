// Lab-only entry (EXP-02-1): re-exports pure GI engine functions from the read-only snapshot (112a753f).
export { compileMap, stepToward, meleeGoals, isAdjacent, chebyshev, canOccupy, canPathThrough, blocksProjectile, tileIndex, STEPS, stepCost, NORMAL_WALK_COST, DIAGONAL_WALK_COST } from '../gi-snapshot/packages/game-engine/src/space.ts';
export { staticReachability, blockedNow } from '../gi-snapshot/packages/game-engine/src/party-space.ts';
