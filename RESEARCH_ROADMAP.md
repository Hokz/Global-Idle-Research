# RESEARCH_ROADMAP — plano detalhado de investigação

Cada fase segue a metodologia de 12 passos do PO (código real → SHA/arquivo/linhas → fluxo →
algoritmo e motivo → casos de borda → complexidade → alternativas → snapshot do GI → diferenças →
experimento → licença → recomendação com evidência). Ao fim de cada fase: relatório + **parar** para
o Diretor. Âncoras abaixo foram verificadas no R&D-00 (`studies/RD-00_ARCHITECTURE_MAP.md`).

Regra de ouro para todas as fases: começar pelo *source map* do GI que já cobre o tema e pesquisar
só o que falta; conferir no fork baseline S7 (`f6b81a85`) toda regra lida no Canary atual (F-00-06).

| Fase | Status |
|---|---|
| R&D-00 Aquisição de fontes e mapa de arquitetura | **ACEITO pelo Diretor** (2026-12-02) |
| R&D-01 Targeting e retargeting | **ACEITO e FECHADO** (2026-12-02) |
| R&D-02 Pathfinding e colisão | **ACEITO** (2026-12-02 21:27) |
| R&D-03 Posicionamento e movimento | **R&D-03_REVIEW_READY** (2026-12-02 22:24); decisões do PO sobre RIP-0012/0013 em 2026-12-03 00:17 |
| R&D-04 Combate e rotação de feitiços (+ validação da RIP-0012) | **ACEITO** (Diretor, 2026-12-03 02:31: "Accept R&D-04_REVIEW_READY.") |
| R&D-05 Cura e suporte (+ revalidação das RIP-0001/0002 na 3d-β) | **REVIEW_READY** — DIRECTOR GO em 2026-12-03 02:31; entregue 03:21 (`studies/RD-05_REPORT.md`) |
| R&D-06 Coordenação de party (+ validação combinada das RIP-0014/0015/0016) | **REVIEW_READY** — 2026-12-03 16:35 UTC (`studies/RD-06_REPORT.md`); Review HIGH READY na rodada 2. **Aceito** pelo Diretor 19:22 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`) |
| R&D-07 IA de monstro, ameaça, taunt e aggro (+ isolar o efeito da ordem da party) | **REVIEW_READY** — 2026-12-03 20:32 UTC (`studies/RD-07_REPORT.md`); Review HIGH READY na rodada 3. GO do Diretor 19:22 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`); **Aceito** pelo Diretor 23:38 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy`) |
| R&D-08 Loot Intelligence (geração, posse/distribuição, elegibilidade, filtro, peso/Loot Pouches, overflow, economia, desempenho) | **REVIEW_READY** 2026-12-04 00:20 (GO 2026-12-03 23:38, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy`); Review HIGH rodada 3 READY; `studies/RD-08_REPORT.md`; aguardando aceite |
| R&D-09 Loot compartilhado da party | **Aceito** (2026-12-04 02:11) |
| R&D-10 Agenda e desempenho | **Aceito** pelo Diretor (2026-12-04 13:09, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`) |
| R&D-11 Comparação consolidada | **Aceito** pelo Diretor (2026-12-04 15:53, registro `7416558359`, adotado pela mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXBX2RNG492PVVdf3DSg8vyv`): classificação e sequência aceitas; "not independent reproduction or inspection of the complete report" |
| R&D-12 Experimentos finais | **Aceito** pelo Diretor (2026-12-04 15:38, registro `7416169895`, adotado pela mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`): "R&D-12 APPROVED (reported laboratory evidence)"; não é certificação do GI |
| R&D-13 Propostas finais e handoff priorizado | **Aceito** pelo Diretor (2026-12-04 16:08, registro `7416947489`, adotado pela mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXSnvnDaHixoBRhqRnCQfSEu`). **Programa encerrado (RESEARCH_PROGRAM_CLOSED); laboratório em STANDBY** |

---

## R&D-01 — Targeting e retargeting
- **Servidor:** Canary `monster.cpp` `searchTargetImmediate` (:906), `selectTarget` (:1464), `onThinkTarget` (:2141), `isTarget` (:1430), `updateTargetList` (:735), `addDamagePoints` (`creature.cpp:1195`); TFS `monster.cpp:498,669,919`.
- **Bot:** nExBot `priority_engine.lua`, `target_coordinator.lua`, `event_targeting.lua`, `attack_state_machine.lua`, `monster_reachability.lua`; vBot `targetbot/` (S2).
- **GI:** `party-targeting.ts`, `tactics.ts:24`, `hunt.ts:1652,1696`; `PHASE_4_R4_SLICE3C_DESIGN.md`.
- **Perguntas:** quando troca de alvo (cooldown, alvo inalcançável, morte, saída de visão)? que histerese evita "pingue-pongue"? quais pontuações do bot viram política determinística de tática?
- **Experimento candidato:** simulação isolada comparando `FIRST_IN_REACH` × "mais ferido" × utilidade aditiva em salas sintéticas (tempo para limpar, dano recebido, nº de trocas).

## R&D-02 — Pathfinding e colisão
- **Servidor:** Canary `map.cpp:1009-1341` `getPathMatching`, `astarnodes.*`; TFS `map.cpp:673-917`.
- **Cliente:** S5 `map.cpp:841` (Dijkstra), `:1098` `newFindPath`; S6 `map.cpp:869,1050,1178,1354`; nExBot `path_strategy.lua`, `path_utils.lua`.
- **GI:** `space.ts:483-610` (`meleeGoals`, `stepToward`), `party-space.ts` (`staticReachability`, `blockedNow`).
- **Perguntas:** bloqueio rígido × custo de criatura (F-00-04); teto de expansões; replanejamento por passo × cache de caminho; empates determinísticos; caminho de party em fila.
- **Experimento:** benchmark determinístico em mapas sintéticos (F-00-05) + cenários de trava (corredor de 1 tile com 4 atores).

## R&D-03 — Posicionamento e kiting
- **Servidor:** Canary `getDistanceStep` (:2632, flee), `getDanceStep` (:2570), `isFleeing` (:1460); TFS `:1261,1351`.
- **Bot:** nExBot `movement_coordinator.lua` (intenções, histerese, predição), `chase_controller.lua` (keep-distance, wave avoidance), `attack_waves.lua`.
- **GI:** `RETREAT_POLICIES = ['NONE']`; `party-space.ts` (assentos e trilha).
- **Saída esperada:** catálogo de políticas de distância como *opções de produto* (PRODUCT_DECISION_REQUIRED), com custo e risco de cada uma.

## R&D-04 — Combate e rotação de feitiços
- **Servidor:** Canary `combat.cpp` (`doCombat*`, `getCombatArea`, `pickChainTargets`), `spells.cpp`; TFS `combat.cpp`, `spells.cpp`.
- **Bot:** nExBot `AttackBot.lua`, `core/attack/attack_data.lua`, `core/bot_core/attack_system.lua` (otimização de AoE).
- **GI:** `kit.ts`, `hunt.ts` (`actorAttack`, `creatureAttack`, `actionSlots`), `PHASE_4_CANARY_SOURCE_MAP.md`.
- **Atenção:** fórmulas de ataque/defesa são `LOCKED`; a pesquisa só olha **seleção e ordem** de ações, nunca fórmula.

## R&D-05 — Cura e suporte
- **Bot:** nExBot `HealBot.lua`, `heal_engine.lua` (cooldown de grupo e poção), `friend_healer.lua` (urgência HP×distância); vBot.
- **Servidor:** grupos de cooldown e poções (Canary `actions.cpp`, já mapeado no source map da fase 4).
- **GI:** `actionSlots` (ordem fixa), `kit.ts` `CooldownState`.
- **Perguntas:** limiares, cura de aliado por urgência, interação poção×feitiço no mesmo tick.

## R&D-06 — Coordenação de party
- **Servidor:** Canary `party.cpp` (`shareExperience`, `updateSharedExperience`).
- **Bot:** nExBot `follow.lua`, `friend_healer.lua`, intenções de movimento.
- **GI:** `party-hunt.ts`, `party-space.ts`, `domain/contexts/party/formation.ts`; PO-Q6 (sem Shared Experience). **T8 HOLD**: só leitura, nenhuma proposta que destrave T8.

## R&D-07 — IA de monstro, ameaça, taunt e aggro
- **Servidor:** Canary `challengeCreature` (:3470), `onThinkTarget`, `getNextStep` (:2443), `doAttacking` (:1754), `onThinkDefense` (:2202); TFS equivalentes.
- **Bot (modelo do adversário):** nExBot `monster_ai.lua`, `monster_spell_tracker.lua`, `monster_scenario.lua`.
- **GI:** `party-targeting.ts` (`applyTaunt`, `cancelTauntsBy`, `recordDamage`).
- **Alternativa conceitual:** tabelas de ameaça de MMOs clássicos (sem código).

## R&D-08 — Looting
- **Servidor:** Canary `monster.cpp:3415` `dropLoot`, `container.cpp`; TFS `monster.cpp:1963`.
- **Bot:** nExBot `targetbot/looting.lua` (trava de loot, fila).
- **GI:** `rewards.ts` `createRewardGate`, `domain/contexts/items/{routing,grant,custody,stash}.ts`, `PHASE_3_CANARY_SOURCE_MAP.md`.
- **Foco:** caminhos de duplicação, peso, ordem de roteamento, transação.

## R&D-09 — Inventário e containers
- **Direção revisada (PO, 2026-12-04 01:10 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXNFwDRxvL28x94sdDftGLD9`):** custódia de loot compartilhada da party, capacidade compartilhada e sua mudança em queda ou saída, posse, distribuição e liquidação; armazenamento dedicado de Gold; elegibilidade coletiva; reavaliar RIP-0018/0020/0021 e D1. Mais as 10 regras do PO de 01:14 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`). **REVIEW_READY** 2026-12-04 02:05 UTC (`studies/RD-09_REPORT.md`); aguardando aceite.
- **Servidor:** Canary `container.cpp`, `game.cpp:2039` `playerMoveItem`, `:2698` `internalAddItem`.
- **Bot:** nExBot `core/containers/*` (BFS, identidade com geração, máquina de estados), `Containers.lua`, `quiver_manager.lua`.
- **GI:** `domain/contexts/items/*` (custódia física, `move.ts`, `slots.ts`, `equip-lock.ts`).

## R&D-10 — Agenda e desempenho
- **REVIEW_READY** 2026-12-04 03:11 UTC (`studies/RD-10_REPORT.md`); continuação pelo contrato final do PO entregue às 12:40 (adendo); aguardando aceite. R&D-09 aceito às 02:11.
- **Servidor:** Canary `dispatcher*.cpp` (lanes, orçamento, WDRR), `monster_compute_service.*`, `game.cpp:7719` `checkCreatures`; TFS `tasks.cpp`, `scheduler.cpp`.
- **Bot:** nExBot `unified_tick.lua`, `event_bus.lua`.
- **GI:** `TICK_MS`/`BEAT_MS`, laço de `simulateHunt`, `party-hunt.ts`; `apps/worker`.
- **Experimento:** perfil de CPU de `simulateHunt`/`simulatePartyHunt` em cenários grandes **no laboratório**, sobre cópia do motor puro (sem DB, sem rede).

## R&D-11 — Comparação arquitetural consolidada
Matriz subsistema × fonte × GI com todos os achados F-01..F-10, conflitos entre fontes e o que já é melhor no GI (KEEP).

## R&D-12 — Experimentos isolados e benchmarks
Executar os experimentos marcados REQUIRES_EXPERIMENT em `experiments/<id>/`, com código **do laboratório**, entradas fixas, semente fixa e resultado em `evidence/`. Nenhum binário ou script das referências é executado; o motor do GI é exercitado só a partir do snapshot local.

## R&D-13 — Propostas de melhoria priorizadas
Em `recommendations/`: cada proposta com problema, evidência, alternativa rejeitada, avaliação de necessidade (AGENTS.md §12), licença, risco, e o rótulo PRODUCT_DECISION_REQUIRED quando tocar produto. Entregues ao Diretor como **proposta**, nunca como PR.
