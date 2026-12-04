// EXP-10-2: gera os scripts do pgbench. Uma transação = um avanço (checkpoint) no MODELO do laboratório:
//   1. trava os personagens em ordem crescente (FOR UPDATE), depois o run, depois os atores — a ordem lida em lockCharactersInOrder/lockHuntRun;
//   2. reivindica a operação idempotente do checkpoint (INSERT na PK; no GI, claimSettlement);
//   3. pg_sleep(H ms) = o motor simulando DENTRO da transação, com as travas e a conexão seguradas (no GI, simulateHunt é síncrono e roda
//      entre as travas e as escritas);
//   4. D quedas. 'perdrop': por queda, 4 leituras (espaço livre, itens da bolsa, peso carregado, verificação de conta ativa) + 1 INSERT,
//      a forma de placeInPouch (move.ts :459-545: assertActive, lockDestination, freeSpacesIn, carried, assertCapacity, create/add).
//      'batched': as mesmas leituras UMA vez e um INSERT de várias linhas (o que um pool em memória por liquidação permitiria);
//   5. XP, Gold no ledger, e o run (seq + 1). COMMIT.
// 'indep': cada cliente pgbench usa o seu run (client_id); 'same': todos os clientes no mesmo run (aba dupla, heartbeat × comando).
import { mkdirSync, writeFileSync } from 'node:fs';
const [, , dir] = process.argv; mkdirSync(dir, { recursive: true });
const pad = (e) => `lpad((${e})::text, 6, '0')`;
function script({ n, D, H, mode, batched }) {
  const run = mode === 'same' ? '0' : ':client_id';
  const L = [];
  L.push(`\\set r ${run}`);
  L.push(`\\set op random(1, 2000000000)`);
  L.push('BEGIN;');
  const chars = Array.from({ length: n }, (_, s) => `'c' || ${pad(`4 * :r + ${s}`)}`).join(', ');
  L.push(`SELECT id FROM character WHERE id IN (${chars}) ORDER BY id FOR UPDATE;`);
  L.push(`SELECT seq FROM hunt_run WHERE activity_id = 'a' || ${pad(':r')} FOR UPDATE;`);
  L.push(`SELECT slot FROM actor WHERE activity_id = 'a' || ${pad(':r')} AND slot < ${n} ORDER BY slot FOR UPDATE;`);
  L.push(`INSERT INTO settlement_claim (operation) VALUES ('op' || :op || '-' || :r) ON CONFLICT DO NOTHING;`);
  if (H > 0) L.push(`SELECT pg_sleep(${H / 1000});`);
  const owner = `'c' || ${pad('4 * :r')}`;
  const reads = [
    `SELECT 1 FROM character WHERE id = ${owner};`,
    `SELECT count(*) FROM item WHERE character_id = ${owner} AND location = 'LOOT_POUCH';`,
    `SELECT id, item_key, qty FROM item WHERE character_id = ${owner} AND location IN ('LOOT_POUCH', 'CARRIED');`,
    `SELECT coalesce(sum(weight * qty), 0) FROM item WHERE character_id = ${owner} AND location IN ('LOOT_POUCH', 'CARRIED');`,
  ];
  if (batched && D > 0) {
    L.push(...reads);
    L.push(`INSERT INTO item (character_id, item_key, qty, weight, location) SELECT ${owner}, 'item.loot', 1, 100, 'HUNT_POOL' FROM generate_series(1, ${D});`);
  } else for (let d = 0; d < D; d++) {
    L.push(...reads);
    L.push(`INSERT INTO item (character_id, item_key, qty, weight, location) VALUES (${owner}, 'item.loot', 1, 100, 'HUNT_POOL');`);
  }
  for (let s = 0; s < n; s++) L.push(`UPDATE character SET xp = xp + 7 WHERE id = 'c' || ${pad(`4 * :r + ${s}`)};`);
  L.push(`INSERT INTO ledger (character_id, operation, amount) VALUES (${owner}, 'g' || :op || '-' || :r, 3) ON CONFLICT DO NOTHING;`);
  L.push(`UPDATE hunt_run SET seq = seq + 1, simulated_through = simulated_through + 30000 WHERE activity_id = 'a' || ${pad(':r')};`);
  L.push('END;');
  return L.join('\n') + '\n';
}
for (const H of [0, 20, 100, 400]) for (const [tag, n] of [['solo', 1], ['party4', 4]]) for (const mode of ['indep', 'same']) {
  writeFileSync(`${dir}/${tag}_D5_H${H}_${mode}.sql`, script({ n, D: 5, H, mode }));
}
for (const D of [0, 5, 20, 60]) {
  writeFileSync(`${dir}/solo_D${D}_H0_indep.sql`, script({ n: 1, D, H: 0, mode: 'indep' }));
  writeFileSync(`${dir}/solo_D${D}_H0_indep_batched.sql`, script({ n: 1, D, H: 0, mode: 'indep', batched: true }));
}
