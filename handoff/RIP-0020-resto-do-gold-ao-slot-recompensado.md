# RIP-0020 — Decidir para quem vai o resto do Gold quando o slot mais baixo está sem Stamina

| Campo | Valor |
|---|---|
| Status | **`REJECTED`** pelo PO (2026-12-04 01:14 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`): "RIP-0020 is superseded." Mapeamento: "superseded" registrado como `REJECTED`, o único status terminal do protocolo §4 para uma RIP que não segue. Motivo (leitura do laboratório, não texto do PO): a regra 3 do PO ("No individual loot or Gold distribution during hunts") e a regra 8 (elegibilidade coletiva) eliminam a divisão do Gold e, com ela, o resto e o caso de um slot sem Stamina recompensado à parte. Mantida só como registro histórico |
| Prioridade | P3. Afeta só parties com um membro sem Stamina e com Gold por abate pequeno perto de n. Party sem partida (T8 HOLD) |
| Natureza | VERIFICADO (a regra, `goldShares` e as medidas); INFERÊNCIA (que o efeito some com G ≫ n; que o total da conta não muda sem Stamina esgotada e sem queda, porque o Bank é compartilhado) |
| Revalidada em | main `ed317a8b` (2026-12-03 23:53 UTC) e PR #143 head `e418e549` (aberto) |

## 1. Identificador
RIP-0020

## 2. Achados de origem
F-08-10; R-08-6.

## 3. Fontes e commits exatos
- **Regras.** No main `ed317a8b`:
  - `DECISIONS.md` :929-931 (`LOCKED` 2026-09-28): o Gold é dividido igualmente, com "the remainder to the lowest slot".
  - :954-956 (regra D, `APPROVED` 2026-10-09): a parte de Gold do ator esgotado continua sem dono.
  - `PHASE_4_SPEC.md` :1412-1414 e :1440-1442 ("Stamina filters after the split", `ADR-014`, I14).
  - PO-Q4, `DECISIONS.md` :666-667: cada personagem tem seu próprio Gold Pouch, e o Bank é da Game Account.
- **Código e testes.** No PR #143 `e418e549`:
  - `party-rewards.ts` (`goldShares`: o resto vai para `i === 0`, o menor recipient; `settlePartyRewards` soma só as partes recompensadas);
  - `PHASE_4_R4_DESIGN_PROPOSAL.md` §6.2 :383-386: o resto vai para o recipient do slot mais baixo "and stays unrewarded if that recipient is at zero Stamina" — decisão explícita do design;
  - `run.ts` :2389-2397 e design §5.4: sem 7 bênçãos, o caído perde o Gold Pouch;
  - `tests/unit/phase-4-r4-party-rewards.test.ts` :83 (PXP3: "a zero-Stamina recipient share, remainder included, is not redistributed and still counts in n").

## 4. O problema no GI atual
- **Concentração (V).** Com o Gold do rato (1–4 por abate), o resto é quase todo o Gold quando n se aproxima de G. O slot 0 recebe:

  | Party | Parte do slot 0 | Parte dos outros slots |
  |---|---|---|
  | n2 | 60% | 40% |
  | n3 | 60% | 20% cada |
  | n4 | **70%** | 10% cada |

  A teoria bate com o medido no EXP-08-1.
- **Perda (V).** Se o slot 0 fica sem Stamina, as três regras aprovadas juntas fazem a party perder uma fração do Gold maior que a parte do membro esgotado. Com o slot 0 esgotado aos 20 min de 1 h:

  | Party | Gold perdido | Se fosse proporcional |
  |---|---|---|
  | n2 | 39,6% | 33% |
  | n3 | 41,0% | 22% |
  | n4 | **50,2%** | 17% |

- O Main costuma ficar no slot 0, como Frontline, e é o personagem que mais caça e mais gasta Stamina (I).
- **O mesmo slot é o que mais cai.** Sem 7 bênçãos, o caído perde o Gold Pouch, e o resto concentra nele 58–70% do Gold. Em n2 ×1, com o Knight caindo em 8/10 corridas, a party retém 2473 de 4586 Gold por corrida (V no modelo, `retention.tsv`).
- O efeito é previsto pelo texto do design (§6.2 :385-386), mas a sua magnitude com Gold pequeno não está escrita em lugar nenhum (I).

## 5. Solução proposta (pergunta ao PO)
Ver o campo 18. A opção recomendada, (b), muda só **quem recebe o resto**:
- o resto vai para o slot mais baixo entre os recipients **recompensados** naquele abate;
- se nenhum foi recompensado, fica sem dono como hoje.

O `floor(G/n)` de cada um e o `n` (que conta o esgotado) continuam iguais. A parte inteira do esgotado continua sem dono. Nada mais é redistribuído.

## 6. Alternativas consideradas
- **(a) Manter:** é coerente com o texto `LOCKED`, mas a perda depende do assento e é desproporcional quando o G é pequeno.
- **(b) Resto ao slot mais baixo recompensado:** muda pouco. A soma continua sendo G menos as partes inteiras sem dono, e o solo não muda.
- **(c) Redistribuir a parte inteira do esgotado:** contraria "not redistributed" (I14) e a regra D; não recomendada.
- **(d) Resto em rodízio ou por sorteio:** acrescenta estado ou sorteio a mais; rejeitada.

## 7. Evidência experimental
EXP-08-1, `evidence/EXP-08-1/`: `gold-nodown.tsv` (parte do Gold por slot nas corridas sem queda, `6bb0a228…df2e`), `stamina.tsv` (Gold sem dono com o slot 0 esgotado, `6235ae75…338b`), `retention.tsv` (`e3f11979…571b`); conservação de Gold em 1760/1760; recorte determinístico `grid-det.json` sha256 `54bd4f0f…c1ff`.

## 8. Benefícios esperados
Cálculo (I), não rodada, com G uniforme em 1..4 e o slot 0 esgotado nos últimos 2/3 dos abates, na mesma base teórica antes e depois:

| Party | Hoje (teoria; medido) | Com (b) (teoria) | Só a parte igual |
|---|---|---|---|
| n2 | 40,0% (39,6%) | 26,7% | 33% |
| n3 | 40,0% (41,0%) | 13,3% | 22% |
| n4 | 46,7% (50,2%) | 6,7% | 17% |

O medido difere da teoria porque a fração do Gold depois dos 20 min não é exatamente 2/3 (71,3% em n4, ponderada por Gold, `killfrac.tsv` `fa0cce29…ed9c`). Com (b) a perda fica **abaixo** da parte igual, porque o resto passa a ir para os ativos. (b) não muda a perda por queda sem bênção.

## 9. Complexidade computacional
Nenhuma relevante: uma escolha de índice por abate.

## 10. Compatibilidade com regras LOCKED
**(b) muda a leitura de uma regra `LOCKED`** ("the remainder to the lowest slot", :930), reverte a leitura explícita do design §6.2 :385-386 ("stays unrewarded if that recipient is at zero Stamina") e muda um teste PXP3 que fixa "remainder included". Por isso é decisão do PO. Mantém intactos:
- a regra D;
- I14 para as partes inteiras;
- a ordem de slot;
- a conservação (Gold postado + sem dono = G).

## 11. Determinismo e RNG
Sem sorteio novo. O resultado é determinístico pelo portão de cada membro.

## 12. Risco de regressão solo e party
- **Solo:** nenhum (n = 1, o resto é 0).
- **Party:** muda só quem recebe o resto quando o slot mais baixo não é recompensado. A fatia ainda não tem chamador de produção (C5).

## 13. Licença
Nada externo.

## 14. Sistemas afetados e dependências
`party-rewards.ts` (`goldShares` ou `settlePartyRewards`), o teste PXP3, `DECISIONS.md` e SPEC §9.7, no caso de (b). Independe das RIP-0018/0019/0021.

## 15. Fase ou fatia recomendada
Fase 4 R4, antes de a liquidação de party ter chamador (a fatia de ligação). Com (a), nada a fazer.

## 16. Critérios de aceite
Com (b):
- slot 0 esgotado e G = 3 em n = 4: o resto vai para o slot 1 e o slot 0 recebe 0;
- nenhum recompensado: tudo sem dono;
- solo inalterado;
- conservação.

## 17. Testes exigidos
- **Positivos:** os do §16.
- **Negativo:** a parte inteira do esgotado continua sem dono.
- **Solo:** igual.
- **Conservação:** como propriedade.

## 18. Decisões de PO necessárias
**18.1 — Quando o slot mais baixo de um abate está sem Stamina, para onde vai o resto do Gold desse abate?**
- (a) Para ele, como hoje: o resto se perde junto com a parte dele.
- (b) Para o slot mais baixo entre os que foram recompensados no abate. As partes inteiras do esgotado continuam sem dono.
- (c) Redistribuir também a parte inteira do esgotado (contraria a regra D e I14).

**Recomendação do laboratório: (b).** É a menor mudança que torna a perda independente do assento e no máximo proporcional à parte do membro esgotado (abaixo dela quando G é pequeno, campo 8). Tem efeito forte com o Gold de Rookgaard e desprezível com G ≫ n.

## 19. Complexidade de implementação
S. Necessidade (AGENTS.md §12): só se o PO escolher (b). Uma linha de regra e um ajuste no PXP3.

## 20. Resultado da revisão independente
**Superada (R&D-09):** o contrato revisado do PO tornou a pergunta 18.1 sem objeto. O achado F-08-10 fica como histórico (estudo `studies/RD-09_SHARED_PARTY_LOOT.md` §6).

Review HIGH (`ccgs-code-reviewer`) do R&D-08: rodada 1 CHANGES_REQUIRED (5 MAJOR: penalidade de queda não modelada; valores por corrida rotulados por hora; "trocável" chamado de teto; compatibilidade da RIP-0021 (b) com o LOCKED afirmada como fato; viabilidade técnica da (b) subestimada; mais 10 MINOR/NIT), corrigidos; rodada 2 CHANGES_REQUIRED (3 sha abreviados errados, uma frase "teto" restante, fração sem arquivo, NITs), corrigidos; rodada 3 **READY**. NECESSARY_CODE: PASS. Pendências: nenhuma do laboratório.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 23:58 | `DISCOVERED` | Laboratório | F-08-10 |
| 2026-12-03 23:58 | `RESEARCHED` | Laboratório | `DECISIONS.md` :929-956, SPEC :1412-1442, `goldShares`, PXP3 |
| 2026-12-03 23:58 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-08-1 (`gold-pooled.tsv`, `stamina.tsv`) |
| 2026-12-04 00:18 | `REVIEWED` | Review HIGH (rodada 3 READY) | campo 20 |
| 2026-12-04 00:20 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-08) | `studies/RD-08_REPORT.md` |
| 2026-12-04 01:14 | `REJECTED` | PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`) | Texto literal: "RIP-0020 is superseded." (regras 3 e 8 do mesmo contrato) |
| 2026-12-04 02:11 | `REJECTED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`: "RIP-0020: SUPERSEDED." Confirma a decisão do PO de 01:14; o protocolo não tem status "SUPERSEDED", e o registro continua `REJECTED` |
