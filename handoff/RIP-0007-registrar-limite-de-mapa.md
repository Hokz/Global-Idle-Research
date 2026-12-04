# RIP-0007 — Registrar o limite de tamanho de mapa que decorre do teto de 4096

| Campo | Valor |
|---|---|
| Status | `APPROVED` — pelo Diretor, 2026-12-02 21:27 UTC, **com escopo ajustado** (abaixo) |
| Prioridade | P3 |
| Natureza | VERIFICADO (sintético) |
| Revalidada em | `d4c82a46` |

## 1. Identificador
RIP-0007

## 2. Achados de origem
F-02-09, R-02-6.

## 3. Fontes e commits exatos
- **GI `112a753f`:**
  - `space.ts` (`stepToward`, teto de 4096 expansões);
  - `party-space.ts:439` (`PLANNER_NODE_LIMIT`);
  - `PHASE_4_R4_DESIGN_PROPOSAL.md` §6.6.4 (:2688): "a alcançabilidade reutiliza o planejador verificado"; um alvo além do limite é deterministicamente inalcançável.
- **Revalidação** em `d4c82a46`: a proposta do R4 ganhou só uma tabela de ponteiros (:2755+); §6.6.4 está inalterada.

## 4. O problema no GI atual
- O teto é semântica deliberada, mas não está registrado como **limite de conteúdo**.
- A partir de 128², alvos alcançáveis e distantes voltam "sem passo": 2–4 de 400 consultas em 128²; 115–124 de 400 em 256².
- Um autor de mapa não tem como saber disso.

## 5. Solução proposta
- Registrar, no documento dono do conteúdo de mapas, o limite prático: o planejador só garante caminho dentro de ~4096 expansões.
- Opcional: o compilador de mapas avisar ou recusar mapas de Hunt com mais de 4096 tiles de pé.
- Subir o teto ou adotar busca hierárquica é **mudança de semântica**; fica fora desta RIP.

## 6. Alternativas consideradas
- **Subir o teto:** mudança não exata, afeta o solo e o R4.
- **Busca hierárquica:** grande; só se houver mapas grandes no roadmap.
- **Não registrar:** o risco aparece quando o primeiro mapa grande for autorado.

## 7. Evidência experimental
EXP-02-1 parte A, campo `gi_null_but_reachable`, `ba21c2ef…`. O mapa real atual (esgotos, 61×11) não chega perto do teto.

## 8. Benefícios esperados
Evita um defeito de conteúdo silencioso no futuro. Nenhum efeito hoje.

## 9. Complexidade computacional
Não se aplica: é registro. A checagem opcional no compilador é O(N), uma vez.

## 10. Compatibilidade com regras LOCKED
Não muda nenhuma regra; documenta uma que já existe.

## 11. Determinismo e RNG
Não se aplica.

## 12. Risco de regressão solo e party
- Nulo para o registro.
- A checagem no compilador poderia recusar um mapa existente. Hoje nenhum se aproxima do limite.

## 13. Licença
Não se aplica.

## 14. Sistemas afetados e dependências
- Documentação de conteúdo de mapas (o documento dono, a ser indicado pelo Diretor).
- Opcional: `compileMap`.

## 15. Fase ou fatia recomendada
Qualquer correção de documentação. Antes do primeiro mapa de Hunt grande no roadmap.

## 16. Critérios de aceite
O documento dono diz o limite e a consequência. Se houver checagem, ela tem teste com mapa no limite e acima dele.

## 17. Testes exigidos
Só para a checagem opcional: um mapa com 4096 tiles de pé passa; um com 4097 dá aviso ou recusa.

## 18. Decisões de PO necessárias
Nenhuma, salvo se o roadmap previr mapas de Hunt grandes. Nesse caso: limitar o tamanho ou planejar busca hierárquica (decisão de escopo).

## 19. Complexidade de implementação
S. Necessidade: prevenção de defeito de conteúdo.

## 20. Resultado da revisão independente
R&D-02 Review HIGH: READY. A 1ª rodada já apontou que isto é semântica do R4, não correção.

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **Diretor, literal:** "Document the existing 4096 expansion ceiling separately from maximum supported map dimensions."
- **Escopo ajustado:** o registro trata o teto de 4096 como **orçamento de expansões do planejador** (semântica do R4, §6.6.4) e, **à parte**, as dimensões máximas de mapa suportadas. A RIP não deve dizer que o teto **é** um limite de tamanho de mapa. A checagem opcional no compilador (campo 5) fica para o Diretor decidir. O documento dono ainda não foi indicado.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~17:20 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-02-09 no R&D-02 rev. 1 |
| 2026-12-02 20:36 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-02-1 `ba21c2ef…` |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:27 | `APPROVED` (escopo ajustado) | Diretor (transcrito pelo laboratório) | "Document the existing 4096 expansion ceiling separately from maximum supported map dimensions."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
