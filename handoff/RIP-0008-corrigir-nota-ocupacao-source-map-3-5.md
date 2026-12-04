# RIP-0008 — Corrigir a nota sobre ocupação no source map da fase 3.5

| Campo | Valor |
|---|---|
| Status | `APPROVED` — pelo Diretor, 2026-12-02 21:27 UTC |
| Prioridade | P3 |
| Natureza | VERIFICADO (leitura) |
| Revalidada em | `d4c82a46` |

## 1. Identificador
RIP-0008

## 2. Achados de origem
F-02-01 (corrige F-00-04); R-02-1 (parte "corrigir o registro").

## 3. Fontes e commits exatos
- **GI `112a753f`:** `docs/specs/phase-3-5/PHASE_3_5_CANARY_SPATIAL_SOURCE_MAP.md` :270, linha "Occupied tiles are impassable, not `cost * 4`", âncora `astarnodes.cpp:279-283`.
- **Canary S7 `f6b81a85`:**
  - `map.cpp:129-143` (`getPathfindingTile`);
  - `tile.cpp:674-692`, `:733-739` (`queryAdd` com `FLAG_PATHFINDING`);
  - `player.cpp:1546-1590` (`canWalkthrough`);
  - `astarnodes.cpp:274-297` (`getTileWalkCost`, `+40` só no caso de empurrar);
  - `monsters.hpp:137-139`.
- Dados do baseline: `canPushCreatures = true` em 1.052 de 1.674 monstros; `pushable = false` em 1.530.
- **Revalidação** em `d4c82a46`: o source map 3.5 está inalterado.

## 4. O problema no GI atual
- O source map (:270) registra como diferença deliberada: "Occupied tiles are impassable, not `cost * 4`". Ou seja, diz que o Canary encarece o tile ocupado e o GI bloqueia.
- A leitura completa mostra que, no Canary, o planejamento **também bloqueia** no caso comum (`queryAdd` com `FLAG_PATHFINDING`). O custo extra de tile ocupado em `getTileWalkCost` só é alcançado por monstro que empurra monstros empurráveis, mecânica que o GI não tem.
- O GI está certo; o registro da diferença está incompleto. Ele pode levar alguém a "corrigir" o GI para custo, o que o R&D-02 mostrou ser pior.

## 5. Solução proposta
Correção mecânica de documentação na linha :270: o Canary bloqueia o tile ocupado via `queryAdd(FLAG_PATHFINDING)` no caso comum; o custo extra de `getTileWalkCost` só vale para quem empurra; o GI mantém bloqueio rígido e não tem empurrão. A diferença deliberada é a ausência de empurrão, não "bloqueio contra custo".

## 6. Alternativas consideradas
Não corrigir: o registro continua enganoso.

## 7. Evidência experimental
Não se aplica à leitura. A consequência (peso é pior) está no EXP-02-1 parte B (`ba21c2ef…`).

## 8. Benefícios esperados
Evita uma "correção" futura na direção errada.

## 9. Complexidade computacional
Não se aplica.

## 10. Compatibilidade com regras LOCKED
Nenhuma regra muda; só o registro da fonte.

## 11. Determinismo e RNG
Não se aplica.

## 12. Risco de regressão solo e party
Nulo: só documentação.

## 13. Licença
Cita o Canary (GPL-2.0) por arquivo e linha, com paráfrase. Nada copiado.

## 14. Sistemas afetados e dependências
Só `PHASE_3_5_CANARY_SPATIAL_SOURCE_MAP.md`. O R&D-00 registrou a mesma leitura incompleta em F-00-04, que o F-02-01 corrige.

## 15. Fase ou fatia recomendada
A próxima correção de documentação do Diretor. É documentação de uma fase VERIFIED, por isso a decisão é do Diretor.

## 16. Critérios de aceite
A linha :270 diz quando o Canary bloqueia e quando cobra custo extra, com as âncoras.

## 17. Testes exigidos
Nenhum, além do lane de documentação.

## 18. Decisões de PO necessárias
Nenhuma.

## 19. Complexidade de implementação
S.

## 20. Resultado da revisão independente
R&D-02 Review HIGH: READY. F-02-01 conferido nas três rodadas.

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **Diretor, literal:** "RIP-0008: accept the documentation correction."
- `IMPLEMENTED` dispensa certificação se `scripts/ci-policy.mjs` classificar a mudança como só documentação (protocolo §4).

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~17:20 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-02-01 no R&D-02 rev. 1 |
| 2026-12-02 | `EXPERIMENTALLY_VALIDATED` pulado | Laboratório | É leitura de fonte; a consequência está no EXP-02-1 parte B |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:27 | `APPROVED` | Diretor (transcrito pelo laboratório) | "accept the documentation correction"; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
