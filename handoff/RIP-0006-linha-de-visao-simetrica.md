# RIP-0006 — Linha de visão simétrica antes de qualquer alcance de ataque > 1

| Campo | Valor |
|---|---|
| Status | `DEFERRED` — pelo PO, 2026-12-02 21:27 UTC. Retomada: quando o PO aprovar posicionamento ou ataque com alcance > 1 |
| Prioridade | P3 — grupo 4 do protocolo §6: nenhuma fatia do roadmap traz alcance > 1 |
| Natureza | VERIFICADO (assimetria, custo, efeito no alcance, sintético); a escolha do algoritmo é de produto |
| Revalidada em | `d4c82a46` |

## 1. Identificador
RIP-0006

## 2. Achados de origem
F-01-09, F-02-11, F-02-12; R-01-5, R-02-5.

## 3. Fontes e commits exatos
- **GI `112a753f`:**
  - `space.ts:438-441`: o bit `BLOCK_PROJECTILE` e `blocksProjectile` existem e não são usados;
  - F-01-01: todo ataque hoje nasce da adjacência, inclusive distância e varinha;
  - `AGENTS.md`: a semântica de *ranged Accuracy* entra no R6;
  - `PHASE_4_R2_IMPLEMENTATION_NOTES.md` :489-491: "Standing at range, kiting and line of sight would be a new tactical policy, which is a non-goal";
  - `PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :172-182: um membro à distância a 2 ou mais tiles de toda criatura não causa dano; "Repositioning would be a new product decision".
- **Canary S7 `f6b81a85`:** `map.cpp` `checkSightLine` :845-948 e `isSightClear` :950-998. Lidos; o comportamento foi descrito e o modelo do laboratório foi **reescrito do zero**.
- **Revalidação** em `d4c82a46`: código inalterado.

## 4. O problema no GI atual
- Hoje **não há problema**: todo ataque nasce da adjacência, e posicionar-se à distância é um não-objetivo declarado (R2 :489-491; 3d-α :172-182).
- O R6 traz a semântica de *ranged Accuracy*, mas **não** o alcance > 1: o ataque continua da adjacência.
- **Se** o PO um dia aprovar posicionamento à distância (decisão nova de produto), não haverá regra de visão, e o ataque atravessaria paredes. Esta RIP registra o pré-requisito para esse dia.

## 5. Solução proposta
- Uma função de visão **simétrica** (A vê B ⇔ B vê A) sobre `blocksProjectile`, exigida para qualquer alcance > 1.
- Duas opções de produto:
  - **(a)** linha canônica (Wu/Abrash, simétrica por construção, mais permissiva, comportamento parecido com o do Canary);
  - **(b)** *supercover* (mais restritiva).
- A implementação é escrita no GI a partir do algoritmo público.

## 6. Alternativas consideradas
- **Bresenham direcional:** rejeitado; assimétrico em 6,5% dos pares.
- **Bresenham simétrico** (exige as duas direções): válido, mas discorda do canônico em 15,7% dos pares.
- **Não ter visão:** só aceitável enquanto todo ataque for adjacente.

## 7. Evidência experimental
EXP-02-1 parte C, `ba21c2ef…`: 20.000 pares, mais uma varredura exaustiva de 511.920 pares.
- Canônica e *supercover*: 0 pares assimétricos.
- Pares em alcance sem visão: em alcance 4, 40% (canônica) e 60% (*supercover*); faixa de 22–60% (canônica) e 42–77% (*supercover*) entre os alcances 2 e 7.
- Custo < 1,1 µs.
- Sintético (mapa denso, 20% de paredes).

## 8. Benefícios esperados
Correção de regra (não atirar através de paredes). Muda quem pode ser alvo; isso é efeito de jogo, por isso a decisão é de produto.

## 9. Complexidade computacional
O(distância) por par, < 1,1 µs. Por tick: O(atores × candidatos).

## 10. Compatibilidade com regras LOCKED
- As fórmulas de ataque e defesa e a semântica de *ranged Accuracy* são `LOCKED` (`AGENTS.md` §10; `docs/DECISIONS.md`).
- A visão **decide quem é elegível**; não muda nenhuma fórmula.
- O revisor de implementação deve confirmar que a ordem "elegibilidade antes da rolagem" não conflita com a semântica `LOCKED` do R6. Se conflitar: `PRODUCT_DECISION_REQUIRED`.

## 11. Determinismo e RNG
- Inteira, sem sorteio.
- Muda a elegibilidade e, portanto, a ordem de alvos e de sorteios de combate. É uma mudança **não exata**.

## 12. Risco de regressão solo e party
- Nenhum enquanto todo ataque for adjacente: adjacente é sempre visível.
- Ao ligar o alcance > 1, muda o solo e a party. É mudança não exata: ver a RIP-0009 (modelo versionado ou janela sem corridas em voo).

## 13. Licença
- Canary (GPL-2.0): só comportamento descrito.
- O primeiro modelo do laboratório estava próximo demais de uma transliteração e foi apagado. O atual foi reescrito do zero.
- Algoritmos de Wu/Abrash e *supercover*: públicos.

## 14. Sistemas afetados e dependências
- `space.ts` (nova função sobre `blocksProjectile`), targeting (`tactics.ts`, `party-targeting.ts`) e combate (`hunt.ts`).
- Depende do R6 (*ranged Accuracy*).

## 15. Fase ou fatia recomendada
- **Nenhuma fatia no roadmap.** Só entra se o PO aprovar posicionamento à distância, e então como pré-requisito dessa fatia.
- **Recomendação:** `DEFERRED`, com retomada quando o PO aprovar alcance > 1.
- É recomendação.

## 16. Critérios de aceite
- Simetria testada exaustivamente em grade pequena.
- Alvo atrás de parede fica inelegível.
- Adjacente é sempre visível.
- Nenhuma mudança em ataques adjacentes.

## 17. Testes exigidos
- Simetria exaustiva 9×9 com um bloqueio.
- Casos de canto: diagonal exata, bloqueio a 1 do destino.
- Positivo e negativo de elegibilidade.
- Suítes de combate solo inalteradas para ataques adjacentes.

## 18. Decisões de PO necessárias
- **Nenhuma agora.** Só se o PO aprovar posicionamento à distância (decisão nova, fora desta RIP). Nesse caso:
  1. **Algoritmo:** canônica (mais permissiva) ou *supercover* (mais restritiva)? Muda quem pode ser alvo, por isso é de produto.
     - **Recomendação do laboratório:** canônica, pela simetria e pela proximidade com o baseline.
- **Pergunta técnica, não do PO** (Diretor/Architect, ver a RIP-0009): a mudança entra com modelo versionado ou numa janela sem corridas em voo?

## 19. Complexidade de implementação
M. Uma função pequena, mas que muda elegibilidade em combate e precisa de versionamento. **Necessidade hoje: nenhuma**; vira pré-requisito só se o alcance > 1 for aprovado.

## 20. Resultado da revisão independente
- R&D-02 Review HIGH: READY na 3ª rodada. A licença do modelo de visão foi corrigida na 1ª rodada.
- Revisão HIGH do protocolo de handoff: o escopo foi reduzido a P3/adiar, porque alcance > 1 é não-objetivo declarado.

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **PO, literal:** "RIP-0006: DEFERRED. Preserve current line-of-sight behavior."
- O comportamento atual (todo ataque da adjacência, sem regra de visão) fica como está.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~15:40 | `DISCOVERED` | Laboratório | F-01-09 no R&D-01 |
| 2026-12-02 ~17:20 | `RESEARCHED` | Laboratório | F-02-11/F-02-12 no R&D-02 rev. 1 |
| 2026-12-02 20:36 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-02-1 parte C |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY`; recomendação: adiar |
| 2026-12-02 21:27 | `DEFERRED` | PO (transcrito pelo laboratório) | "RIP-0006: DEFERRED. Preserve current line-of-sight behavior."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
| 2026-12-03 00:17 | `DEFERRED` (mantido) | PO (transcrito pelo laboratório) | "RIP-0006: remains DEFERRED."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a` |
