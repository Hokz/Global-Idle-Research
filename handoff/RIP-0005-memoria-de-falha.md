# RIP-0005 — Memória de falha exata do planejador (a da C10, dentro do beat, e a estendida entre beats)

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` para a versão **(i)**; a versão **(ii)**, entre beats, foi **adiada** pelo Diretor em 2026-12-02 21:27 UTC |
| Prioridade | P2 — **grupo 1** do protocolo §6: a versão dentro do beat é uma das duas otimizações que o **Validar D-4** nomeia para antes da fatia 5 |
| Natureza | VERIFICADO no modelo (com controles negativo e positivo); o ganho em produção é HIPÓTESE |
| Revalidada em | `d4c82a46` |

## 1. Identificador
RIP-0005

## 2. Achados de origem
F-02-08, R-02-4.

## 3. Fontes e commits exatos
- **GI `112a753f`:**
  - `party-hunt.ts` :277-291 (`takenBy`; `isActive` :270-271);
  - `hunt.ts` :1826 (`occupied`), :1864;
  - `party-space.ts` (`arbitrateSpawn`);
  - `PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :591-597 (**Validar D-4**: "a memo of a unit's failed plan within one beat", uma das otimizações da C10); `docs/OPEN_QUESTIONS.md` :734 no `main` revalidado.
- **Revalidação** em `d4c82a46`: código inalterado.

## 4. O problema no GI atual
- Um mover que falhou refaz a mesma busca nula a cada beat (50 ms de jogo).
- Em corredores e portas estreitas, 92–93% das buscas são essas repetições.
- **Portão D-4:** antes da fatia 5, o GI precisa perfilar a variante de 1000 ms, aplicar as otimizações sem semântica da C10 e medir de novo. Uma delas é "a memo of a unit's failed plan within one beat".

## 5. Solução proposta
Duas versões, da mais simples para a mais ampla:
- **(i) Dentro do beat (a da C10):** guardar, só durante um beat, a falha de um mover para as mesmas metas; descartar no fim do beat. A invalidação é por qualquer mudança dentro do beat.
  - **Não medida pelo laboratório.** INFERÊNCIA: risco menor (vida curta, lista de invalidação pequena), mas o ganho depende de o mesmo mover buscar mais de uma vez no mesmo beat, o que o perfil do D-4 precisa mostrar.
- **(ii) Entre beats (a medida no R&D-02):** a descrita abaixo.

A versão entre beats:
- Pular a busca quando **nada do que ela lê** mudou desde a última falha do mesmo mover para as mesmas metas.
- A versão **precisa** subir em toda mutação de entrada:
  - posição e reserva de qualquer unidade;
  - conjunto vivo, ativo ou caído (`isDowned`, `health > 0`);
  - *spawn* e *despawn*;
  - metas e troca de alvo (P5);
  - sala e mapa.
- Alternativa equivalente: chave por hash dessas entradas.
- A memória é **cache descartável**: nunca persistida, e recalculada igual depois de qualquer fronteira de liquidação.

## 6. Alternativas consideradas
- **Versão só por chegada e partida:** **errada** no GI real; o controle negativo prova.
- **Cache de caminho completo:** muda o rastro; rejeitado (F-02-14).
- **Não fazer nada:** não atende ao D-4, se o perfil apontar buscas repetidas.
- **A versão (i) da C10:** mais simples; recomendada primeiro se o perfil mostrar buscas repetidas no mesmo beat.

## 7. Evidência experimental
- **Ablação** (EXP-02-1, `ba21c2ef…`):
  - ~4,5–16× sobre o heap no corredor e nos esgotos com população sintética;
  - **nenhum ganho ou −15%** em sala aberta.
- **Controle negativo** (`EXP-02-1_memo_negative.json`): com a versão só de movimento, uma morte que libera o corredor fica invisível, e a criatura nunca passa.
- **Controle positivo** (`EXP-02-1_sewers_authored.json`): com a versão completa, o rastro é idêntico também com mortes e *spawns*; nos esgotos autorados, pula 521 de ~830 buscas.

## 8. Benefícios esperados
- **(ii):** só em geometria congestionada.
- **(i):** não medida.
- No conteúdo real atual (esgotos solo, 1–4 ratos), as buscas por execução já são poucas (~830): **o ganho absoluto é pequeno**.

## 9. Complexidade computacional
- **(i):** um mapa por beat, descartado no fim; memória O(movers do beat).
- **(ii):**
- Uma chave por consulta (texto ou hash) e um mapa por run.
- Memória O(movers × conjuntos de metas).

## 10. Compatibilidade com regras LOCKED
Nenhuma regra tocada.

## 11. Determinismo e RNG
- **(i):** exata se invalidada por qualquer mutação dentro do beat; não atravessa beats nem fronteiras de liquidação.
- **(ii):**
- Exata **somente** com a invalidação completa.
- O cache não pode afetar o resultado nem ser serializado.
- A liquidação em k partes recalcula igual.

## 12. Risco de regressão solo e party
- **(i):** BAIXO: vida de um beat e lista de invalidação curta.
- **(ii):** **MÉDIO.** Esquecer uma entrada na versão produz um `null` obsoleto, e uma criatura presa para sempre. É exatamente o defeito que o controle negativo mostra.

## 13. Licença
Ideia genérica de memoização; nada copiado.

## 14. Sistemas afetados e dependências
- `hunt.ts`, `party-hunt.ts`, e todos os pontos que mudam vida, estado caído, *spawn* ou alvo.
- Depende da RIP-0003 só para o ganho combinado.

## 15. Fase ou fatia recomendada
- **Antes da fatia 5**, como parte do portão D-4, **depois** do perfil `--cpu-prof` que o D-4 exige.
- **Recomendação:** começar pela versão (i), a da C10. Passar à (ii) só se a medição seguinte ainda falhar e o perfil mostrar as repetições entre beats.
- Oferta do laboratório: o perfil EXP-02-2 (ver a RIP-0003), não executado.

## 16. Critérios de aceite
- Rastro idêntico em todas as suítes.
- O teste negativo "morte que libera o corredor" passa.
- O cache não aparece em nenhum estado persistido.

## 17. Testes exigidos
- **Controles negativos:** morte; *spawn* que libera e que bloqueia; Main caído e de pé; troca de alvo.
- **Equivalência** com o planejador sem memória.
- As suítes do solo, byte a byte.

## 18. Decisões de PO necessárias
Nenhuma.

## 19. Complexidade de implementação
- S no código; M no risco, porque a lista de invalidação atravessa vários módulos.
- **Necessidade:** a versão (i) é nomeada pelo Validar no D-4; a (ii) só se a (i) não bastar. O ganho em produção não foi medido.

## 20. Resultado da revisão independente
R&D-02 Review HIGH:
- 1ª rodada: invalidação incompleta e ganho exagerado;
- 2ª rodada: ganho requalificado;
- 3ª rodada: READY.

Revisão HIGH do protocolo de handoff: a recomendação anterior de adiar foi retirada, porque ignorava o portão D-4.

## Resultado do EXP-02-2 (2026-12-02 21:41 UTC; revisão 2 às 22:18)
- **VERIFICADO no laboratório:** a versão (i), dentro do beat, tem teto de ganho pequeno.
  - As chamadas idênticas no mesmo beat são 0–23 de ~4.200 por janela de 90 ticks, no máximo 6,1 ms, **≤ 11%** do tempo do `stepToward`.
  - **Recomendação:** não fazer no D-4.
- A versão (ii), entre beats, pouparia 19–52% do tempo, mas segue **adiada** pelo Diretor.
- **Relevância nova (R&D-03):** se o PO aprovar o movimento da RIP-0012, os seguidores ociosos repetem buscas sem caminho a cada beat. A (ii) é um dos desenhos de custo não medidos que o Diretor pode querer reavaliar (RIP-0012, campo 9).

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **Diretor, literal:** "Defer cross-beat caching." Vale para a versão (ii). Retomada: a definir pelo Diretor.
- A versão (i), a da C10, segue candidata ao D-4; o EXP-02-2 diz se ela ataca o custo.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~17:20 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-02-08 no R&D-02 rev. 1 |
| 2026-12-02 20:36 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-02-1 `ba21c2ef…`; `memo_negative`; `sewers_authored` (versão ii) |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY (3ª rodada) |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:27 | (ii) `DEFERRED`; (i) mantida | Diretor (transcrito pelo laboratório) | "Defer cross-beat caching."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
| 2026-12-02 21:41 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | EXP-02-2 (`studies/EXP-02-2_RESULT.md`, `evidence/EXP-02-2/HASHES.txt`) |
| 2026-12-02 22:18 | (mantido) | Laboratório | EXP-02-2 revisão 2, depois da Review HIGH: perfil no offset 90, equivalência solo, conclusões condicionadas |
