# R&D-00 — Aquisição de fontes e mapa de arquitetura

Status: **COMPLETO — aguardando validação do Diretor** (2026-12-02).
Fontes e SHAs: `SOURCE_REGISTRY.md`. Todos os caminhos/linhas abaixo foram lidos nos commits fixados
(`VERIFICADO` = conferido por `grep -n`/`sed -n` no clone; `HIPÓTESE` = a confirmar na fase indicada).

---

## 1. Natureza de cada fonte — o que ela é e o que ela **não** é

| Fonte | Lado | Modelo de execução | O que serve ao Global Idle |
|---|---|---|---|
| S3 Canary / S7 fork Hokz | servidor autoritativo | C++, laço de jogo com `Dispatcher` (filas, lanes, orçamento, WDRR) e eventos agendados; monstros pensam em `onThink` | **Regras** (como o servidor decide alvo, caminho, dano, loot). É a baseline oficial de comportamento do GI. |
| S4 TFS | servidor autoritativo | C++, `Dispatcher` + `Scheduler` clássicos (`tasks.cpp`, `scheduler.cpp`), raw pointers | Versão mais simples das mesmas regras; mede o que o Canary acrescentou |
| S1 nExBot | **cliente** (bot) | Lua em cima do cliente; um `UnifiedTick` mestre de 50 ms com handlers por prioridade (`core/unified_tick.lua:34`), `EventBus` (`core/event_bus.lua:47,80`) | **Inteligência do jogador**: como um agente escolhe alvo, posiciona, cura, faz loot — exatamente o que o GI precisa decidir em nome do jogador ocioso (táticas) |
| S2/S5 OTCv8 | cliente | C++ (S5) + Lua (S2) | `Map::findPath` do cliente (usado pelo bot); vBot como predecessor do nExBot |
| S6 OTCR | cliente | C++ moderno + Lua | `findPath`/`newFindPath`/`findPathAsync`/`findEveryPath` atuais |

**Consequência central (VERIFICADO pela leitura dos módulos):** o Global Idle é servidor autoritativo e
determinístico, sem cliente que tome decisões. Logo:

- das referências **de servidor** (S3/S4/S7) vêm as *regras do mundo* (monstro, caminho, combate);
- das referências **de bot** (S1, vBot) vêm as *políticas de decisão do personagem* — que no GI
  são as **táticas persistidas** (`packages/game-engine/src/tactics.ts`), executadas no servidor.
  Toda ideia de bot precisa ser re-expressa como regra determinística, sem tempo de parede, sem
  `pcall` e sem estado global — muitas não sobrevivem a essa tradução (ver F-00-08).

---

## 2. Mapa por subsistema — localização do código (VERIFICADO)

### 2.1 Canary (S3 @ `666a60f6`) — `src/`

| Subsistema | Arquivo:linha | Símbolo |
|---|---|---|
| Alvo do monstro | `creatures/monsters/monster.cpp:899` `searchTarget` → `:906` `searchTargetImmediate` (sorteio 1..100 entre NEAREST/HP/DAMAGE/RANDOM pelos pesos `strategiesTarget*`); `:1464` `selectTarget`; `:677` `addTarget`; `:735` `updateTargetList`; `:836` `isOpponent`; `:1430` `isTarget` | `Monster` |
| Retarget/taunt | `monster.cpp:2141` `onThinkTarget`; `:3470` `challengeCreature(creature, targetChangeCooldown)`; `:343` `onAttackedCreatureDisappear` | |
| Movimento do monstro | `monster.cpp:2443` `getNextStep`; `:2552` `getRandomStep`; `:2570` `getDanceStep`; `:2632` `getDistanceStep(…, flee)`; `:1460` `isFleeing`; `:2405` `pushCreatures` | |
| Laço do monstro | `monster.cpp:1581` `onThink`; `:1708` `onThink_async`; `:1754` `doAttacking`; `:2095` `canUseAttack`; `:2202` `onThinkDefense` | |
| A* | `map/utils/astarnodes.hpp:37-40` (`MAX_NODES = 512`, custos 10 / 14 / 25); `astarnodes.cpp:69` `createOpenNode`, `:91` `getBestNode`, `:274-277` `getMapWalkCost`, `:279` `getTileWalkCost` (+40 por criatura no tile, +180 por campo nocivo) | `AStarNodes` |
| Busca de caminho | `map/map.cpp:1009` e `:1194` `getPathMatching`; `:1198` `getPathMatchingCond`; laço com `maxSearchDist`/`keepDistance` em `:1297-1341` | `Map` |
| Linha de visão | `map/map.cpp:816` `canThrowObjectTo`; `:845` `checkSightLine`; `:950` `isSightClear` | |
| Seguir/perseguir | `creatures/creature.cpp:1046` `goToFollowCreature_async`; `:1058` `goToFollowCreature`; `:1864/1872` `getPathTo`; `:326` `startAutoWalk`; `:342` `addEventWalk`; `:1607` `getStepDuration` | `Creature` |
| Dano/ameaça | `creature.cpp:1195` `addDamagePoints` (mapa de dano por atacante — base do `TARGETSEARCH_DAMAGE`); `:1011` `setAttackedCreature` | |
| Combate | `creatures/combat/combat.cpp:233` `getCombatArea`; `:376/:449` `canDoCombat`; `:1461-1486` `doCombat`; `:1649` `doCombatHealth`; `:1874` `pickChainTargets`; `spells.cpp` (1654 linhas) | `Combat` |
| Party | `creatures/players/grouping/party.cpp:540` `updateSharedExperience`; `:603` `shareExperience`; `:621` `canUseSharedExperience` | `Party` |
| Loot | `monster.cpp:3415` `dropLoot`; `items/containers/container.cpp` (1387 linhas) | |
| Movimento de item | `game/game.cpp:2039` `playerMoveItem`; `:2698` `internalAddItem` | `Game` |
| Laço/agenda | `game/game.cpp:7659` `addCreatureCheck`, `:7719` `checkCreatures`; `game/scheduling/dispatcher.cpp:1002` `addEvent`, `:1141` `scheduleEvent`, `:942` `mergeEvents`; `dispatcher_budget.cpp`, `dispatcher_wdrr.cpp`, `monster_compute_service.cpp` | `Dispatcher` |

### 2.2 TFS (S4 @ `1561fa91`) — `src/` (arquivos planos)

| Subsistema | Arquivo:linha |
|---|---|
| Alvo | `monster.cpp:498` `searchTarget`; `:669` `selectTarget`; `:325` `addTarget`; `:347` `updateTargetList`; `:454` `isOpponent`; `:919` `onThinkTarget`; `:1992` `challengeCreature(creature, force)` |
| Movimento | `monster.cpp:1193` `getNextStep`; `:1250` `getRandomStep`; `:1261` `getDanceStep`; `:1351` `getDistanceStep` |
| A* | `map.h:17-18` (custos 10 / 25); `map.cpp:673` `getPathMatching`; `:874-917` `AStarNodes` |
| Visão/espectadores | `map.cpp:332/392` `getSpectators`; `:490` `canThrowObjectTo`; `:560` `checkSightLine`; `:581` `isSightClear` |
| Loot | `monster.cpp:1963` `dropLoot` |
| Agenda | `tasks.cpp`, `scheduler.cpp`, `databasetasks.cpp` |

### 2.3 nExBot (S1 @ `19632d41`) — Lua

| Subsistema | Arquivos (linhas) |
|---|---|
| Targeting | `targetbot/priority_engine.lua` (642; pontuação aditiva: base de config × escala, faixas de HP, distância por comprimento de caminho, *stickiness*, ameaça com teto `THREAT_CAP = 350` em `:187`), `target_coordinator.lua` (1767), `event_targeting.lua` (1828), `attack_state_machine.lua` (895, "único emissor de ataque"), `monster_reachability.lua` (356), `opentibiabr_targeting.lua` (352) |
| IA de monstro (lado bot) | `targetbot/monster_ai.lua` (1788), `monster_inspector.lua`, `monster_tracking.lua`, `monster_spell_tracker.lua`, `monster_scenario.lua`, `attack_waves.lua` (624) |
| Movimento/kiting | `targetbot/movement_coordinator.lua` (1227: intenções com confiança e histerese, predição de posição/intercepção `:520-571`), `chase_controller.lua` (314: modos chase/keep-distance/precision/wave-avoidance) |
| Caminho | `utils/path_strategy.lua` (582; `findPath` delega ao backend do cliente, `:128` `resolveBackend`), `utils/path_utils.lua` (501), `utils/waypoint_navigator.lua` (717), `cavebot/walking.lua` (540) |
| Cura/suporte | `core/HealBot.lua` (1337), `core/heal_engine.lua` (673; cooldown de grupo de cura e de poção `:88-136`), `core/bot_core/friend_healer.lua` (801; urgência por HP e distância `:257`) |
| Ataque | `core/AttackBot.lua` (1158), `core/attack/attack_data.lua`, `core/bot_core/attack_system.lua` |
| Party | `core/follow.lua` (363; seguir líder com intenção de movimento) |
| Loot | `targetbot/looting.lua` (876; trava de loot `:167-207`) |
| Containers | `core/Containers.lua` (1407) + `core/containers/` (BFS orientado a eventos, fila O(1), máquina de estados com geração, registro) |
| Agenda | `core/unified_tick.lua` (mestre 50 ms, prioridades), `core/event_bus.lua` |
| Testes | `tests/unit`, `tests/integration`, `tests/performance` |

### 2.4 Clientes (S5 OTCv8-dev, S6 OTCR) — C++

| Fonte | Arquivo:linha |
|---|---|
| S5 | `src/client/map.cpp:841` `findPath` (comentário do próprio OTCv8: "it's dijkstra algorithm"); `:1098` `newFindPath`; `:1208` `findPathAsync`; `:1230` `findEveryPath` |
| S6 | `src/client/map.cpp:869` `findPath`; `:1050` `newFindPath`; `:1178` `findPathAsync`; `:1354` `findEveryPath` |
| S2 | `modules/game_bot/default_configs/{vBot_4.7,vBot_4.8,cavebot_1.3}/` (targetbot, cavebot) |

---

## 3. Snapshot do Global Idle (`112a753f`) — arquitetura relevante

Detalhado em `comparisons/GI_BASELINE.md`. Em uma frase: motor **puro** e **determinístico**
(`packages/game-engine`, 8 870 linhas fora de teste) com RNG `sfc32` semeado e ordem de sorteios
contratual, tick de 1000 ms com batida de movimento de 50 ms, domínio transacional em
`packages/domain`, e cada regra importada do Canary reescrita (não copiada) e citada em um
*source map* por fase.

---

## 4. Algoritmos descobertos nesta fase (resumo; aprofundar nas fases)

1. **Canary — escolha estratégica de alvo** (VERIFICADO, `monster.cpp:906-925`): um sorteio uniforme
   1..100 cai em faixas acumuladas `nearest → health → damage → random`; candidatos filtrados por
   `isTarget` e `canUseAttack`, e o alvo corpo-a-corpo atual bloqueado no caminho é excluído
   (`skipCurrentUnreachable`). O GI já implementa essa família em `party-targeting.ts`
   (`TARGET_STRATEGY_ORDER = ['nearest','health','damage','random']`, linha 41).
2. **Canary/TFS — A* limitado** (VERIFICADO): custo cardinal 10, diagonal `((|dx|+|dy|)−1)·25+10 = 35`,
   teto de 512 nós no Canary; o custo de tile soma +40 por criatura e +180 por campo nocivo
   (`astarnodes.cpp:279-297`) — criaturas **encarecem**, não **bloqueiam**.
3. **OTCv8 — `findPath` do cliente** (VERIFICADO pelo comentário em `map.cpp:843`): Dijkstra com
   `maxComplexity`, não A* com heurística.
4. **nExBot — pontuação aditiva de alvo** (VERIFICADO, `priority_engine.lua:180-235`): soma de
   sub-pontuações puras (config, faixas de HP, distância de caminho, stickiness/penalidade de troca,
   ameaça recente com janela de 3 s e teto) — um modelo de utilidade, oposto ao sorteio do Canary.
5. **nExBot — agenda única** (VERIFICADO, `unified_tick.lua:4-43`): um tick mestre de 50 ms com
   handlers por intervalo e prioridade substitui 8+ laços independentes.
6. **nExBot — movimento por intenções** (VERIFICADO em nome/estrutura; semântica HIPÓTESE até R&D-03):
   intenções registradas com confiança, escala por número de monstros e histerese.

---

## 5. Lacunas e riscos de método

- O S2 é um pacote de distribuição com binários; só o S5 tem o C++. Nada de S2 é executado.
- O S1 é jovem e muito grande (57 mil linhas de Lua) e documenta a si mesmo com números de
  desempenho ("75ms response", "O(1)") que **não** são aceitos sem experimento.
- O S7 (baseline do GI) diverge do S3 atual; uma regra lida no S3 só vale para o GI depois de
  conferida no S7.

## 6. Licenças

| Fonte | Licença | Pode estudar | Pode citar (arquivo/linha + paráfrase) | Pode copiar para o GI |
|---|---|---|---|---|
| S3, S4, S7 | GPL-2.0 | sim | sim | **não** (trabalho derivado; exige decisão do PO e revisão jurídica) |
| S2, S5, S6 | MIT | sim | sim | só com aprovação do PO + aviso de copyright |
| S1 | sem licença efetiva | sim | sim, sem trechos longos | **não** |

Nenhum trecho de código das referências foi copiado para este laboratório: os arquivos aqui contêm
apenas caminhos, linhas, nomes de símbolos, constantes isoladas e paráfrases.
