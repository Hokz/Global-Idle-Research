# RIP-0013 — Alcance à distância com linha de visão para membros à distância (decisão nova de produto)

| Campo | Valor |
|---|---|
| Status | `DEFERRED` — pelo PO, 2026-12-03 00:17 UTC. O PO não deu condição de retomada; leitura do laboratório: quando o PO reabrir a RIP-0006 |
| Prioridade | P2 — grupo 3 do protocolo §6: depende de decisão de produto sem fatia próxima; entregue cedo, com a recomendação de não reabrir agora |
| Natureza | VERIFICADO no modelo **só quanto à posição** (o dano é o corpo a corpo); o resto é HIPÓTESE |
| Revalidada em | `d4c82a46` (main do GI, 2026-12-02 ~21:53 UTC) |

## 1. Identificador
RIP-0013

## 2. Achados de origem
F-03-05; R-03-4.

## 3. Fontes e commits exatos
- **GI snapshot `112a753f`:**
  - `hunt.ts` :1652-1656 (`inReachOf`, só adjacência);
  - `hunt.ts` :1125-1135 (`actorAttack`: arma de distância e varinha existem);
  - `PHASE_4_R2_IMPLEMENTATION_NOTES.md` :489-491 ("reading 1": distância 1; "Standing at range, kiting and line of sight would be a new tactical policy, which is a non-goal");
  - `docs/DECISIONS.md` :508-513: S7, *ranged Accuracy* (uma rolagem de precisão separada vem primeiro; à distância, Accuracy e depois só Armor), `LOCKED` e com entrada no R6 (`AGENTS.md` §10).
  - O R6 traz a precisão, **não** o alcance > 1: o ataque continua da adjacência (leitura registrada na RIP-0006, campo 4).
- **Referências (paráfrase):**
  - Canary S7 `f6b81a85` `monster.cpp` :2641 (`getDistanceStep`);
  - vBot 4.8 `creature_attack.lua` :178-186 (`keepDistance` em [R, R+1]);
  - nExBot `attack_coordinator.lua` :222 (faixa padrão 4).
- **Revalidação** em `d4c82a46`: nada citado mudou.

## 4. O problema no GI atual
Um membro à distância ataca só criatura adjacente. Na trilha, ele fica atrás e raramente alcança alguém (F9 do 3d-α).

## 5. Solução proposta
- **Para uma decisão nova do PO:** membros com arma de distância ou varinha atacam a Chebyshev ≤ R com linha de visão simétrica, sem andar.
- R seria um parâmetro de conteúdo. O laboratório usou 4, a faixa padrão do nExBot.

## 6. Alternativas consideradas
- **Não fazer nada:** mantém a reading 1 do R2.
- **Manter distância ativa (kiting, como o `keepDistance` do vBot):** muda movimento e trilha; não medido.
- **P3 com segurar posição (P2+P3):** igual ao P3 dentro do ruído (+68% contra +65% nos esgotos com party 4).

## 7. Evidência experimental
EXP-03-1, `matrix.jsonl` (sha256 do arquivo `106b7b56…`) e `matrix-summary.tsv` (hashes em `evidence/EXP-03-1/HASHES.txt`). O dano à distância do modelo é a fórmula corpo a corpo, sem precisão, munição ou mana.

## 8. Benefícios esperados
- **Medidos, só a posição, party 4:** +65% (esgotos) e +92% (sala aberta) de mortes; tempo em combate dos seguidores de 13–22% para 45–70%.
- **Não resolve** a trava de assento (+2% a +21% nos corredores).
- Divide o dano melhor que o P0 (`minShare` 0,107–0,17, contra 0,066–0,114) e pior que o P1, porque concentra nos slots à distância.
- **Ganho real:** HIPÓTESE, até o R6 definir dano e precisão.

## 9. Complexidade computacional
Um teste de linha de visão por candidato: O(R) por par.

## 10. Compatibilidade com regras LOCKED
- Depende das semânticas de precisão à distância, `LOCKED` para o R6.
- Contraria a reading 1 do R2, que não é `LOCKED` mas foi aceita.
- Exige linha de visão para alcance > 1. A RIP-0006 (linha de visão simétrica) foi **adiada pelo PO** em 2026-12-02 21:27 UTC ("Preserve current line-of-sight behavior"). Esta RIP só anda se o PO reabrir a RIP-0006 junto com ela.
- ⇒ **PRODUCT_DECISION_REQUIRED**: decisão nova, não parte do R6.

## 11. Determinismo e RNG
- Linha de visão determinística (Bresenham nos dois sentidos).
- Sorteio de precisão: o do R6, ainda não definido. Muda o contrato de sorteios (condição 2 do slice 3c), então é versionado depois da fatia 5.

## 12. Risco de regressão solo e party
Não exata. Atinge o solo, se o solo também ganhar alcance; aí vale a RIP-0009 para corridas em voo.

## 13. Licença
Conceitos parafraseados. Bresenham é algoritmo de domínio público. Nada copiado.

## 14. Sistemas afetados e dependências
`hunt.ts` (`inReachOf`, `actorAttack`), `party-hunt.ts` (`chooserFor`) e o R6 (fórmulas). **Depende da RIP-0006** (`DEFERRED` pelo PO).

## 15. Fase ou fatia recomendada
Nenhuma fatia no roadmap. Só se o PO aprovar posicionamento à distância e reabrir a RIP-0006. A precisão viria do R6.

## 16. Critérios de aceite
Definidos pela especificação que o PO abrir, com a precisão do R6.

## 17. Testes exigidos
Linha de visão (positivo e negativo com parede), alcance R e R+1, partição k=1 contra k=n.

## 18. Decisões de PO necessárias
1. Membros à distância passam a atacar a distância (sim/não)? Isso **reabre a RIP-0006**, que o PO adiou com "Preserve current line-of-sight behavior".
2. Se sim, com linha de visão e com qual alcance?

**Recomendação do laboratório:** não reabrir agora; decidir junto com a primeira vocação à distância jogável em party. A RIP-0012 (movimento) tem ganho comparável nos esgotos e não depende disso.

## 19. Complexidade de implementação
M–L. **Necessidade:** a maior alavanca medida nos mapas abertos; o non-goal atual deixa a vocação à distância sem papel na party.

## 20. Resultado da revisão independente
R&D-03 Review HIGH, rodada 1: CHANGES_REQUIRED (m9: âncora no `DECISIONS.md`, contradição com a RIP-0006 sobre o R6, pergunta de reabrir a RIP-0006; m6; m10). Corrigido na revisão 2. Re-verificação HIGH (rodada 2, 2026-12-02 ~22:22 UTC): **READY**, sem BLOCKER nem MAJOR; 6 MINOR e NITs corrigidos às 22:24 UTC. NECESSARY_CODE: PASS.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 21:53 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-03-05 |
| 2026-12-02 21:53 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-03-1 (só posição) |
| 2026-12-02 22:18 | `EXPERIMENTALLY_VALIDATED` (mantido; revisão 2) | Laboratório | Correções da Review HIGH |
| 2026-12-02 22:24 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `R&D-03_REVIEW_READY`; Review HIGH READY na rodada 2 |
| 2026-12-03 00:17 | `DEFERRED` | PO (transcrito pelo laboratório) | "RIP-0013: DEFERRED."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a` |
