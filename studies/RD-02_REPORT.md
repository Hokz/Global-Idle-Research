# Relatório R&D-02 — Pathfinding e colisão

**Fase e status:** R&D-02 — `R&D-02_REVIEW_READY`.

**Revisão independente HIGH:** **READY** na terceira rodada.
- Primeira rodada: CHANGES_REQUIRED, com 17 apontamentos (1 BLOCKER, 7 MAJOR, 8 MINOR, 1 NIT). Todos tratados na revisão 2 (estudo, §9).
- Segunda rodada: CHANGES_REQUIRED, com 1 MAJOR novo (esgotos com população sintética rotulados como "mapa real") e 6 itens menores. Todos tratados (estudo, §9.1), com um cenário novo de população autorada.
- Terceira rodada: **READY**, com 5 NITs de redação, também corrigidos. NECESSARY_CODE: PASS. A evidência nova foi reproduzida byte a byte pelo revisor.

O laboratório está parado aguardando o Diretor. O R&D-03 não está autorizado.

## Fontes inspecionadas
| Fonte | Commit | Observação |
|---|---|---|
| Canary baseline S7 | `f6b81a85` | primária |
| Canary atual S3 | `666a60f6` | idêntico ao S7 no caminho e na linha de visão |
| TFS S4 | `1561fa91` | |
| OTCv8 S5 | `3d321395` | |
| vBot 4.8 S8 | — | |
| nExBot S1 | `19632d41` | só conceitos; sem arquivo LICENSE |
| GI snapshot | `112a753f` | `space.ts`, `party-space.ts`, `party-hunt.ts`, `hunt.ts`; testes PTH13–15; R4 §6.6.4 e slice 3c |

## Algoritmos descobertos
- **GI:**
  - A* inteiro (10/35), heurística Manhattan admissível e consistente;
  - ordem total (f, g, índice);
  - fronteira varrida, teto de 4096;
  - bloqueio rígido de tile ocupado;
  - o mesmo planejador serve o solo VERIFIED e a party.
- **Canary:**
  - tabela de 512 nós, heurística inadmissível, 5 vizinhos "para frente";
  - desempate que depende do conjunto de instruções;
  - **bloqueio rígido no caso comum** — o `+40` só existe para empurrar;
  - linha de visão canônica e simétrica.
- **TFS:** fila por `f` com chave corrompida em melhora; heurística `dx²+dy²` (inadmissível além de ~11 tiles).
- **OTCv8:** `float`, euclidiana; `newFindPath` não é A*.
- **vBot:** duas buscas (com e sem criaturas), a mesma ideia do `staticReachability`/`blockedNow` do GI.

## Achados verificados
Detalhe em `FINDINGS_INDEX.md`, F-02-01..18.
- **F-00-04 corrigido:** o Canary também bloqueia tile ocupado no caso comum.
- **Ocupação com peso:**
  - derruba o engajamento em corredores (−37–64%);
  - nos esgotos com população sintética de party, troca travas por oscilação sem fim, com qualquer peso;
  - planejar através nunca virou permissão de mover.
- **O `stepToward` do GI** é ótimo e determinístico. Um heap com a mesma ordem dá o mesmo passo e as mesmas expansões em 9.600/9.600 consultas (com prova escrita), e é 3–21× mais rápido no p50 (2,6–19× na variante pura, que custa +4–26%).
- **Guarda estática:** leva a busca inalcançável de ~11–104 ms para 3–9 µs, sem mudar nenhum resultado.
- **Memória de falha:**
  - ganha ~4,5–16× sobre o heap só em corredor e esgotos com população sintética; em sala aberta não ajuda;
  - **a invalidação precisa cobrir mortes, *spawns*, caído/ativo e troca de alvo** — o controle negativo prova o erro de uma versão só de movimento.
- **Teto de 4096:** dá "sem passo" para alvos alcançáveis a partir de 128², o que já é semântica do R4.
- **Linha de visão:** muda quem pode ser alvo (22–60% dos pares em alcance sem visão no mapa sintético); Bresenham direcional é assimétrico.
- **Travas em passagens de 1 tile:** 14 de 20 execuções nos esgotos com população sintética de party (modelo sem P5 nem mortes, limite superior); **0 de 20 com a população autorada** (solo, sala a sala, durações reais).
- **Hipótese nova (F-02-18):** perseguição simétrica com a mesma duração de passo pode ciclar em volta de um pilar (visto só com as durações do laboratório).

## Comparação com o Global Idle
O GI já tem o planejador mais correto dos quatro sistemas: ótimo, com ordem total inteira e portável. O que se pode melhorar é **custo**, por mudanças **exatas**: heap, guarda e, condicionalmente, memória. O que falta é **linha de visão** antes de qualquer alcance > 1, que é decisão de produto.

## Oportunidades de melhoria
Detalhe em `recommendations/RD-02_RECOMMENDATIONS.md`.

| ID | O quê | Classe | Prioridade |
|---|---|---|---|
| R-02-1 | Manter o bloqueio rígido | KEEP | P1, confiança MÉDIA |
| R-02-2 | Heap com a mesma ordem. Onde mora o rascunho → ESCALATE_PRINCIPAL ao `technical-director` | IMPROVE | P2 |
| R-02-3 | Guarda estática | IMPROVE | P3 |
| R-02-4 | Memória de falha, condicional a gargalo medido e com invalidação completa | IMPROVE (condicional) | P3 |
| R-02-5 | Linha de visão simétrica | PRODUCT_DECISION_REQUIRED | P2 |
| R-02-6 | Registrar o limite de tamanho de mapa | REQUIRES_DECISION (técnica, Diretor) | P3 |
| R-02-7 | Rejeitar campo de distância e cache de caminho | KEEP (rejeição) | P3 |
| R-02-8 | Mudança não exata afeta o solo VERIFIED: exige modelo versionado ou janela sem corridas em voo; mudança exata exige prova byte a byte nas suítes existentes | KEEP (processo) | P1 |
| R-02-9 | Conjunto em `takenBy` só acima de ~20 entidades | IMPROVE | P3 |

## Evidência
- `studies/RD-02_PATHFINDING.md` (rev. 2) e `experiments/EXP-02-1/` (`run.mjs`, `merge.mjs`, `memo_negative.mjs`, `sewers_authored.mjs`).
- `evidence/RD-02/`: resultados, recorte determinístico `ba21c2ef…`, controle negativo, hashes, comandos, sementes, ambiente.

**Como foi medido:**
- 9.600 consultas isoladas;
- 14 cenários × 11 braços × 20 sementes, incluindo a geometria real de `map.rookgaard.sewers` (população sintética) e um 128²;
- os esgotos com a população autorada (solo, 20 sementes, durações reais e do laboratório);
- 20.000 pares de linha de visão.

**Ressalvas:** os números são **sintéticos**, medidos com 4 processos em 4 vCPUs compartilhadas. O modelo do beat não tem combate, mortes nem P5.

## Licença
Nenhum código copiado. O modelo de linha de visão do laboratório foi **reescrito do zero** a partir de uma especificação de comportamento, depois que a revisão apontou proximidade com o GPL. Canary e TFS: só paráfrase. MIT (OTCv8, vBot): nada copiado. nExBot: só conceitos. O bundle do GI e o mapa real ficam no disco local.

## Perguntas em aberto (para o Diretor e o PO)
1. **PO:** linha de visão no alcance — canônica (mais permissiva) ou *supercover* (mais restritiva)? E quando ela entra: com modelo versionado ou numa janela sem corridas em voo?
2. **Diretor / `technical-director`:** se o heap for adotado, onde mora o rascunho (por chamada, por mapa compilado ou no módulo)?
3. **Diretor:** registrar o limite de mapas de Hunt (≲ 4096 tiles de pé na prática), ou planejar uma busca hierárquica?
4. **Diretor:** as travas em portas de 1 tile (esgotos) devem ser medidas no kernel real com P5 quando o T8 permitir?

## Próxima tarefa
Conforme a ordem do PO de 2026-12-02 16:49 UTC: montar o **protocolo de handoff pesquisa → produção** e retornar `HANDOFF_PROTOCOL_READY`. Depois, parar. O R&D-03 só começa com autorização do Diretor.

## Pendência registrada
- **ESCALATE_PRINCIPAL** (R-02-2): onde mora o rascunho do heap. Fica para o `architecture-review` em modo DECISION, antes de qualquer proposta de implementação. Não bloqueia o estudo.
