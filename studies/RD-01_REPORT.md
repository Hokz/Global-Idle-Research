# Relatório R&D-01 — Targeting e retargeting

**Fase e status:** R&D-01 — `R&D-01_REVIEW_READY`. Revisão independente HIGH: 13 apontamentos (0 bloqueadores) corrigidos, re-verificação com 3 MINOR de texto também corrigidos. Parado aguardando o Diretor antes do R&D-02.

## Fontes inspecionadas
Canary baseline S7 `f6b81a85` (primária), Canary atual S3 `666a60f6`, TFS S4 `1561fa91`, vBot 4.8 S8 (em otclientv8 `aacfe3f1`), nExBot S1 `19632d41` (só conceitos), OTCv8 S5 `3d321395`, GI snapshot `112a753f` (motor, spec §11, source map §10, notas 3d-α).

## Algoritmos descobertos
- Canary: busca por sorteio entre nearest/health/damage/random; troca periódica RANDOM (melee) ou NEAREST (distância), sem pesos; taunt bloqueia a troca.
- TFS: só nearest (Manhattan) e random; exclui o alvo atual; taunt bloqueia por 8 s fixos.
- vBot: prioridade aditiva pequena a cada 100 ms, +1 ao alvo atual, empate pela ordem do cliente.
- nExBot: pontuação aditiva com 7 componentes e 4 camadas de histerese.
- GI: ator `FIRST_IN_REACH` (menor índice adjacente, sem estado); criatura P0–P7 determinístico com sorteios contratuais.

## Achados verificados (detalhe em `FINDINGS_INDEX.md`, F-01-01..14)
- `FIRST_IN_REACH` abandona alvo ferido quando um índice menor fica adjacente; nenhuma oscilação A→B→A.
- `ASSIST_FRONTLINE` não define "alvo atual do Frontline" (o ator não tem alvo persistido e a política roda 2× por tick).
- `LOWEST_HEALTH_IN_REACH` não diz se o HP é absoluto ou %.
- O GI é o único sistema estudado totalmente reproduzível (0 divergências em 16.000 pares).
- Defeitos verificados no nExBot (portões inalcançáveis, fallback sempre verdadeiro, unidades misturadas) e no vBot (alvo fora de alcance continua alvo).

## Comparação com o Global Idle
O GI já é mais simples e mais correto (desempate e sorteios determinísticos) que todas as referências; o que falta é **definição** de duas políticas já aprovadas, não algoritmo novo. Custo de qualquer política: O(n), ≤ ~1,25 µs com 64 criaturas.

## Oportunidades de melhoria
R-01-1 (definir `ASSIST_FRONTLINE`, P1, decisão do PO/C11), R-01-2 (absoluto × %, P1, decisão do PO), R-01-3 (manter sem histerese; opção `KEEP_CURRENT_IN_REACH` medida, com custo de ~7% de ritmo em party), R-01-4 (não importar o nExBot), R-01-5 (linha de visão antes de alcance > 1), R-01-6 (manter a ADAPT da criatura, informando o efeito por perfil).

## Evidência
`studies/RD-01_TARGETING.md`, `recommendations/RD-01_RECOMMENDATIONS.md`, `experiments/EXP-01-1/`, `evidence/RD-01/` (resultados, hashes, distribuição de perfis do baseline). Resultados do experimento são **sintéticos** (atores parados, ordem de tick simplificada, inalcançável não medido).

## Licença
Nenhum código copiado. A pontuação do laboratório usa valores próprios; as constantes do vBot (MIT) aparecem só no experimento. O bundle do motor do GI fica no disco local.

## Perguntas em aberto (para o Diretor/PO)
1. Qual leitura de "alvo atual do Frontline" (mesmo tick, tick anterior ou alvo persistido)?
2. "Lowest health" é absoluto ou percentual?
3. O PO quer, em algum momento, uma política "não abandonar alvo ferido"?

## Próxima tarefa recomendada
R&D-02 — Pathfinding e colisão (inclui F-00-04, F-00-05, R-01-5 e o caso inalcançável não medido aqui).
