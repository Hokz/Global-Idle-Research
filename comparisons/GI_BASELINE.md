# Baseline do Global Idle para a pesquisa

Snapshot somente leitura: `Hokz/Global-Idle` @ `112a753fc32d7ededecfd3a4f82595e1bddad172`
(tree `a0384dfe…`), = `origin/main` em 2026-12-02. Nada daqui foi enviado a serviço externo.

## 1. Forma do sistema (VERIFICADO)

| Camada | Onde | Papel |
|---|---|---|
| Motor puro | `packages/game-engine/src/` | Simulação da Hunt sem I/O, relógio nem estado global; recebe tempo em ticks e RNG injetado; **descreve** a mudança (ADR-010) |
| Domínio | `packages/domain/src/contexts/{hunt,party,items,activity,economy,…}` | Transações, custódia de itens, ledger, ciclo de vida da Activity |
| API / worker | `apps/api`, `apps/worker` (jobs `grace-expiry`, `game-account-purge`) | Fronteira HTTP e jobs |
| Cliente | `apps/web` | Renderiza o que o servidor responde; não decide nada |
| Dados | `packages/game-data` | Conteúdo (criaturas, itens, mapas) |

## 2. Subsistemas que a pesquisa vai comparar

| Subsistema (fase) | Implementação no GI | Estado |
|---|---|---|
| Tempo (R&D-10) | `hunt.ts:73` `TICK_MS = 1000`; `step.ts:21` `BEAT_MS = 50` (o `SERVER_BEAT` do Canary) | VERIFICADO |
| RNG (todas) | `random.ts`: `sfc32` semeado por `cyrb128`, algoritmo `sfc32-v1`, ordem de sorteios contratual | VERIFICADO |
| Alvo do personagem (R&D-01) | `tactics.ts:24` `TARGET_POLICIES = ['FIRST_IN_REACH']`; `hunt.ts:1696` `chaseStep` anda até a **primeira** criatura viva em ordem de índice que tenha passo possível; `hunt.ts:1652` `inReachOf` = adjacência | VERIFICADO — política única |
| Alvo do monstro / taunt (R&D-01, R&D-07) | `party-targeting.ts` (669): estratégias `nearest/health/damage/random`, `applyTaunt`, `cancelTauntsBy`, `recordDamage`, `selectTargetsForTick`; decisão do Principal P0–P7 | VERIFICADO — kernel de party **fora de produção** (T8 HOLD) |
| Caminho (R&D-02) | `space.ts:514` `stepToward`: A* determinístico, heurística Manhattan×10 (admissível, comentada `:534-551`), desempate `f`→`g`→índice, fronteira **varrida linearmente** (sem heap, `:560`), `limit = 4096` expansões, devolve **só o próximo passo**; custos 10/35 transcritos do Canary (`:63-76`); ocupado = **bloqueado** (callback `blocked`) | VERIFICADO |
| Colisão/ocupação (R&D-02) | `space.ts` bits `BLOCK_SOLID/PATH/PROJECTILE` (`:216-218`); `meleeGoals` (`:483`) gera o conjunto-objetivo de 8 vizinhos | VERIFICADO |
| Posicionamento de party (R&D-03, R&D-06) | `party-space.ts`: `seatParty`, `arbitrateSpawn`, trilha (`trailPredecessor`, `commitTrailStep`), `staticReachability` — sem sorteio | VERIFICADO — fora de produção |
| Kiting/retirada (R&D-03) | `tactics.ts:29` `RETREAT_POLICIES = ['NONE']` | VERIFICADO — **ausente por desenho** do estágio atual |
| Combate/feitiços (R&D-04) | `kit.ts` (fórmulas reescritas do Canary, arredondamentos explícitos), `hunt.ts` `actorAttack`/`creatureAttack`, `actionSlots` (`:1666`: regen → poção de vida → cura → poção de mana → suporte → ataque) | VERIFICADO |
| Cura/suporte (R&D-05) | `actionSlots` + `kit.ts` cooldowns (`CooldownState`, `spellReady`, `afterCast`); poções compartilham 1000 ms | VERIFICADO |
| Party (R&D-06) | `party-hunt.ts` (877) kernel 2–4 atores; `domain/contexts/party/formation.ts`; sem Shared Experience na Personal Party (PO-Q6) | VERIFICADO — fora de produção |
| Loot (R&D-08) | `rewards.ts` `createRewardGate`; `domain/contexts/items/{routing,custody,stash,grant}.ts` | VERIFICADO (existência); semântica a estudar |
| Inventário/containers (R&D-09) | `domain/contexts/items/*` (custódia física, peso carregado em ordem de tick — RE0) | VERIFICADO (existência) |

## 3. Princípios do GI que filtram toda recomendação

1. Servidor autoritativo; cliente nunca decide dano, loot, XP, moeda.
2. Determinismo com ordem de sorteios fixa; um replay de um ano atrás precisa dar o mesmo resultado.
3. Economia transacional e auditável.
4. Táticas são **estratégia persistida**, não reflexo: um valor que o estágio não executa não existe
   na lista (`tactics.ts`, cabeçalho).
5. Regras `LOCKED` (fórmulas de ataque/defesa e sua semântica) não mudam por pesquisa.
6. Código do Canary nunca é importado (`docs/REFERENCES.md`).
7. Complexidade mínima suficiente (AGENTS.md §12): nada de abstração para futuro hipotético.

## 4. Pesquisa já feita pelo próprio GI (não repetir)

Os *source maps* já fixam muito do comportamento do Canary na baseline `Hokz/canary@f6b81a85`:
`docs/specs/phase-2/PHASE_2_CANARY_SOURCE_MAP.md`, `phase-3/PHASE_3_CANARY_SOURCE_MAP.md`,
`phase-3-5/PHASE_3_5_CANARY_SPATIAL_SOURCE_MAP.md`, `phase-3-6/PHASE_3_6_CANARY_MOVEMENT_FIDELITY_SOURCE_MAP.md`,
`phase-4/PHASE_4_CANARY_SOURCE_MAP.md`, e o desenho de alvo `phase-4/PHASE_4_R4_SLICE3C_DESIGN.md`.
Cada fase do laboratório lê primeiro o source map correspondente e só pesquisa o que ele **não** cobre
— em especial o lado **bot** (S1), que nenhum documento do GI cita.
