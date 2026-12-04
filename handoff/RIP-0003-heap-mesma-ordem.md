# RIP-0003 — Trocar a fronteira varrida do `stepToward` por um heap com a mesma ordem total

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` (decisão parcial do Diretor registrada abaixo; o EXP-02-2 foi autorizado) |
| Prioridade | P2 — **grupo 1** do protocolo §6: candidata ao item de portão **D-4** antes da fatia 5 |
| Natureza | VERIFICADO (equivalência, por prova e por experimento; custo sintético) |
| Revalidada em | `d4c82a46` (main do GI, 2026-12-02 ~21:00 UTC) |

## 1. Identificador
RIP-0003

## 2. Achados de origem
F-02-05, F-02-06, F-02-17; R-02-2. (R-02-9/F-02-16 viraram a RIP-0010.)

## 3. Fontes e commits exatos
- **GI snapshot `112a753f`:**
  - `packages/game-engine/src/space.ts` :514-610 (`stepToward`);
  - `party-hunt.ts` :277-291 (`takenBy`);
  - `hunt.ts` :1826 (`occupied`);
  - `PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :475-479 e :591-597 (**Validar D-4**, portão antes da fatia 5) e a C10 citada ali; `docs/OPEN_QUESTIONS.md` :734 no `main` revalidado.
- **Revalidação** em `d4c82a46`: nenhum arquivo de código mudou (só documentação).
- **Referências lidas** (nenhuma usada como base):
  - Canary S7 `astarnodes.cpp` (varredura linear, desempate dependente do conjunto de instruções);
  - TFS S4 `map.cpp:808-813` (chave do heap corrompida).
  - O heap binário é algoritmo de domínio público.

## 4. O problema no GI atual
- `stepToward` acha o menor `f` **varrendo** toda a fronteira (`Set`) a cada expansão. A cada varredura, recalcula a heurística contra todas as metas.
- O custo é O(E·|aberto|·|metas|). Em 67×37, cada expansão varre ~52 nós e faz ~320 avaliações de heurística.
- No modelo de party, em 128² com 16 criaturas, o p99 por beat chega a 527 ms.
- **A escolha da fronteira varrida foi deliberada.** O source map 3.5 (`PHASE_3_5_CANARY_SPATIAL_SOURCE_MAP.md:274`) registra: "maps are small; a heap is a data structure to get wrong".
  - As duas premissas continuam válidas para os mapas atuais: os esgotos têm 61×11.
  - Mas a liquidação de party **já pesa**: ver o item D-4 abaixo.
  - O risco de "errar o heap" é tratado pela prova de equivalência e por um teste-oráculo contra o planejador atual (campos 16–17).

**O portão D-4 (VERIFICADO no GI):** a variante de troca de alvo a cada 1000 ms passou de 500 ms em 2 de 3 medições (offset 90, p95 504 ms). O Validar decidiu (D-4) que, antes da fatia 5, o GI deve "profile the run first (`--cpu-prof`), then apply C10's semantics-free optimizations (an occupancy snapshot per beat, or a memo of a unit's failed plan within one beat), then re-measure with the 1000 ms variant as binding".
- O heap **não** está na lista da C10. É, porém, uma otimização sem mudança de semântica, como as da C10.
- **Se o perfil mostrar o `stepToward` dominando**, esta RIP é a candidata de maior ganho medido no laboratório. Se mostrar outra coisa, ela volta a P3.
- **Oferta do laboratório (não executada, precisa de autorização do Diretor):** EXP-02-2, um perfil `--cpu-prof` da variante de 1000 ms no snapshot local do GI, somente leitura, para dizer qual das RIP-0003, RIP-0005 e RIP-0010 ataca o custo real.

## 5. Solução proposta
- **Heap binário** ordenado pela **mesma ordem total** (f, g, índice do tile).
- **Heurística guardada por nó.**
- **Conjunto fechado** e exclusão preguiçosa: só reinserir com melhora estrita de `g`.
- **Mesmo teto** de 4096 retiradas válidas, mesma ordem de vizinhos (`STEPS`) e mesmas isenções de meta.
- O passo devolvido e o número de expansões ficam idênticos em qualquer entrada (prova no estudo, §5).

**Onde mora o rascunho** (vetores de 28 B por tile) **não está decidido**. É ESCALATE_PRINCIPAL ao `technical-director` (Validar em modo DECISION). As opções:
- **(a)** alocado por chamada (puro);
- **(b)** ligado ao contexto da run, não compartilhado entre runs;
- **(c)** cache de módulo.

## 6. Alternativas consideradas
- **Não fazer nada:** aceitável se o perfil do D-4 mostrar o custo fora do `stepToward`.
- **Só as otimizações da C10** (RIP-0005 na versão dentro do beat; RIP-0010): menores e já nomeadas pelo Validar; o laboratório não as mediu na variante de 1000 ms.
- **Só guardar a heurística:** corta as avaliações (estimativa, não medida), mas mantém a varredura.
- **Desempate por SIMD como o Canary:** rejeitado, perde portabilidade.
- **Fila do TFS:** rejeitada, corrompe a chave do heap.

## 7. Evidência experimental
EXP-02-1, `evidence/RD-02/`, recorte determinístico `ba21c2ef…`.
- **Equivalência:** 0 divergências de passo (`mism_heap`, `mism_heap_pure`) e 0 de número de expansões consulta a consulta (`mism_expanded_per_query`), em 9.600 consultas.
- **Modelo do beat:** rastro idêntico ao GI real em 14 de 14 cenários × 20 sementes.
- Sintético; 4 vCPUs compartilhadas.

## 8. Benefícios esperados
**Medidos, sintéticos:**
- p50 3–21× menor com o rascunho no módulo; 2,6–19× na variante pura, que custa +4–26%.
- No modelo de party: 372 → 73 ms por execução de 600 beats com 16 criaturas; 46 s → 2,4 s em 128².

- **Não medido:** ganho em produção, inclusive na variante de 1000 ms do D-4.

## 9. Complexidade computacional
- **Antes:** O(E·|aberto|·|metas|).
- **Depois:** O(E·log|aberto| + E·|metas|).
- **Memória:** 28 B por tile de rascunho (~69 KB em 67×37; ~1,8 MB em 256²) mais o heap (≤ ~9.700 entradas nos testes).

## 10. Compatibilidade com regras LOCKED
- Nenhuma regra tocada; a semântica de movimento é preservada byte a byte.
- Os custos 10/35 e a regra de corte de canto continuam iguais.

## 11. Determinismo e RNG
- A ordem total é inteira e portável; nenhum sorteio.
- Rastro idêntico, então replays e liquidação em k partes ficam inalterados.

## 12. Risco de regressão solo e party
- `stepToward` é o planejador do **solo VERIFIED** e da party. Por ser uma mudança exata, o risco é BAIXO, **desde que** a prova byte a byte passe nas suítes existentes.
- A opção (c) do rascunho cria estado mutável compartilhado: risco de vazamento entre runs. Por isso a decisão vai ao `technical-director`.

## 13. Licença
- Algoritmo de domínio público, implementação a escrever no GI.
- Canary e TFS (GPL-2.0) só lidos; o código do laboratório (`run.mjs`) **não** é para copiar.

## 14. Sistemas afetados e dependências
- `space.ts` (`stepToward`); opcionalmente `party-hunt.ts`/`hunt.ts` (`takenBy`/`occupied`).
- Indiretamente, todos os chamadores: `chaseStep`, `blockedNow`, `staticReachability` acima de 4096 tiles.
- A RIP-0004 e a RIP-0005 podem se apoiar nela.

## 15. Fase ou fatia recomendada
- Fora do caminho crítico do R4: pode entrar em qualquer fatia, por ser exata.
- **Antes da fatia 5**, como parte do portão D-4, **se** o perfil `--cpu-prof` exigido pelo D-4 apontar o `stepToward`.
- É recomendação.

## 16. Critérios de aceite
- Passo e número de expansões idênticos ao planejador atual num teste de equivalência com oráculo (o atual como referência).
- Todas as suítes existentes inalteradas.
- A decisão do rascunho está registrada.

## 17. Testes exigidos
- **Suítes existentes, byte a byte:**
  - PTH13–PTH15 (`tests/unit/space.test.ts`);
  - `movement-fidelity`;
  - o golden de `hunt-simulation` (esgotos autorados);
  - `phase-4-r4-k1-solo-equivalence`.
- **Teste novo de equivalência:** consultas aleatórias com semente fixa, mapas com ilhas, ocupação e o teto.
- **Negativo:** o teto de 4096 é atingido na mesma consulta pelos dois planejadores.
- **Controle negativo do oráculo:** um heap com o desempate mutado (por exemplo, sem o índice do tile) **precisa** falhar o teste de equivalência. Prova que o teste enxerga a ordem total.

## 18. Decisões de PO necessárias
Nenhuma: mudança exata, sem efeito de jogo.

## 19. Complexidade de implementação
- S: uma função, mais o rascunho e testes.
- **Necessidade:** justificada se o perfil do D-4 apontar o `stepToward`. Se não apontar, o laboratório recomenda adiar.

## 20. Resultado da revisão independente
- R&D-02 Review HIGH: READY na 3ª rodada, NECESSARY_CODE: PASS (`studies/RD-02_REPORT.md`).
- **Pendência aberta:** ESCALATE_PRINCIPAL sobre onde mora o rascunho.
- Revisão HIGH do protocolo de handoff: ligou a RIP ao portão D-4 (ver o índice).

## Resultado do EXP-02-2 (2026-12-02 21:41 UTC; revisão 2 às 22:18)
- **Cenário:** o reconstruído pelo laboratório. Ele **não reproduz o D13 do GI**: fica 10–40× abaixo, e o pico cai no offset 0, enquanto o estouro do GI é no offset 90.
- **VERIFICADO no laboratório:**
  - o `stepToward` tem 69–76% do tempo próprio no offset 0;
  - no offset 90 tem 39,7% do tempo próprio (~50% inclusivo); é o maior item isolado, mas o custo se espalha pela trilha, pelas criaturas e pela seleção de alvo;
  - esta é a **única** das três RIPs do D-4 que reduz o tempo em todas as janelas medidas.
- **Variante recomendada:** rascunho no módulo (`heap-module`), ~113 linhas de diff, só em `space.ts`.
  - Janela de 90 ticks: −37% a −46% no offset 0; −11% a −22% nos offsets 90–360 (`ct1000@90`: −14%).
  - **Exata:** party 0/240 casos; solo 0/180 (`solo-equiv.json`); controle negativo 48/48 e 36/36.
- **Variante pura:** fica 10–56% mais lenta fora do offset 0. Deixa de ser recomendada.
- **`hcache`** (4 linhas): −16% a −27% só no offset 0; −1% no `ct1000@90`. **Não ajuda** na janela que estoura no GI.
- **Necessidade: HIPÓTESE.** O GI deve perfilar no SHA de partida, **no offset 90**, com o próprio harness. Se o `stepToward` não dominar lá, esta RIP não basta.
- **Relevância nova (R&D-03):** a RIP-0012, se aprovada, multiplica as buscas dos seguidores. Com o heap, o custo do C limitado cai de 5–12× para 1,7–5× o P0.

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **Diretor, literal:** "Keep the experimental heap inside the research workspace."
- **Leitura do laboratório (INFERÊNCIA):** o heap continua experimental, no laboratório; nada dele vai ao GI agora. A pergunta de onde mora o rascunho (ESCALATE_PRINCIPAL) só importa se a RIP for aprovada.
- **Diretor:** autorizou o EXP-02-2 para decidir entre RIP-0003, RIP-0005 e RIP-0010, preferindo "the smallest exact optimization".

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 (R&D-00) | `DISCOVERED` | Laboratório | F-00-05 |
| 2026-12-02 ~17:20 | `RESEARCHED` | Laboratório | R&D-02 rev. 1 (`RESEARCH_LOG.md`) |
| 2026-12-02 20:36 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-02-1 `ba21c2ef…` |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY (3ª rodada) |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:27 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Diretor (transcrito pelo laboratório) | "Keep the experimental heap inside the research workspace."; EXP-02-2 autorizado; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
| 2026-12-02 21:41 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | EXP-02-2 (`studies/EXP-02-2_RESULT.md`, `evidence/EXP-02-2/HASHES.txt`) |
| 2026-12-02 22:18 | (mantido) | Laboratório | EXP-02-2 revisão 2, depois da Review HIGH: perfil no offset 90, equivalência solo, conclusões condicionadas |
