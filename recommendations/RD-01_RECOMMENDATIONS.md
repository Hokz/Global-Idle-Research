# R&D-01 — Recomendações de targeting

Propostas para o Diretor. **Nenhuma é PR nem mudança de produção.** Nenhuma introduz política nova
sem o PO. Nenhuma copia código externo: as soluções são definições do próprio GI.
Estudo: `studies/RD-01_TARGETING.md`. Evidência: `evidence/RD-01/`.

| ID | Recomendação | Classe | Prio | Conf. | Compl. | Risco | Benefício esperado |
|---|---|---|---|---|---|---|---|
| R-01-1 | Decidir, na reconciliação C11 da fatia 3d-β, o que é "o alvo atual do Frontline" em `ASSIST_FRONTLINE`: (a) escolha do Frontline no mesmo tick e na mesma etapa (S2 ataque / S5 Attack Spell); (b) escolha do Frontline no tick anterior; (c) alvo persistido do Frontline (estado novo). Em todas: Frontline caído/ausente/sem alvo ⇒ `FIRST_IN_REACH`. Informar que, com Frontline em `FIRST_IN_REACH`, (a) e (b) não mostraram foco mensurável no modelo sintético (trocas +14% em (a), iguais em (b)) | PRODUCT_DECISION_REQUIRED (ou decisão C11 com o PO informado) | P1 | ALTA na ambiguidade, MÉDIA no efeito | S | BAIXO | Fecha o caso indefinido E6 antes de virar contrato público na fatia 5; nenhuma leitura sorteia |
| R-01-2 | Fixar se "lowest health" de `LOWEST_HEALTH_IN_REACH` é HP absoluto ou percentual. O experimento **não** decide (resultado inverte conforme o dano acompanha ou não o HP máximo). Preferência fraca por absoluto, só por coerência com o Canary (`monster.cpp:999-1019`) e com a estratégia `health` da criatura no GI | PRODUCT_DECISION_REQUIRED | P1 | ALTA na ambiguidade, BAIXA na preferência | S | BAIXO | Remove ambiguidade de uma política já aprovada |
| R-01-3 | Não acrescentar histerese/pontuação às políticas aprovadas; documentar que `FIRST_IN_REACH` troca quando um índice menor fica adjacente. Se o PO quiser "não abandonar alvo ferido", a opção mais simples **medida** é `KEEP_CURRENT_IN_REACH` (0 trocas; dano sem diferença significativa; em party ≈ 7% mais lenta para limpar a sala) — política nova | KEEP + PRODUCT_DECISION_REQUIRED (opcional) | P2 | ALTA | S | BAIXO | Mantém determinismo e simplicidade (AGENTS.md §12); benefício é previsibilidade, com custo pequeno de ritmo em party |
| R-01-4 | Não importar a pontuação aditiva do nExBot nem suas camadas de histerese | INCOMPATIBLE | P2 | ALTA | — | — | Evita defeitos verificados (código morto, unidades misturadas) e dependência de relógio de parede; licença do S1 não permite reuso de código |
| R-01-5 | Tratar linha de visão como pré-requisito de qualquer alcance de ataque > 1 (hoje todo ataque nasce da adjacência); estudar em R&D-02 | MISSING (futuro) | P3 | ALTA | M | MÉDIO | Evita atirar através de paredes quando o alcance real chegar |
| R-01-6 | Manter a ADAPT da troca periódica da criatura (pesos do perfil em vez de RANDOM/NEAREST do Canary), informando o PO de que o efeito depende do perfil: igual ao Canary com `random = 100`; ~2,5× menos trocas no perfil mais comum do baseline (70/10/10/10, 700 monstros); ~10× menos com `nearest = 100`; monstros um pouco mais perigosos no modelo | KEEP (informar) | P3 | MÉDIA | — | — | Transparência sobre fidelidade × estabilidade |

## Alternativas rejeitadas

| Alternativa | Por que não |
|---|---|
| Pontuação aditiva com histerese (nExBot/vBot) como política padrão | Ganho medido dentro do desvio; `KEEP_CURRENT_IN_REACH` obtém o mesmo efeito de estabilidade sem pesos (e com o mesmo custo de ritmo); pesos arbitrários viram decisões de balance |
| Gate de troca por cooldown em ms | O GI já decide por tick; cooldown em ms duplicaria o timer de criatura e não existe para o ator |
| *Skip list* de inalcançáveis com TTL | O GI recalcula alcançabilidade a cada tick de forma determinística; memória de inalcançável seria estado novo sem defeito que a justifique |
| Ameaça com decaimento (`damageBy` decaindo) | Divergiria do Canary baseline (sem decaimento) e é mudança de regra de criatura — só com o PO |
