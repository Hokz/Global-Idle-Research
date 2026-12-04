# RIP-0019 — Ler o estado das Loot Pouches uma vez por liquidação de party

| Campo | Valor |
|---|---|
| Status | **`REJECTED`** pelo Diretor (2026-12-04 02:11 UTC, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`). Texto literal e motivo: "RIP-0019: REJECTED for current implementation; reconsider only with measured evidence." Condição de retomada, do mesmo texto: "reconsider only with measured evidence" (a leitura do laboratório é que a evidência que falta é o custo no banco do GI) |
| Prioridade | P3. Ganho de desempenho só em regime de bolsas cheias. Party sem partida (T8 HOLD) |
| Natureza | VERIFICADO: tentativas por queda no modelo; código de `placeInPouch` e da testemunha; travas do design §5.3. INFERÊNCIA: número de consultas por tentativa e custo agregado. HIPÓTESE: que o ganho seja relevante no banco real |
| Revalidada em | main `ed317a8b` (2026-12-03 23:53 UTC) e PR #143 head `e418e549` (aberto) |

## 1. Identificador
RIP-0019

## 2. Achados de origem
F-08-12; R-08-5.

## 3. Fontes e commits exatos
- **PR #143 `e418e549`:**
  - `items/move.ts` :459-540 (`placeInPouch`);
  - `items/custody.ts` :221-236 (`carried`, `weightOf`), :418-430 (`assertCapacity`), :531-560 (`freeSpacesIn`);
  - `platform/runtime-witness/verify.ts` :50-80 (`assertCarriedWrite`);
  - `identity/game-account.ts` :126-138 (guarda de congelamento);
  - `platform/transaction/index.ts` :98-108 (`lockCharactersInOrder`);
  - `party-rewards.ts` (`placeDrop`).
- **Design** `PHASE_4_R4_DESIGN_PROPOSAL.md` §5.3: a liquidação trava todos os participantes antes de tudo.

## 4. O problema no GI atual
> **R&D-09:** este campo descreve o contrato **anterior** (bolsas por membro). Pelo contrato revisado do PO, o problema não existe; a leitura única do estado por liquidação continua uma boa prática, mas com uma tentativa por queda o ganho medido aqui some.

- **Custo por tentativa (I, leitura estática).** `placeDrop` chama `place` por candidato e por queda. No caminho de party, cada chamada a `placeInPouch` refaz cerca de 8 idas ao banco antes de concluir `no-space`, e cerca de 9 antes de `over-capacity`:

  | Passo | Idas ao banco |
  |---|---|
  | guarda de congelamento | 1 |
  | testemunha de runtime | cerca de 4 |
  | trava da bolsa | 1 |
  | contagem de espaços | 1 |
  | leitura dos itens carregados | 1 |
  | Capacity (lê os itens de novo) | +1 |

- **Volume (V, modelo).** Com as bolsas saturadas, cada queda tenta todos os candidatos: 3,86 tentativas por queda numa party de 4 com `synA`, e 3,24 só com queijo.
- **Agregado (I).** Isso dá cerca de 35 idas ao banco por queda e 54 mil por caçada-hora só para concluir `loot-skipped`. Com mil caçadas simultâneas, cerca de 15 mil consultas por segundo nesse regime.
- **O que não muda entre tentativas.** O estado lido não muda entre as tentativas de uma liquidação, exceto pelas escritas da própria liquidação. Todos os participantes já estão travados desde o início (§5.3).

## 5. Solução proposta
Na ligação da fatia de party, a liquidação:
1. lê uma vez por participante as linhas da Loot Pouch e a carga atual, depois das guardas e da testemunha, que continuam sendo verificadas pelo menos uma vez por participante e por transação;
2. planeja cada queda **em memória**, com as mesmas funções (`placeQuantity`/`planPlacement`, peso × quantidade, `capacityFor`), atualizando o plano a cada colocação;
3. escreve só as colocações.

O desfecho deve ser idêntico ao de chamar `placeInPouch` por tentativa. O laboratório usou exatamente esse planejador em memória no EXP-08-1.

**O que fica com o Diretor e o Validar:**
- se as guardas de congelamento e de testemunha podem ser feitas uma vez por participante e por transação, e não por escrita: é uma questão de segurança e persistência;
- como a carga muda no meio da liquidação por consumo de poções (RE0, ordem do tick).

## 6. Alternativas consideradas
- **Manter como está:** correto e simples; o custo só aparece com as bolsas cheias. É uma opção válida se o banco real mostrar custo baixo.
- **Encurtar o fall-through quando todos estão cheios:** é a mesma ideia, mais estreita, e depende de saber o estado. Cabe dentro desta proposta.
- **Cache entre liquidações:** rejeitada. Quebra o "estado durável" (PTY10) e a leitura sob trava.

## 7. Evidência experimental
- EXP-08-1 `v0.tsv` (coluna `tentativas/queda`) e `bench.json`: o motor custa 0,6 s de relógio por caçada-hora; o planejador em memória do laboratório, 48 µs por queda.
- **Não há medição no banco**: o laboratório não tem o banco do GI.
- Por isso o status fica em `RESEARCHED`, e não `EXPERIMENTALLY_VALIDATED`.

## 8. Benefícios esperados
- **Estimado (I):** de cerca de 8–9 × n idas ao banco por queda para algo perto de zero leituras por queda, mais n leituras por liquidação, quando as bolsas estão cheias.
- **Sem medição real:** o primeiro passo é medir no banco da fatia.

## 9. Complexidade computacional
O planejamento em memória custa O(candidatos × linhas da bolsa) por queda, com no máximo 20 linhas por bolsa. Os acessos ao banco caem de O(quedas × candidatos) para O(participantes) por liquidação.

## 10. Compatibilidade com regras LOCKED
Nenhuma regra de jogo muda: a ordem de slot, o fall-through, o tudo-ou-nada, o motivo do skip e a Capacity continuam iguais. A semântica das guardas (PRE-4 §5.5, RE1 §3.6) **não** pode enfraquecer: cabe ao Diretor e ao Validar.

## 11. Determinismo e RNG
Sem efeito. A identidade continua sendo sorteada por `placeDrop` (D1) e o desfecho deve ser idêntico.

## 12. Risco de regressão solo e party
- **MÉDIO.** Um planejador paralelo pode divergir de `placeInPouch`, e AGENTS.md §12 proíbe duplicar a regra de negócio.
- **Mitigação:** um único planejador compartilhado, usado pelos dois caminhos, mais os testes da RIP-0018.
- **O solo** pode continuar como está.

## 13. Licença
Nada externo.

## 14. Sistemas afetados e dependências
`items` (colocação) e `hunt` (liquidação de party). Depende da fatia de ligação (pendente da decisão C1) e da RIP-0018, cujos testes protegem a equivalência.

## 15. Fase ou fatia recomendada
Fase 4 R4, na fatia de ligação ou na seguinte, **só depois** de medir no banco real.

## 16. Critérios de aceite
- **Igualdade:** desfecho idêntico ao caminho por tentativa em fixtures de bolsas cheias, parcialmente cheias e vazias, com n de 1 a 4.
- **Medição antes e depois:** idas ao banco por queda e latência da liquidação no regime saturado.
- **Guardas:** testemunha e congelamento continuam recusando nos mesmos casos.

## 17. Testes exigidos
- Equivalência por propriedade entre o planejador e `placeInPouch`.
- **Negativo:** um participante congelado ou fora da testemunha ainda é recusado.
- Contagem de consultas antes e depois.

## 18. Decisões de PO necessárias
Nenhuma (técnica e de segurança, para o Diretor e o Validar).

## 19. Complexidade de implementação
M. Necessidade (AGENTS.md §12): justificar só com a medição no banco (critério 16). Sem medição, a alternativa "manter" vence.

## 20. Resultado da revisão independente
Review HIGH (`ccgs-code-reviewer`) do R&D-09: rodada 1 CHANGES_REQUIRED (4 MAJOR: regras inventadas na RIP-0021; portão coletivo no motor omitido; métrica do excedente mal atribuída; índice sem os achados que não viraram RIP; mais 13 MINOR), corrigidos; rodada 2 **READY** (3 MINOR e 3 NIT de texto, corrigidos antes da entrega). NECESSARY_CODE: PASS. Pendência: a decisão do Diretor sobre a recomendação `REJECTED`.

Review HIGH (`ccgs-code-reviewer`) do R&D-08: rodada 1 CHANGES_REQUIRED (5 MAJOR: penalidade de queda não modelada; valores por corrida rotulados por hora; "trocável" chamado de teto; compatibilidade da RIP-0021 (b) com o LOCKED afirmada como fato; viabilidade técnica da (b) subestimada; mais 10 MINOR/NIT), corrigidos; rodada 2 CHANGES_REQUIRED (3 sha abreviados errados, uma frase "teto" restante, fração sem arquivo, NITs), corrigidos; rodada 3 **READY**. NECESSARY_CODE: PASS. Pendência: medir no banco antes de qualquer implementação.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 23:58 | `DISCOVERED` | Laboratório | F-08-12 |
| 2026-12-03 23:58 | `RESEARCHED` | Laboratório | leitura de `move.ts`, `custody.ts`, `verify.ts`, design §5.3; tentativas por queda no EXP-08-1 |
| 2026-12-04 00:18 | `EXPERIMENTALLY_VALIDATED` (pulado) | Laboratório | Sem experimento possível no laboratório: o custo é de banco, e o banco do GI não existe aqui (fatia de ligação pendente da decisão C1). O planejador em memória do EXP-08-1 dá o desfecho idêntico no modelo; o ganho fica como critério 16 |
| 2026-12-04 00:18 | `REVIEWED` | Review HIGH (rodada 3 READY) | campo 20 |
| 2026-12-04 00:20 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-08) | `studies/RD-08_REPORT.md` |
| 2026-12-04 01:20 | `RESEARCHED` | Laboratório | A semântica mudou pelas decisões do PO (ids `…NFwDRxvL28x94sdDftGLD9`, `…6oJAMo6N5UvASqT1PWi1Bv`): sem fall-through entre bolsas. Recomendação ao Diretor: `REJECTED` |
| 2026-12-04 02:00 | `EXPERIMENTALLY_VALIDATED` (pulado) | Laboratório | A recomendação é rejeitar: não há proposta a validar no contrato revisado |
| 2026-12-04 02:00 | `REVIEWED` | Review HIGH (rodada 2 READY) | campo 20 |
| 2026-12-04 02:05 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-09) | `studies/RD-09_REPORT.md`; recomendação `REJECTED` |
| 2026-12-04 02:11 | **`REJECTED`** | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`: "RIP-0019: REJECTED for current implementation; reconsider only with measured evidence." |
| 2026-12-04 02:16 | Correção de registro (laboratório) | Laboratório | **Erro de horário.** As linhas de 2026-12-04 a partir de "01:50" usaram horas estimadas, não o relógio. Pelas mensagens da thread (hora do servidor), o correto é: 01:50 → ~01:40 (correções da rodada 1); 02:00 e 02:05 → 01:45 (rodada 2 READY e entrega, mensagem de 01:45:57); 02:20 e 02:25 → ~02:00 (regras finais de capacidade e revalidação); 02:33 e 02:35 → 02:04 (rodada 4 READY e reentrega, mensagem de 02:04:55). A ordem das transições não muda; as linhas acima ficam como estavam (histórico só cresce) |
| 2026-12-04 13:09 | `REJECTED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`: "RIP-0019: remains rejected for current implementation pending measured bottleneck." Leitura (I) do laboratório: a medida 1 da RIP-0022 seria a evidência que poderia reabri-la. Registrado às 13:10 |
