# RIP-0009 — Estender ao movimento a regra de "modelo versionado" da condição 2 do slice 3c

| Campo | Valor |
|---|---|
| Status | `APPROVED` — pelo Diretor, 2026-12-02 21:27 UTC (sem decisão de produto pendente) |
| Prioridade | P1 — grupo 1 do protocolo §6: precisa estar decidida antes da fatia 5 (primeira corrida de party armazenada) |
| Natureza | **INFERÊNCIA** do laboratório (F-02-15), apoiada em fatos VERIFICADOS do GI |
| Revalidada em | `d4c82a46` (main do GI, 2026-12-02 ~21:00 UTC) |

## 1. Identificador
RIP-0009

## 2. Achados de origem
F-02-15, R-02-8.

## 3. Fontes e commits exatos
- **GI snapshot `112a753f`:**
  - `PHASE_4_R4_SLICE3C_DESIGN.md` :158-160 (condição 2): depois da primeira corrida de party armazenada (fatia 5), "any change to the draw contract (Q1, Q7) or the timer (Q2) needs a versioned combat model, never an in-place edit". **Não cita movimento.**
  - `PHASE_3_5_IMPLEMENTATION_NOTES.md` :182: "a settlement is a pure function of durable state".
  - `hunt.ts` :1826 (`occupied`), :1864 e `party-hunt.ts` :277-291: o solo VERIFIED e a party usam o mesmo `stepToward`.
  - `PHASE_4_R4_DESIGN_PROPOSAL.md` :80-83: PTY9 (o golden do solo) e PTY10 (invariância de partição), ainda não registrados como casos.
- **Revalidação** em `d4c82a46`: nenhum desses arquivos mudou.

## 4. O problema no GI atual
- **Fato:** a liquidação do solo é função pura do estado durável, e o planejador é o mesmo do solo e da party.
- **Inferência:** uma mudança **não exata** no movimento (peso de tile ocupado, cache de caminho, teto diferente, linha de visão) muda o resultado de uma corrida do solo **já em voo**, quando ela for liquidada depois do deploy. Depois da fatia 5, muda também replays e a liquidação em k partes de party.
- A condição 2 do slice 3c protege os sorteios e o timer, mas não o movimento. Nenhuma regra escrita protege o movimento hoje.
- "Antes da fatia 5" **não** é uma janela livre para mudanças de movimento: o solo VERIFIED já tem corridas em voo.

## 5. Solução proposta
Registrar, no documento dono que o Diretor indicar, uma regra de processo:
- **Mudança não exata no movimento:** exige modelo de movimento versionado e gravado na corrida, ou uma janela sem corridas em voo.
- **Mudança exata no movimento** (RIP-0003, RIP-0004, RIP-0005, RIP-0010): exige prova byte a byte pelas suítes que já existem (campo 17).
- A regra cobre o solo VERIFIED desde já, e a party a partir da fatia 5.

## 6. Alternativas consideradas
- **Não registrar:** a regra fica implícita e depende de cada revisor lembrar dela.
- **Estender a condição 2 do slice 3c** (texto do R4) em vez de um documento geral: mais simples, mas o solo não é do R4.
- **Proibir mudanças não exatas:** desnecessário; versionar resolve.

## 7. Evidência experimental
Não se aplica: é regra de processo derivada de leitura. O EXP-02-1 parte B mostra que trocar bloqueio por peso muda o rastro (`ba21c2ef…`), o que confirma que tais mudanças **não** são exatas.

## 8. Benefícios esperados
Evita que uma "otimização" mude, sem aviso, o resultado de corridas em voo ou de replays.

## 9. Complexidade computacional
Não se aplica.

## 10. Compatibilidade com regras LOCKED
Nenhuma regra `LOCKED` muda. A regra de trilha e as fórmulas continuam como estão.

## 11. Determinismo e RNG
É o objeto da RIP: preservar o determinismo da liquidação e dos replays diante de mudanças de movimento.

## 12. Risco de regressão solo e party
Nulo: é registro de processo. Sem ele, o risco é das outras RIPs não exatas (RIP-0006, peso, teto).

## 13. Licença
Não se aplica.

## 14. Sistemas afetados e dependências
- Documento dono a indicar pelo Diretor: por exemplo `docs/CI_VALIDATION_POLICY.md`, `docs/architecture/` ou a condição 2 do slice 3c.
- Afeta como a RIP-0006 (e qualquer mudança não exata futura) seria implementada.

## 15. Fase ou fatia recomendada
Uma correção de documentação **antes da fatia 5**. Por ser documento de processo, pode exigir rota de governança (tier H, `AGENTS.md` §6) se o Diretor a puser numa política.

## 16. Critérios de aceite
- O documento dono diz quando uma mudança de movimento é exata, o que prova a exatidão e o que exige a não exata.
- A regra cita o solo VERIFIED.

## 17. Testes exigidos
- Nenhum novo para o registro.
- A regra nomeia as suítes de prova: PTH13–PTH15 (`tests/unit/space.test.ts`), `movement-fidelity`, o golden de `hunt-simulation`, `phase-4-r4-k1-solo-equivalence`, e PTY9/PTY10 quando forem registrados.

## 18. Decisões de PO necessárias
Nenhuma. É processo técnico do Diretor. Se o Diretor quiser que a regra mude o que o jogador vê (por exemplo, encerrar corridas em voo para abrir uma janela), isso vira pergunta ao PO.

## 19. Complexidade de implementação
S (texto). Necessidade: fecha uma lacuna de processo antes da primeira corrida de party armazenada.

## 20. Resultado da revisão independente
- R&D-02 Review HIGH: READY; F-02-15 classificado como inferência (I).
- Revisão HIGH do protocolo de handoff: R-02-8 deixou de ser regra embutida no protocolo e virou esta proposta.

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **Diretor, literal:** "RIP-0009: accept the versioned movement model requirement for non-exact changes."
- O documento dono ainda não foi indicado. Próximo passo é do Diretor: `SCHEDULED` só com issue, assignment ou entrada no roadmap.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~17:20 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-02-15 no R&D-02 |
| 2026-12-02 | `EXPERIMENTALLY_VALIDATED` pulado | Laboratório | Regra de processo; não há experimento que a prove |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:27 | `APPROVED` | Diretor (transcrito pelo laboratório) | "accept the versioned movement model requirement for non-exact changes"; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
