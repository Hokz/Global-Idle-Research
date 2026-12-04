# RIP-0016 — Registrar "at or below" no texto da regra de cura de aliado

| Campo | Valor |
|---|---|
| Status | `APPROVED` — técnica do **Diretor** (2026-12-03 19:22 UTC) e produto do **PO** (15:30 UTC). Não é `SCHEDULED`: falta o PR só de documentação do Diretor |
| Prioridade | P3 — grupo 2 do protocolo §6 (correção de registro; sem mudança de comportamento) |
| Natureza | VERIFICADO (a divergência de texto); a escolha da leitura é do PO, porque o texto é `LOCKED` |
| Revalidada em | `ea111dbd` (main do GI, 2026-12-03 03:03 UTC) |

## 1. Identificador
RIP-0016

## 2. Achados de origem
F-05-09; R-05-9.

## 3. Fontes e commits exatos
GI `ea111dbd` (os documentos são os mesmos de `112a753f`; `PHASE_4_SPEC.md` com o mesmo blob `21d7d2ea`):
- `DECISIONS.md` :690, :889 (**`LOCKED`**, *Healing allies*), :1233: "the living ally with the lowest health percentage **below** the slot's threshold".
- `PHASE_4_SPEC.md` :329, :1400, :1783 (§12.8), :1628 e SLT14 (:2752): "below the (slot's) threshold".
- `docs/specs/phase-4/PHASE_4_R2_IMPLEMENTATION_NOTES.md` :249 e `docs/OPEN_QUESTIONS.md` :464: "the lowest health percentage below the threshold" (achadas pela Review HIGH; arquivos que a 3d-β não mudou).
- `PHASE_4_SPEC.md` §12.2 :1700 (`thresholdPercent` "at or below this %") e §12.3 :1721 (um slot dispara quando "the resource is **at or below** its threshold").
- Código: `kit.ts:449` `lowestHealthAlly` — descarta quem tem `health × 100 > limiar × máxima`, isto é, aceita **≤**. `castHealing` (`hunt.ts:1363`) usa a mesma função para SELF e ALLY.
- Notas da 3d-β :35 (o comentário de `lowestHealthAlly` passou a dizer "at or below", "which matches its code") e :49 ("Selection is 'at or below' the threshold … (existing semantics, unchanged)"); §6 :151 (o teste novo diz "at or below").

## 4. O problema no GI atual
- O texto `LOCKED` diz "below" (estrito). A regra geral dos slots e o código dizem "at or below" (≤).
- A diferença só aparece com a vida **exatamente** no limiar (ex.: 50% de 300 = 150). Nesse ponto o código cura; o texto literal não curaria.
- O comportamento é deliberado e testado (3d-β). Falta só o registro. Ninguém mudou regra; há dois textos para o mesmo ponto.

## 5. Solução proposta
O PO confirma a leitura "at or below", e o Diretor ajusta o texto (`DECISIONS.md` :690, :889, :1233; `PHASE_4_SPEC.md` :329, :1400, :1628, :1783, SLT14; `PHASE_4_R2_IMPLEMENTATION_NOTES.md` :249; `OPEN_QUESTIONS.md` :464) para "at or below the slot's threshold". Mudança de documentação, PR só de docs (AGENTS.md §4).

## 6. Alternativas consideradas
- **Não fazer nada:** o código e o teste já fixam ≤; o risco é alguém "corrigir" o código pelo texto `LOCKED`. Barato de evitar.
- **Mudar o código para "<" estrito:** rejeitado; quebra a coerência com §12.2/§12.3 e com o SELF, e muda comportamento verificado sem ganho.

## 7. Evidência experimental
Nenhuma necessária: leitura de texto e de código (V). O EXP-05-1 usa o código como está.

## 8. Benefícios esperados
Um só texto para a regra; evita uma "correção" errada no futuro. Nenhum ganho de jogo.

## 9. Complexidade computacional
Nenhuma.

## 10. Compatibilidade com regras LOCKED
Toca o texto da regra `LOCKED` *Healing allies* (`DECISIONS.md` :889). Por isso a confirmação é do PO. A leitura proposta é a que o código e o resto do texto já usam; não muda o comportamento.

## 11. Determinismo e RNG
Nada muda.

## 12. Risco de regressão solo e party
Nenhum: só texto.

## 13. Licença
Nada lido de terceiros.

## 14. Sistemas afetados e dependências
`DECISIONS.md`, `PHASE_4_SPEC.md`, `PHASE_4_R2_IMPLEMENTATION_NOTES.md`, `OPEN_QUESTIONS.md`, `DESIGN_INDEX.md` se citar o texto. Sem dependência de outra RIP.

## 15. Fase ou fatia recomendada
Qualquer PR de documentação do Diretor; de preferência junto da próxima transcrição de decisões do PO (por exemplo as das RIP-0001/0002).

## 16. Critérios de aceite
- Todas as ocorrências listadas no campo 3 dizem "at or below".
- Nenhum arquivo de código muda.

## 17. Testes exigidos
Nenhum novo. O teste da 3d-β ("at or below the threshold") e o SLT14 continuam passando.

## 18. Decisões de PO necessárias
1. **A cura de aliado dispara com a vida exatamente no limiar ("at or below", como o código e §12.2/§12.3) ou só abaixo ("below", como o texto `LOCKED`)?**
   - **Recomendação do laboratório: "at or below"**, para alinhar o texto ao comportamento já testado.

### Decisão do PO — 2026-12-03 15:30 UTC (mensagem `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`)
> "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS"
>
> "RIP-0016: Ally healing triggers when HP is equal to or below the configured threshold."

E, para as três RIPs: "Update the research implementation index and validate the combined behavior during R&D-06. Preserve deterministic execution and existing action ordering. Evaluate solo and party survival, damage efficiency and resource consumption. Continue R&D-06 as authorized. No production modifications."
- **Leitura do laboratório (transcrição, não decisão):** a pergunta 1 está respondida: "at or below" ("equal to or below"). Falta o **Diretor** alinhar o texto `LOCKED` e as demais ocorrências do campo 3 num PR só de documentação.
- **Status:** `PENDING_DIRECTOR_APPROVAL` (mantido). `APPROVED` exige também a aprovação técnica do Diretor (protocolo §4); a mensagem não a traz.

### Decisão do Diretor — 2026-12-03 19:22 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`)
> "Director accepts the reported R&D-06 research results and independent HIGH READY verdict."
>
> "RIP-0014 and RIP-0016 receive technical approval. RIP-0015 remains conditional on the pending PO decisions. Maximum mana must be greater than or equal to the healing spell cost."

- **Leitura do laboratório (transcrição):** Com a decisão de produto do PO de 15:30 ("at or below") e a aprovação técnica do Diretor: **`APPROVED`**. A implementação é o PR só de documentação que alinha o texto `LOCKED` (campo 3); não é `SCHEDULED`.

## 19. Complexidade de implementação
S (documentação). Necessidade: alinha um texto `LOCKED` ao comportamento verificado.

## 20. Resultado da revisão independente
Review HIGH independente (somente leitura), rodada 1 às ~03:15 UTC: CHANGES_REQUIRED (MAJOR-1 generalização da faixa a partir do nível 20 e regra C indefinida para ALLY; MAJOR-2 alcance da S5 na RIP-0001; 9 MINOR; NITs). Corrigido. Rodada 2 às ~03:19 UTC: **READY**; 2 MINOR residuais (níveis 8–9 por vocação; "no nível 20") e 2 NITs corrigidos às 03:20. NECESSARY_CODE: PASS.

**R&D-06 (validação combinada):** Review HIGH independente (somente leitura), rodada 1 às ~16:32 UTC: CHANGES_REQUIRED (MAJOR-1: "(a) nunca vence" era falso no limite do ruído; 7 MINOR: nível 9 extrapolado, faixa de dano do piso, rótulos do §5.4, campos 5/9/16 da RIP-0015, citação literal do nExBot, eficiência de dano no solo, roteamento eligibility × necessary; NITs). Corrigido. Rodada 2 às ~16:34 UTC: **READY**; 1 MINOR e 3 NITs residuais corrigidos às 16:35. NECESSARY_CODE: PASS.

## Validação combinada — R&D-06 (EXP-06-1, 2026-12-03; status inalterado)
- Nenhum comportamento muda: o código já usa "at or below" (`kit.ts:449`).
- Frequência medida da igualdade exata (V, modelo): 13.078 de 894.478 curas próprias (1,5%); **0** de 91.655 curas de aliado nos limiares medidos (50% com vida máxima ímpar nos níveis 18 e 20). Rara, mas existe com outros limiares e níveis; por isso o texto importa.
- Nada muda no pedido: o Diretor alinha o texto `LOCKED` e as ocorrências do campo 3 num PR só de documentação (R-06-6).

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 03:03 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-05-09; leitura de `DECISIONS.md`, `PHASE_4_SPEC.md`, `kit.ts:449` e notas da 3d-β |
| 2026-12-03 03:03 | `EXPERIMENTALLY_VALIDATED` **pulado** | Laboratório | Correção de registro sem mudança de comportamento: não há experimento a fazer (protocolo §4) |
| 2026-12-03 03:21 | `REVIEWED`, `PENDING_DIRECTOR_APPROVAL` | Laboratório | Review HIGH READY (rodada 2); entrega `R&D-05_REVIEW_READY` |
| 2026-12-03 15:30 | `PENDING_DIRECTOR_APPROVAL` (mantido; decisão de produto registrada) | PO (transcrito pelo laboratório) | "RIP-0016: Ally healing triggers when HP is equal to or below the configured threshold."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP` |
| 2026-12-03 16:23 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | R&D-06: validação combinada (EXP-06-1)|
| 2026-12-03 16:35 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Review HIGH READY (rodada 2); entrega `R&D-06_REVIEW_READY` |
| 2026-12-03 19:22 | `APPROVED` (técnica do Diretor + produto do PO 15:30) | Diretor (via mensagem do PO, transcrito pelo laboratório) | "RIP-0014 and RIP-0016 receive technical approval. RIP-0015 remains conditional on the pending PO decisions. Maximum mana must be greater than or equal to the healing spell cost."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58` |
