# RIP-0004 — Guarda estática exata antes do `stepToward`

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` |
| Prioridade | P3 |
| Natureza | VERIFICADO (equivalência por prova e experimento) |
| Revalidada em | `d4c82a46` |

## 1. Identificador
RIP-0004

## 2. Achados de origem
F-02-07, R-02-3. Também o caso inalcançável levado do R&D-01.

## 3. Fontes e commits exatos
- **GI `112a753f`:**
  - `space.ts` :514-610;
  - `party-space.ts` (`staticReachability`, `labelComponents` do slice 3c);
  - `compileMap` / `assertProgressionReachable`.
- **Revalidação** em `d4c82a46`: código inalterado.
- **vBot** (MIT): a ideia de "duas buscas" já existe no GI; nada copiado.

## 4. O problema no GI atual
- Quando a meta é **estaticamente** inalcançável (outra ilha), `stepToward` esgota o componente ou o teto antes de devolver `null`.
- Custo de cada busca dessas: ~11–12 ms em 67×37 e ~59–104 ms (p50) em ≥ 128².
- A busca se repete a cada beat.

## 5. Solução proposta
- Rotular uma vez, por mapa compilado, os componentes de tiles "through".
- Antes de buscar: se nenhuma meta toca um componente vizinho da origem, devolver `null` direto.
- A ocupação só remove tiles, então o resultado nunca muda. Prova de monotonicidade no estudo, §4.3.

## 6. Alternativas consideradas
- **Não fazer nada:** razoável, porque nos mapas reais o compilador já garante que todo *spawn* é alcançável (`assertProgressionReachable`), e o caso é raro.
- **Memória de inalcançável com tempo de vida:** rejeitada no R&D-01; é estado novo.

## 7. Evidência experimental
- EXP-02-1, `ba21c2ef…`: `mism_guard = 0` em 9.600 consultas.
- No modelo do beat, rastro idêntico.
- Cenários com 2 e 8 alvos ilhados: 137 → 21 ms e 465 → 33 ms por execução (sobre o heap).
- Sintético.

## 8. Benefícios esperados
Uma busca sem saída cai para 3–9 µs. O benefício só aparece quando há alvo estaticamente inalcançável.

## 9. Complexidade computacional
- Rotulação O(N) uma vez por mapa, mais 4 B por tile.
- Consulta O(|metas|·8).

## 10. Compatibilidade com regras LOCKED
Nenhuma regra tocada. A semântica é preservada.

## 11. Determinismo e RNG
Exata, sem sorteio. O rótulo depende só do mapa compilado, imutável por run.

## 12. Risco de regressão solo e party
BAIXO, sob prova byte a byte nas suítes do solo. A rotulação precisa respeitar exatamente as mesmas regras de "through" e de isenção de meta que o `stepToward` usa.

## 13. Licença
Rotulação de componentes: domínio público. Nada copiado.

## 14. Sistemas afetados e dependências
- `space.ts`; o mapa compilado (onde guardar o rótulo).
- Reaproveitar `labelComponents` do slice 3c (`party-space.ts:384`). **Não** criar um segundo rotulador.
- **Hoje ele só roda com ≤ 4096 tiles de pé** (`party-space.ts:439`). Acima disso, o `staticReachability` cai de propósito para a busca, porque o teto faz parte da semântica do R4 (§6.6.4).
- A guarda continua exata acima do limite, porque só devolve `null` quando nem o caminho estático existe. Mesmo assim, estender o rótulo a mapas maiores é decisão de implementação.
- A implementação precisa conferir se a regra de "through" e a isenção de meta do `labelComponents` coincidem com as do `stepToward`.

## 15. Fase ou fatia recomendada
- Junto da RIP-0003, ou depois de um gargalo medido.
- Sem urgência: P3, porque o caso é raro nos mapas reais.

## 16. Critérios de aceite
- Mesmo resultado do `stepToward` em todas as suítes.
- Um teste com meta em ilha devolve `null` sem expandir nós.

## 17. Testes exigidos
- **Equivalência:** ilha murada, meta isenta de `blockPathFind`, ocupação.
- **Negativo:** meta alcançável só através de tile de meta isento continua alcançável.
- As suítes do solo, byte a byte.

## 18. Decisões de PO necessárias
Nenhuma.

## 19. Complexidade de implementação
S. Necessidade: baixa enquanto não houver alvo ilhado em conteúdo real. O laboratório recomenda considerar junto da RIP-0003, não sozinha.

## 20. Resultado da revisão independente
R&D-02 Review HIGH: READY na 3ª rodada. A prova da guarda foi conferida pelo revisor.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~17:20 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-02-07 no R&D-02 rev. 1 |
| 2026-12-02 20:36 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-02-1 `ba21c2ef…` |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
