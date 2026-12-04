# Relatório R&D-00 — Aquisição de fontes e mapa de arquitetura

**Fase e status:** R&D-00 — COMPLETO. `RESEARCH_LAB_READY`. Parado aguardando validação do Diretor antes do R&D-01.

## Fontes inspecionadas
| ID | Fonte | SHA | Licença |
|---|---|---|---|
| S1 | mCodex/nExBot | `19632d41` | **ambígua** (README diz MIT; sem arquivo de licença) |
| S2 | OTCv8/otclientv8 | `aacfe3f1` | MIT (pacote com binários, não executados) |
| S3 | opentibiabr/canary | `666a60f6` | GPL-2.0 |
| S4 | otland/forgottenserver | `1561fa91` | GPL-2.0 |
| S5 | OTCv8/otcv8-dev *(adicional)* | `3d321395` | MIT |
| S6 | opentibiabr/otclient *(adicional)* | `73404603` | MIT |
| S7 | Hokz/canary — baseline do GI *(adicional)* | `f6b81a85` | GPL-2.0 |
| GI | Hokz/Global-Idle, snapshot somente leitura | `112a753f` | privado |

## Algoritmos descobertos
1. Canary: escolha de alvo do monstro por sorteio 1..100 em faixas `nearest→health→damage→random`, excluindo o alvo corpo-a-corpo bloqueado.
2. Canary/TFS: A* com custos 10/35, teto de 512 nós (Canary), criatura = +40 e campo nocivo = +180 no custo (não bloqueio).
3. OTCv8: `findPath` do cliente é Dijkstra com limite de complexidade.
4. nExBot: alvo por pontuação aditiva (config, HP em faixas, distância, stickiness, ameaça com teto); tick mestre de 50 ms; movimento por intenções com confiança e histerese.

## Achados verificados
F-00-01 (licença do nExBot), F-00-02 (GPL e a regra de não importar do GI — KEEP), F-00-03 (C++ do OTCv8 só no otcv8-dev), F-00-06 (baseline do GI diverge do Canary atual), F-00-07 (GI tem uma só política de alvo e nenhuma retirada), F-00-09 (alvo dos monstros no GI já segue as estratégias do Canary — KEEP), F-00-10 (dispatcher paralelo do Canary). Detalhes em `FINDINGS_INDEX.md`.

## Comparação com o Global Idle
O GI é um motor puro, determinístico, de tick 1000 ms com batida de 50 ms e RNG `sfc32` com ordem de sorteios contratual; as referências de servidor fornecem regras, as de bot fornecem políticas de decisão que no GI viram táticas persistidas. O GI já pesquisou o Canary em cinco *source maps*; nenhum documento do GI cita bots ou clientes — essa é a lacuna principal que o laboratório cobre.

## Oportunidades de melhoria (todas ainda hipóteses)
- F-00-04: bloqueio rígido de tile ocupado × custo de criatura do Canary (REQUIRES_EXPERIMENT).
- F-00-05: custo do A* do GI (fronteira linear, replanejamento por passo, 4096 expansões) em mapas maiores e party de 4 (REQUIRES_EXPERIMENT).
- F-00-07: catálogo de políticas de alvo e distância como opções de produto (PRODUCT_DECISION_REQUIRED).

## Referências de evidência
`evidence/RD-00/source_heads.txt`, `licenses.txt`, `canary_baseline_drift.txt`, `pathfinding_constants.txt`; `studies/RD-00_ARCHITECTURE_MAP.md`; `comparisons/GI_BASELINE.md`.

## Preocupações de licença
- nExBot sem licença efetiva: só estudo de ideias, nenhuma cópia.
- Canary/TFS/fork: GPL-2.0; o GI deve continuar reescrevendo e citando, nunca importando.
- Clientes MIT: reuso só com aprovação do PO e aviso de copyright.

## Perguntas em aberto (para o Diretor)
1. O laboratório deve tratar a baseline do GI (`Hokz/canary@f6b81a85`) como referência primária de regras, usando o Canary atual só para apontar divergências? (Recomendação: sim.)
2. Os experimentos do R&D-12 podem importar o motor puro do snapshot local do GI para benchmark, desde que nada saia da máquina? (Recomendação: sim, sem DB e sem rede.)
3. Incluir edubart/otclient e o vBot como fontes formais no R&D-01/02? (Recomendação: vBot sim; edubart só se o R&D-02 precisar isolar a origem do `findPath`.)

## Próxima tarefa recomendada
R&D-01 — Targeting e retargeting, conforme o plano em `RESEARCH_ROADMAP.md`.
