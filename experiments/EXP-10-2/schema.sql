-- EXP-10-2: esquema MODELO do laboratório (não é o do GI). 10 000 runs; cada run de party tem 4 personagens; um run solo, 1.
CREATE DATABASE lab;
\c lab
CREATE TABLE character (id text PRIMARY KEY, xp bigint NOT NULL DEFAULT 0, gold bigint NOT NULL DEFAULT 0);
CREATE TABLE hunt_run (activity_id text PRIMARY KEY, seq integer NOT NULL DEFAULT 0, simulated_through bigint NOT NULL DEFAULT 0);
CREATE TABLE actor (activity_id text NOT NULL, slot integer NOT NULL, character_id text NOT NULL, hp integer NOT NULL DEFAULT 100, PRIMARY KEY (activity_id, slot));
CREATE TABLE settlement_claim (operation text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now());
CREATE TABLE item (id bigserial PRIMARY KEY, character_id text NOT NULL, item_key text NOT NULL, qty integer NOT NULL, weight integer NOT NULL, location text NOT NULL);
CREATE INDEX item_owner ON item (character_id, location);
CREATE TABLE ledger (id bigserial PRIMARY KEY, character_id text NOT NULL, operation text NOT NULL UNIQUE, amount bigint NOT NULL);
INSERT INTO character (id) SELECT 'c' || lpad(g::text, 6, '0') FROM generate_series(0, 49999) g;
INSERT INTO hunt_run (activity_id) SELECT 'a' || lpad(g::text, 6, '0') FROM generate_series(0, 9999) g;
-- run a<i> usa os personagens c<4i>..c<4i+3>
INSERT INTO actor (activity_id, slot, character_id)
  SELECT 'a' || lpad(g::text, 6, '0'), s, 'c' || lpad((4 * g + s)::text, 6, '0') FROM generate_series(0, 9999) g, generate_series(0, 3) s;
-- carga inicial: 15 itens carregados por personagem dos 400 primeiros runs (o que placeInPouch lê a cada queda)
INSERT INTO item (character_id, item_key, qty, weight, location)
  SELECT 'c' || lpad(c::text, 6, '0'), 'item.k' || (i % 5), 1, 100, CASE WHEN i < 5 THEN 'LOOT_POUCH' ELSE 'CARRIED' END
  FROM generate_series(0, 1599) c, generate_series(0, 14) i;
VACUUM ANALYZE;
