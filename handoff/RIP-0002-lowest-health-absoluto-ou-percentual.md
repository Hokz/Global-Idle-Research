# RIP-0002 — Fixar se `LOWEST_HEALTH_IN_REACH` usa HP absoluto ou percentual

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` — **decisão de produto do PO registrada: percentual** (contrária à recomendação fraca do laboratório); falta a validação técnica para R5 e a aprovação técnica do Diretor |
| Prioridade | P1 — grupo 1 do protocolo §6 (pode ser decidida junto da RIP-0001, antes do GO da 3d-β) |
| Natureza | VERIFICADO (a ambiguidade); o experimento não decide |
| Revalidada em | **`ea111dbd`** (main do GI, fatia 3d-β; R&D-05, 2026-12-03 ~02:42 UTC); antes `d4c82a46` |

## 1. Identificador
RIP-0002

## 2. Achados de origem
F-01-04, R-01-2.

## 3. Fontes e commits exatos
- **GI snapshot `112a753f`:**
  - `PHASE_4_SPEC.md` §11.5 :1662: "the reachable creature with the lowest health; ties to the lower index". O mesmo parágrafo fala em "`p %` of its maximum health" **só** para `LEAVE_BELOW` (:1663-1664);
  - `PHASE_4_SPEC.md` :2751, TAC12: "`LOWEST_HEALTH_IN_REACH` picks by health, ties to the lower index";
  - `tests/integration/phase-4-tactics.test.ts` :434: o valor é só nomeado;
  - `party-targeting.ts:241`: a estratégia `health` da **criatura** já compara `actor.health`, HP absoluto;
  - `tactics.ts:23` (a política é de R5, ainda não implementada).
- **Canary S7 `f6b81a85`:** `monster.cpp:999-1019`. A estratégia de vida da criatura compara HP **absoluto**; lido e parafraseado.
- **Revalidação** em `d4c82a46`: só documentação mudou, sem efeito no código citado (ver RIP-0001, campo 3).

## 4. O problema no GI atual
- A política aprovada "menor vida ao alcance" não diz se a comparação é por HP absoluto ou por percentual. As duas leituras escolhem alvos diferentes sempre que as criaturas têm HP máximo diferente.
- O texto literal ("lowest health") e o uso de "% of maximum" só em `LEAVE_BELOW` favorecem a leitura absoluta. É **INFERÊNCIA** de texto, não decisão; o PO pode querer o percentual.

## 5. Solução proposta
O PO escolhe "absoluto" ou "percentual", e o texto de §11.5 passa a dizer qual. O empate continua pelo índice da criatura, como no resto do GI.

## 6. Alternativas consideradas
- **Absoluto:** coerente com o texto literal de §11.5/TAC12, com o Canary e com a estratégia `health` da criatura no GI (`party-targeting.ts:241`).
- **Percentual:** foca a criatura "mais perto de morrer" em proporção.
- **Não definir:** rejeitado, porque deixa a política sem contrato.

## 7. Evidência experimental
EXP-01-1 revisão 2, braços A e A2, sha `76dd22ae…`. O resultado **inverte** conforme o dano acompanha ou não o HP máximo. **O experimento não decide.** Sintético.

## 8. Benefícios esperados
Remove a ambiguidade de uma política aprovada. Nenhum ganho de jogo medido.

## 9. Complexidade computacional
O(n) por chamada nas duas leituras. O percentual faz uma divisão (ou multiplicação cruzada) por candidato.

## 10. Compatibilidade com regras LOCKED
Não toca regra `LOCKED`.

## 11. Determinismo e RNG
- Não sorteia.
- **Percentual: usar comparação inteira por multiplicação cruzada** (`hpA·maxB < hpB·maxA`), nunca ponto flutuante, para manter o resultado portável.

## 12. Risco de regressão solo e party
Nulo até R5, porque a política não existe ainda. Depois da fatia 5, mudar a leitura é mudança não exata (ver a RIP-0009).

## 13. Licença
Canary (GPL-2.0) só lido e parafraseado. Nada copiado.

## 14. Sistemas afetados e dependências
`tactics.ts`; `PHASE_4_SPEC.md` §11.5. Sem dependência de outras RIPs.

## 15. Fase ou fatia recomendada
- **Decisão:** antes de R5. Pode ser tomada junto da RIP-0001, na reconciliação C11 da 3d-β.
- **Implementação:** R5.
- É recomendação.

## 16. Critérios de aceite
- O §11.5 diz "absoluto" ou "percentual".
- TAC12 passa pela leitura escolhida.
- Um teste com duas criaturas de HP máximo diferente mostra a escolha correta.
- O empate é resolvido pelo índice.

## 17. Testes exigidos
- **TAC12** (`PHASE_4_SPEC.md:2751`), hoje só nomeado em `phase-4-tactics.test.ts:434`.
- Positivo com HP máximo diferente.
- Empate pelo índice.
- No caso percentual, um teste de não usar ponto flutuante (valores que divergem em `float`).

## 18. Decisões de PO necessárias
- **Pergunta:** "lowest health" é HP absoluto ou percentual?
- **Recomendação do laboratório (fraca):** absoluto, pelo texto literal de §11.5/TAC12 e por coerência com o Canary e com a estratégia `health` da criatura no GI. O experimento não decide.

## 19. Complexidade de implementação
S. Necessidade: fecha o contrato de uma política aprovada.

## 20. Resultado da revisão independente
- R&D-01 Review HIGH resolvida (ver RIP-0001).
- O Diretor aceitou o R&D-01 em 2026-12-02 16:06 UTC e registrou F-01-04 como pendente de decisão do PO **e validação técnica**. Por isso o status é `PENDING_DIRECTOR_APPROVAL`.
- Revisão HIGH do protocolo de handoff (ver o índice).

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **PO, literal:** "LOWEST_HEALTH_IN_REACH: remaining HP percentage, not absolute HP." A recomendação do laboratório (absoluto) **não foi seguida**; vale a do PO.
- **PO, literal:** "Validate technical feasibility and deterministic execution for R5."
- **Diretor:** nada específico; vale a condição geral de validação técnica (ver RIP-0001).
- **Consequência para o texto do GI:** §11.5 (:1662) e TAC12 (:2751) dizem "lowest health"; quem transcrever a decisão precisa trocar para "lowest remaining health percentage". É mudança de documentação de produto (`AGENTS.md` §4), a cargo do Diretor.

**Validação técnica do laboratório para R5 (leitura do snapshot `112a753f`):**
- `TargetCandidate` só tem `health` (`tactics.ts:262-264`), e `HuntCreatureState` não guarda o HP máximo (`hunt.ts:119-131`). O máximo vem do perfil de conteúdo (`profile.maxHealth`, `party-hunt.ts:869`). A política precisa receber o máximo por candidato. VERIFICADO.
- **Comparação inteira:** `hpA·maxB < hpB·maxA`, nunca ponto flutuante. Com HP máximo abaixo de ~9,4·10⁷ os produtos ficam abaixo de 2⁵³ e são exatos em JavaScript. INFERÊNCIA sobre o conteúdo; um teste deve fixar o teto.
- **Empate** (percentuais iguais, inclusive frações equivalentes como 1/2 e 2/4): pelo índice menor, como TAC12 já diz.
- **Determinismo:** sem sorteio, sem estado. **Viável.**

## Revalidação no main `ea111dbd` (fatia 3d-β) — R&D-05, 2026-12-03
Pedida pelo Diretor às 02:31 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`): "Revalidate RIP-0001 and RIP-0002 against the integrated 3d-beta engine, preserving approved PO decisions."
- **O que mudou** (`compare/d4c82a46...ea111dbd`, 5 commits): `hunt.ts`, `kit.ts`, `party-hunt.ts`, `party-targeting.ts`, três arquivos de teste, `scripts/count-matrix.mjs` e as notas novas `PHASE_4_R4_SLICE3DB_IMPLEMENTATION_NOTES.md`. VERIFICADO.
- **O que esta RIP cita e não mudou:** `tactics.ts` (o valor ainda não existe: `TARGET_POLICIES` só tem `FIRST_IN_REACH`, :24; `TargetCandidate` só tem `health`, :262-264; `selectTarget`, :274) e `PHASE_4_SPEC.md` (mesmo blob `21d7d2ea` em `112a753f` e `ea111dbd`: §11.5 :1662 e TAC12 :2751 ainda dizem "lowest health"). A estratégia `health` da **criatura** (`party-targeting.ts:241`) segue em HP absoluto; é outra regra (PO-Q5) e não muda com esta RIP. VERIFICADO.
- **Precedente no próprio GI:** `lowestHealthAlly` (`kit.ts:449`; já existia em `112a753f` com o mesmo código — a 3d-β a tornou alcançável na party e corrigiu o comentário, notas :35), a escolha do aliado do Healing Spell: percentual por **multiplicação cruzada inteira**, empate para o primeiro na ordem dos slots, sem sorteio. É exatamente a forma de comparação que a decisão do PO pede para `LOWEST_HEALTH_IN_REACH`. A política de R5 pode seguir a mesma forma (não a mesma função: o domínio é outro, criaturas e sem limiar). INFERÊNCIA de implementação.
- **Correção da validação técnica de 21:40 UTC:** ela dizia que o HP máximo da criatura vem de `profile.maxHealth` (`party-hunt.ts:869` no snapshot). **Errado:** aquela linha é o HP máximo do **ator** ao sentar (hoje `party-hunt.ts:958`). O HP máximo da criatura vem do plano: `CreatureStats.maxHealth` (`hunt.ts:77`), o valor com que ela nasce (`hunt.ts:1252`), lido por `span.plan.creatures[creature.key].maxHealth`. `HuntCreatureState` (`hunt.ts:119`) continua sem o máximo. Conclusão inalterada: a política precisa receber o máximo por candidato, agora pela fonte certa. VERIFICADO.
- **Determinismo:** a 3d-β não muda a ordem nem o número de sorteios da seleção de alvo do ator (notas da 3d-β §4). A política continua sem sorteio e sem estado. **Viável**, como antes.
- **Decisão do PO preservada:** percentual. **Status mantido** (`PENDING_DIRECTOR_APPROVAL`): falta a aprovação técnica do Diretor e a transcrição da decisão no texto do GI (§11.5 e TAC12), que é do Diretor.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~15:40 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-01-04 no R&D-01 (`RESEARCH_LOG.md` 15:40) |
| 2026-12-02 ~16:00 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-01-1 rev. 2, braços A e A2, `76dd22ae…` (o resultado não decide) |
| 2026-12-02 16:06 | `REVIEWED` | Laboratório | R&D-01 Review HIGH resolvida; fase aceita pelo Diretor |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:27 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório, transcrevendo | Decisão do PO: percentual; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
| 2026-12-02 ~21:40 | — | Laboratório | Validação técnica para R5 entregue (acima) |
| 2026-12-03 ~02:42 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Revalidada em `ea111dbd` (R&D-05): sem mudança de semântica; precedente `lowestHealthAlly`; corrigida a fonte do HP máximo da criatura |
| 2026-12-03 03:21 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Seção R&D-05 revisada pela Review HIGH (READY na rodada 2); entrega `R&D-05_REVIEW_READY` |
