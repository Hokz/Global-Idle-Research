# R&D-02 — Pathfinding e colisão

**Revisão:** 2 (corrige os 17 itens da Review HIGH, §9) · **Data:** 2026-12-02 · **Experimento:** `experiments/EXP-02-1/` ·
**Evidência:** `evidence/RD-02/` (resultados, recorte determinístico `ba21c2ef…`, hashes, comandos, sementes) ·
**Achados:** F-02-01..F-02-18 · **Recomendações:** `recommendations/RD-02_RECOMMENDATIONS.md`

> Tudo o que aparece aqui como número vem de **benchmarks sintéticos**: mapas, densidades e ritmos escolhidos pelo
> laboratório, e uma única máquina compartilhada. Nada disso prova escalabilidade de produção.
> O código de referência (Canary, TFS, OTCv8) foi **lido**, nunca compilado nem executado. Os "modelos" de Canary no
> experimento são paráfrases do laboratório, com as diferenças declaradas.
> O motor do GI foi exercitado só a partir do snapshot local somente leitura (`112a753f`), num bundle em disco local
> que nunca foi publicado.

## 1. Fontes e âncoras

| Fonte | SHA | O que foi lido |
|---|---|---|
| S7 Canary baseline (Hokz/canary) | `f6b81a85` | **`src/map/map.cpp`:** `getPathMatching` :1009-1192, `getPathMatchingCond` :1198-1345, `getPathfindingTile` :129-143, `canThrowObjectTo` :816, `checkSightLine` :845-948, `isSightClear` :950-998.<br>**`src/map/utils/astarnodes.cpp`:** inteiro (297 linhas); `.hpp` :37-52.<br>**`src/creatures/creature.cpp`:** `getPathSearchParams` :1121-1127, `goToFollowCreature` :1141-1205, `FrozenPathingConditionCall` :1858-1930, `getPathTo` :1947-1963.<br>**`src/items/tile.cpp`:** `queryAdd` :638-795.<br>**`src/creatures/players/player.cpp`:** `canWalkthrough` :1546-1590.<br>**`src/creatures/monsters/monsters.hpp`:** :137-139. |
| S3 Canary atual | `666a60f6` | Os mesmos símbolos. `astarnodes.cpp/.hpp`, `getPathMatching`, `checkSightLine` e `getPathfindingTile` são **idênticos** ao S7. `Tile::queryAdd` difere só pelo passo de campo do *expert PvP*, irrelevante aqui. |
| S4 TFS | `1561fa91` | **`src/map.cpp`:** `calculateHeuristic` :666-671, `getPathMatching` :673-860, `AStarNodes` :864-935.<br>**`src/map.h`:** :17-18, :21-56, :159-163. |
| S5 OTCv8 (C++) | `3d321395` | **`src/client/map.cpp`:** `findPath` :841-1000, `newFindPath` :1098-1190, `findPathAsync` :1192-1210. |
| S8 vBot 4.8 (em S2 `aacfe3f1`) | — | `cavebot/actions.lua` :330-370, `cavebot/stand_lure.lua` :80-105, `vBot/new_cavebot_lib.lua` :292. |
| S1 nExBot (só conceitos) | `19632d41` | `utils/path_strategy.lua` :1-320 (cabeçalho, *jitter*, anti-zigue-zague, suavização). |
| GI snapshot | `112a753f` | **Código, em `packages/game-engine/src/`:**<br>• `space.ts` :52-76, :425-610, :612-657<br>• `hunt.ts` :695-750, :1652-1720, :1820-1880 (`occupied` :1826)<br>• `party-hunt.ts` :270-470 (`takenBy` :277-291)<br>• `party-space.ts` :36-160, :420-487<br>• `step.ts` :21-24, :90<br>**Testes:** `tests/unit/space.test.ts` PTH13 :488, PTH14 :503, PTH15 :549; `tests/fixtures/phase-4-r4-k1-solo-equivalence.test.ts`; `tests/fixtures/engine-determinism.test.ts`; `tests/fixtures/hunt-simulation.test.ts`.<br>**Documentos:**<br>• `PHASE_3_5_CANARY_SPATIAL_SOURCE_MAP.md` §3, :109 e tabela :270-274<br>• `PHASE_3_5_IMPLEMENTATION_NOTES.md` :141, :182, :451<br>• `PHASE_3_6_CANARY_MOVEMENT_FIDELITY_SOURCE_MAP.md` :312-340<br>• `PHASE_4_R4_DESIGN_PROPOSAL.md` §5.5-5.6 e §6.6.4 (:2688)<br>• `PHASE_4_R4_SLICE3C_DESIGN.md` :158-160 (condição 2) |

## 2. Como cada sistema acha caminho

### 2.1 Global Idle (`space.ts` `stepToward`)

**O algoritmo**
- A* sobre custos inteiros: **10 por passo cardinal e 35 por passo diagonal**, transcritos de `getMapWalkCost`.
- A heurística é a **distância Manhattan × 10 até o conjunto de metas**. Ela é admissível e consistente com esses custos: o PTH15 testa a admissibilidade; a consistência é argumentada no código e no §5.
- O desempate é total e determinístico: menor `f`, depois menor `g`, depois menor índice de tile.
- A fronteira é um `Set` **varrido linearmente** a cada expansão.
- A heurística é **recalculada** contra todas as metas a cada varredura; ela não fica guardada.
- Não há conjunto fechado. O teto é de **4096 expansões**.
- A função devolve **só o primeiro passo**. Quem chama replaneja do zero a cada passo e, quando falha, **a cada beat** (50 ms de tempo de jogo).

**Ocupação**
- Um tile ocupado — posição de outra unidade, ou a reserva `movement.to` dela — é **bloqueio rígido**, via o predicado `blocked`.
- As metas são isentas de `blockPathFind` e de `blocked` dentro da busca. Mas `meleeGoals` já as filtra por ocupação antes.
- O passo diagonal corta canto (regra do Canary, documentada). Um andar só.

**Alvo inalcançável:** a busca esgota o componente (ou o teto) e devolve `null`. Não há memória disso entre beats.

**Os mesmos `stepToward` e `meleeGoals` servem o solo e a party:**
- **Solo:** `hunt.ts` :1826 (`occupied`) e :1864 (`chaseStep`). É o planejador do solo **VERIFIED**: fase 3.5, PTH13–PTH15.
- **Party:** `party-hunt.ts`.
  - Chegadas e partidas acontecem em ordem fixa: slots, depois criaturas por índice. Essa ordem é a arbitragem.
  - O líder usa `chaseStep`: tenta as criaturas na ordem do índice até uma dar passo.
  - Os seguidores usam a regra D5: o tile `follow`, se livre; senão, as metas de melee do predecessor.
  - As criaturas andam até as metas do alvo.
  - `takenBy` monta uma lista e responde com `list.some` (busca linear).

**Alcançabilidade:**
- `staticReachability`: rótulos de componente, O(1) por consulta quando o mapa tem ≤ 4096 tiles de pé.
- `blockedNow`: o próprio `stepToward`, com a ocupação viva.

### 2.2 Canary baseline (S7 = S3)

**Estrutura de busca e desempate**
- `AStarNodes` é uma tabela fixa de **512 nós**, com aberto e fechado marcados por flag.
- `getBestNode` é uma **varredura linear**, com SIMD (AVX-512, AVX2, SSE4.1, SSE2) ou escalar.
- **O desempate depende do conjunto de instruções compilado** (astarnodes.cpp:91-203):
  - o caminho escalar fica com o **menor índice** entre os nós empatados;
  - os caminhos AVX2/SSE ficam com a **menor *lane*** (índice mod 8 ou mod 4) entre os empatados, o que dá índices diferentes;
  - logo, a mesma posição pode gerar caminhos diferentes em binários diferentes. (Verificado por leitura; não executado.)
- Os campos têm nomes trocados: `f` guarda o custo acumulado e `g` guarda a heurística (astarnodes.cpp:78-86).

**Heurística: inadmissível**
- Fórmula: `8·((dX−sX)+(dY−sY)+max(dX,dY))`, contra o **tile do alvo** (map.cpp:1138; :1332 na variante `Cond`).
- Por que é inadmissível: o termo `−8(sX+sY)` é constante numa busca e só desloca todos os `f` igualmente. O termo efetivo é `8·(dX+dY+max(dX,dY))`.
  - Num passo cardinal que reduz `dX` em 1 e também reduz o `max`, esse termo cai **16**, enquanto o custo do passo é **10**.
  - Num passo diagonal, o termo cai até **24**, abaixo do custo **35** (`getMapWalkCost`: `(2−1)·25 + 10`, astarnodes.cpp:276). A violação está no passo cardinal.
  - A queda maior que o custo, no passo cardinal, viola a consistência. Somada sobre um caminho reto de `n` passos, a heurística chega a **16n**, contra um custo real de **10n**: superestima.
  - Resultado: o A* do Canary não garante o caminho mais barato.

**Vizinhos expandidos:** depois do primeiro nó, só **5 vizinhos "para frente"**; os 3 do lado do pai ficam de fora.
- Ordem dos vizinhos: map.cpp:1010-1012.
- Corte para frente: map.cpp:1014-1023.
- Seleção: map.cpp:1072-1105.

**Perseguição** (`getPathSearchParams`, creature.cpp:1121-1127)
- `maxSearchDist = 12`, em Chebyshev a partir da origem.
- `clearSight = true`: a meta precisa de linha de visão até o alvo.
- As metas ficam a distância exatamente 1.
- A busca roda até esvaziar ou até a tabela de 512 nós encher; encher sem achar meta é falha.
- O teto de **100 nós fechados** (map.cpp:1147, :1341) vale **só quando `maxSearchDist = 0`**, isto é, não na perseguição.

**Ocupação no planejamento (corrige F-00-04)**
- `getPathfindingTile` chama `Tile::queryAdd(…, FLAG_PATHFINDING)`.
- **Para monstro:** qualquer criatura não-fantasma no tile devolve `NOTENOUGHROOM`, ou seja, **bloqueio rígido**.
  - Exceção: o monstro tem `canPushCreatures` e todas as criaturas no tile são monstros empurráveis que não são invocações de jogador (tile.cpp:674-692).
  - Só nessa exceção o tile entra na busca e paga o `+40` de `getTileWalkCost`.
- **Para jogador:** criatura bloqueia, salvo `canWalkthrough` — zonas sem PvP ou de proteção, nível de proteção, fantasma, familiar (tile.cpp:733-739, player.cpp:1546-1590).
- **Nos dados do baseline**, em 1.674 arquivos `.lua` de monstro:
  - `canPushCreatures = true` em 1.052;
  - `pushable = false` em 1.530 (o padrão é `true`, monsters.hpp:137-139).
- Conclusão: **o caso comum do Canary também é bloqueio rígido**. O "custo de criatura" existe para **empurrar** (deslocar o ocupante), mecânica que o GI não tem.

**Outros custos e bloqueios:** campo nocivo `+180`. Tiles com `TILESTATE_FLOORCHANGE` ou `TELEPORT` bloqueiam o planejamento.

**Linha de visão** (`checkSightLine` :845-948; `isSightClear` :950-998)
- Usa uma reta horizontal/vertical, ou a linha de Wu/Abrash em ponto fixo de 16 bits.
- É **canônica**: troca as pontas para sempre andar no mesmo sentido.
- Tem uma exceção: se o tile bloqueado é encontrado quando o cursor já está a ≤ 1 do destino, a visão é **liberada** (:905-908, :936-939).
- Um alvo adjacente é sempre visível.

### 2.3 TFS (S4)

- **Fila:** `std::priority_queue` ordenada só por `f`, com um conjunto `visited` (exclusão preguiçosa).
- **Chave do heap corrompida:** ao achar caminho melhor para um nó que já está na fila, o código **muda `f`/`g` no próprio nó sem reinseri-lo** (map.cpp:808-813). A ordem do heap fica inválida para esse nó.
- **Desempate:** empates em `f` ficam na ordem não especificada do `priority_queue`.
- **Heurística** `dx² + dy²` (map.cpp:666-671), contra custo 10 por passo cardinal e 25 por diagonal. A meta é a casa adjacente ao alvo, então a referência é o custo até ela:
  - numa reta, `n² > 10(n−1)` a partir de **n ≥ 9**;
  - na diagonal (n, n), dois passos cardinais (20) saem mais baratos que um diagonal (25), então o custo real é `20(n−1)`, e `2n² > 20(n−1)` também a partir de **n ≥ 9**.
  - Ela é inadmissível a partir de ~9 tiles. Corrige a revisão 1 ("> ~3") e o primeiro reparo ("~11 / ~13"). Não há modelo do TFS no experimento, e a chave corrompida e a poda também podem impedir o ótimo.
- **Custos:** diagonal **25** (não 35), criatura `+30`, campo `+180`.
- **Tetos:** 121 iterações e 181 nós.
- **Poda:** a regra de "visão limpa" descarta vizinhos "atrás" e "além" do alvo (map.cpp:745-786).

### 2.4 OTCv8 (S5) e bots

**OTCv8 `findPath`**
- A* com `float`, heurística euclidiana, diagonal ×3, custo pela velocidade do chão.
- Criaturas são puladas, salvo com `PathFindAllowCreatures` (e então custam o mesmo que tile livre).
- Aceita entradas repetidas na fila; não fecha nós.

**OTCv8 `newFindPath`:** soma o termo heurístico ao **custo acumulado** (map.cpp:1173), portanto não é A*. Teto de 50.000.

**vBot (S8, MIT)**
- Faz **duas buscas**: uma ignorando criaturas e outra respeitando-as (actions.lua:335-370; stand_lure.lua:89-90).
- Só trata o caso como "preso por monstro" quando a primeira busca acha caminho e a segunda não.
- É a mesma separação que o GI já tem entre `staticReachability` e `blockedNow`.

**nExBot (S1, só conceito)**
- *Jitter* "humanizado" no tempo do passo e suavização anti-zigue-zague.
- São irrelevantes para um servidor determinístico. A oscilação que o anti-zigue-zague trata aparece nos nossos braços com peso (§3.1).

## 3. Método do experimento EXP-02-1

**Partes do experimento:**
- **A** — consultas isoladas de `stepToward`.
- **B** — simulação multiator no modelo do beat do GI, sem combate.
- **C** — linha de visão.
- **D** — custo do predicado de ocupação.
- **Controle negativo da memória** — arquivo separado, `memo_negative.mjs`.

**Hardware e software:** 4 vCPU Intel Xeon 2,30 GHz, 16 GB de RAM, Linux 6.18, Node 22.23.5 (V8 12.4).

**Como a rodada final foi executada:**
- A rodada final rodou em **4 processos simultâneos** (A+C+D num processo, B dividido em três), 19:39–20:36 UTC.
- A primeira tentativa numa execução única estourou o limite de 2 h.
- `merge.mjs` recompõe o resultado. Para provar que fragmentar não muda nada, o modo rápido rodou das duas formas — execução única e fragmentos recompostos — e o recorte determinístico teve o mesmo hash (`455e3c43…`).
- **Consequência:** os tempos foram medidos com as 4 vCPUs ocupadas e sem isolamento. Eles servem para comparar braços na mesma tabela, não para comparar com outra máquina.

**Parte A — amostra e medição**
- Mapas: 4 tamanhos (32², 67×37, 128², 256²), com 20% de paredes, 1% de tiles só `blockPathFind` e uma ilha murada.
- Casos: alcançável e inalcançável; 0, 16 ou 64 tiles ocupados.
- Volume: **400 consultas por célula** (24 células, 9.600 consultas).
- Aquecimento: 200 chamadas por braço.
- Medição: **3 repetições**, com a ordem dos braços girando a cada consulta; tempo por chamada com `process.hrtime.bigint`.
- Distribuição reportada: média, p50, p90, p99 e máximo.

**Parte B — amostra e medição**
- Cenários: 14 (2 solo, 4 de party em sala aberta, 3 de corredor, 2 com alvos ilhados, **2 na geometria real de `map.rookgaard.sewers`**, compilada em tempo de execução pelo `compileMap` do GI, **com população sintética**, 1 em 128²).
- Braços: 11 por cenário.
- Sementes: **20 por cenário** (101–120). Cada combinação tem uma execução de aquecimento descartada (semente 999) e uma reexecução da semente 101 que confere a reprodutibilidade.
- Total: 14 × 11 × 20 = **3.080 execuções medidas**, mais as de aquecimento, reprodutibilidade e contenção.
- Métricas: latência de cada beat e CPU por execução.
- Rastro: hash sha256 de **todos os eventos de movimento** (beat, quem, tile) mais as posições finais. Na revisão 1 o rastro era só o estado final.

**Sementes de todas as partes:** listadas em `evidence/RD-02/EXP-02-1_hashes.txt`.

**O que é garantido por construção, e não medido:** o harness recusa movimento ilegal e sobreposição.
- `illegal_total = 0` e `overlap_total = 0` mostram que o harness funcionou.
- Eles **não** provam que os planejadores evitam esses erros sozinhos.

**Obstáculos dinâmicos são só unidades em movimento.** O modelo não tem portas, campos, criaturas que nascem ou morrem, nem mudança de mapa. Isso foi coberto à parte pelo controle negativo da memória (§3.4).

**Limites do modelo do beat** (detalhes em §8)
- Sem combate e sem targeting: o alvo de cada criatura é fixado no nascimento.
- Sem mortes, sem P5/`blockedNow` e sem velocidade de chão.
- Durações de passo escolhidas pelo laboratório: atores 4 beats, criaturas 3–8, diagonal ×3.

## 4. Respostas às perguntas prioritárias

### 4.1 F-00-04 — bloqueio rígido × ocupação com peso
O R&D-00 registrou "o Canary trata criatura como custo +40".
- A leitura completa mostra que **isso só vale para monstros que empurram outros monstros empurráveis**. No resto, Canary e GI coincidem: bloqueio rígido.
- O `+40` não significa "planejar através de um tile temporariamente ocupado e esperar". Significa "planejar através e **deslocar** o ocupante" — e o GI não tem empurrão.
- O source map da fase 3.5 do GI (tabela :270) registrou essa diferença como deliberada, mas não registrou que o `queryAdd` já bloqueia no planejamento. F-02-01 corrige isso.

O experimento testou mesmo assim a ideia do Diretor — **peso no planejamento, legalidade na execução** — em três formas:
- `W40_PURE`: tile ocupado custa +40 em qualquer ponto do caminho. Se o primeiro passo cair num tile ocupado, o ator **espera**.
- `W*_HYBRID`: o primeiro passo nunca é um tile ocupado; os ocupados mais adiante custam +10, +40 ou +160.
- Nos dois casos, **planejar através nunca virou permissão de mover**:
  - o passo executado sempre passou pela checagem de ocupação real;
  - `waitsOnOccupied` conta as vezes em que o plano esbarrou nisso;
  - mover ilegalmente era impossível por construção.

Resultado (médias de 20 sementes; engajamento = fração de criaturas alcançáveis adjacentes ao alvo no fim):

| Cenário | GI | W40_PURE | W40_HYBRID | W10_HYBRID | W160_HYBRID | Travas (GI → híbridos) | Oscilação A→B→A (GI → W40H / W10H / W160H) |
|---|---|---|---|---|---|---|---|
| Party 4, 4 criaturas | 0,950 | 0,988 | 0,975 | 0,950 | 0,950 | 0 → 0 | 3,0 → 3,2 / 12,2 / 3,0 |
| Party 4, 16 criaturas | 0,344 | 0,353 | 0,353 | 0,356 | 0,344 | 0 → 0 | 11,5 → 11,9 / 102,2 / 10,7 |
| Party 4, 32 criaturas | 0,184 | 0,181 | 0,181 | 0,184 | 0,184 | 0 → 0 | 21,7 → 32,9 / 48,8 / 24,5 |
| Corredor, party 4 + 4 | **0,363** | 0,163 | 0,163 | 0,150 | 0,163 | 4 → 5–6 | 1,4 → 2,8 / 2,6 / 2,6 |
| Corredor, party 4 + 8 | **0,244** | 0,094 | 0,094 | 0,088 | 0,094 | 5 → 5 | 1,5 → 12,5 / 13,7 / 12,9 |
| Corredor, party 4 + 16 | **0,084** | 0,047 | 0,047 | 0,044 | 0,053 | 5 → **0** | 2,1 → **149 / 190 / 167** |
| **Esgotos (geometria real, pop. sintética), 4 + 8** | 0,356 | 0,319 | 0,356 | 0,325 | 0,356 | 14 → **0** (W40P: 15) | 3,6 → **395 / 501 / 410** |
| **Esgotos (geometria real, pop. sintética), 4 + 16** | 0,197 | 0,172 | 0,184 | 0,163 | 0,188 | 14 → **0** (W40P: 17) | 4,5 → **968 / 1.373 / 911** |
| 128², party 4 + 16 | 0,406 | 0,397 | 0,403 | 0,419 | 0,406 | 0 → 0 | 8,6 → 11,0 / 55,8 / 8,7 |

O que os números dizem:
- **Sala aberta:** o peso muda o engajamento dentro do ruído (desvio padrão de 0,03 a 0,22 entre sementes).
- **Corredores sintéticos:** o engajamento cai **37–64%**. As criaturas passam a planejar "através" da fila e entram no corredor em vez de esperar ou contornar.
- **Esgotos (geometria real, população sintética):** o engajamento fica igual ou um pouco pior (−0 a −17%).
- **A troca observada é de *deadlock* por *livelock*:**
  - nos esgotos e no corredor com 16 criaturas, os híbridos eliminam as travas estáveis (14 → 0 e 5 → 0 de 20 execuções);
  - mas o sistema deixa de assentar: nos esgotos só 1–8 de 20 execuções ficam estáveis no fim (16 de 20 no corredor com 16), contra 20 de 20 no GI;
  - e a oscilação sobe para 149–1.373 vaivéns por execução;
  - **nenhum peso evita isso**: o +160 oscila tanto quanto o +40 (167 contra 149 no corredor; 911 contra 968 nos esgotos). A revisão 1 atribuía a oscilação ao peso baixo (+10); isso estava errado.
- **`W40_PURE`** acumula milhares de esperas sobre tile ocupado (2.794 por execução no corredor com 16; 7.919 nos esgotos com 16) e trava tanto quanto o GI.
- **`W160_HYBRID`** reproduziu o rastro exato do GI em 3 cenários (solo com 4, party com 4, 2 ilhados). Com peso alto e pouca disputa, o caminho escolhido é o mesmo.

**As travas do GI nos esgotos com população sintética** (14 de 20 execuções) são um resultado novo da revisão 2. Com a **população autorada** (solo, uma sala por vez, 1–4 ratos), não houve nenhuma trava (§4.10).
- Na porta de 1 tile entre as regiões, criaturas bloqueiam umas às outras e ficam estáveis com meta livre do outro lado.
- O modelo não tem P5 (`blockedNow` → troca de alvo) nem mortes. No GI real, as duas coisas desfazem parte dessas travas. **O número é um limite superior.**

**Conclusão: manter o bloqueio rígido (KEEP), com confiança MÉDIA.** Fundamentos:
1. É o comportamento comum do baseline que o GI transcreve (paridade).
2. O GI não tem empurrão, única mecânica que dá sentido ao `+40` do Canary.
3. O peso troca travas por oscilação sem ganho de engajamento.
4. Toda variante não exata muda o comportamento do solo VERIFIED (§6.2).

A confiança é MÉDIA, e não ALTA, porque o modelo não tem mortes, P5 nem combate. Numa simulação com essas peças o balanço poderia mudar. Ocupação com peso só faria sentido junto de uma mecânica de empurrão, que é decisão de produto e fica fora do R&D-02.

### 4.2 F-00-05 — custo do planejador
Consultas isoladas, 400 por célula. Valores em µs, p50 (média / p99 entre parênteses), sob carga de 4 processos:

| Mapa, caso (16 ocupados) | GI real | HEAP (mesma ordem, rascunho no módulo) | HEAP_PURE (rascunho por chamada) | Ganho p50 HEAP | Ganho p50 HEAP_PURE |
|---|---|---|---|---|---|
| 32×32, alcançável | 125 (232 / 1.400) | 41 (59 / 256) | 48 (65 / 252) | ~3,0× | ~2,6× |
| 67×37, alcançável | 373 (793 / 5.806) | 97 (135 / 634) | 101 (140 / 582) | ~3,9× | ~3,7× |
| 128×128, alcançável | 5.810 (15.218 / 157.664) | 655 (884 / 3.735) | 705 (948 / 3.874) | ~8,9× | ~8,2× |
| 256×256, alcançável | 53.519 (64.059 / 183.660) | 2.511 (2.343 / 5.400) | 2.807 (2.678 / 7.713) | ~21× | ~19× |

**De onde vem o custo do GI**
- É dominado pela varredura da fronteira. Em 67×37 alcançável, cada chamada faz em média:
  - 154 expansões;
  - 7.940 nós varridos (~52 por expansão);
  - 49.016 avaliações de heurística.
- A complexidade é O(E·|aberto|·|metas|).

**Equivalência exata** (`mism_*` = número de consultas que divergiram)

| Comparação | Divergências em 9.600 consultas |
|---|---|
| HEAP: passo devolvido (`mism_heap`) | 0 |
| HEAP_PURE: passo devolvido (`mism_heap_pure`) | 0 |
| HEAP: número de expansões, **conferido consulta a consulta** (`mism_expanded_per_query`) | 0 |
| Réplica instrumentada do GI (`giReplica`) contra o GI real (`mism_replica`) | 0 |

O HEAP usa um heap binário com a **mesma ordem total (f, g, índice)**, conjunto fechado, carimbo de geração e heurística guardada por nó.

**Otimalidade:** o A* do GI devolveu sempre o custo **ótimo** contra Dijkstra exato (`gi_suboptimal = 0` em todas as células).

**Memória** (achado novo da revisão 2)
- **Pico da fronteira** (`peakOpen`): média de 33–56 nós em 32²/67×37; ~171 em 128² alcançável; ~290 em 128² inalcançável; 352–478 em 256². Máximo observado: 740.
- **Inserções no heap por chamada** (`entries`): média de 189–9.053; máximo 9.667.
- **Rascunho do HEAP:** 7 vetores tipados de 4 bytes por tile, ou seja, **28 B por tile**:

| Mapa | Rascunho |
|---|---|
| 67×37 | ~69 KB |
| 128² | ~459 KB |
| 256² | **~1,8 MB** |

- No braço `HEAP`, esse rascunho é **estado mutável no nível do módulo**, reaproveitado entre chamadas. Isso conflita com a pureza do motor do GI (funções puras sobre o estado durável).
- O braço `HEAP_PURE` aloca o rascunho a cada chamada. Custa **+4% a +26% no p50**, mais nos mapas pequenos (onde a alocação pesa mais que a busca), e mantém o ganho de 2,6–19×.
- **Onde o rascunho deve morar** é uma questão de arquitetura e determinismo, e não é o laboratório que a decide: **ESCALATE_PRINCIPAL ao `technical-director`**. As opções são: (a) pura, por chamada; (b) ligado ao contexto da run, não compartilhado entre runs; (c) cache de módulo.
- **A medição de alocação por `heapUsed` não serve para o HEAP.** Os `ArrayBuffer` dos vetores tipados ficam fora do heap do V8 e não entram nessa conta. O piso de **8.671 B** dos braços com guarda é o custo do próprio instrumento, não da guarda. Por isso a memória acima é dada pela análise, não pela medição.

### 4.3 Inalcançável (levado do R&D-01) e a guarda estática
**Custo de uma busca sem saída no GI** (p50, sem rótulo estático): ~2,4–3,3 ms em 32², ~11–12 ms em 67×37, **~59–67 ms em 128²** e ~99–104 ms em 256². Em média, ~74–103 ms em ≥ 128². A busca esgota o componente ou o teto de 4096.

**Guarda estática exata**
- **Como funciona:** os componentes de tiles "through" são rotulados uma vez por mapa compilado. Se nenhuma meta toca um componente vizinho da origem, a resposta é `null` sem buscar.
- **Resultado:** 0 divergências em 9.600 consultas (`mism_guard = 0`). O custo cai para **~3–9 µs** em qualquer tamanho.
- **Por que nunca muda um resultado:**
  - o interior de um caminho é todo de tiles "through", ligados entre si, então fica dentro de **um** componente;
  - esse componente é vizinho da origem (primeiro passo) e de uma meta (último passo);
  - a ocupação só **remove** tiles da busca, nunca adiciona;
  - logo, se não há caminho estático, não há caminho dinâmico.

**No modelo do beat (ablação, CPU por execução, ms, média ± desvio padrão de 20 sementes):**

| Cenário | GI real | HEAP | HEAP + guarda | HEAP + memória | Ambos (GI_OPT) | Quem dá o ganho |
|---|---|---|---|---|---|---|
| Solo, 4 criaturas | 107 ± 60 | 13 ± 6 | 11 ± 4 | 12 ± 5 | 14 ± 6 | heap |
| Party 4, 16 criaturas | 372 ± 149 | 73 ± 25 | 70 ± 25 | **84 ± 28** | 73 ± 23 | heap (memória **piora** ~15%) |
| Party 4, 32 criaturas | 793 ± 494 | 176 ± 101 | 194 ± 111 | **196 ± 96** | 173 ± 81 | heap (memória e guarda dentro do ruído ou piores) |
| 128², party 4 + 16 | 46.307 ± 30.958 | 2.449 ± 1.424 | 2.421 | 2.372 | 2.177 ± 1.309 | heap (~19×) |
| 2 ilhados + 4 | 818 ± 306 | 137 ± 45 | **21 ± 6** | 138 ± 50 | 24 ± 13 | guarda |
| 8 ilhados + 4 | 3.263 ± 1.122 | 465 ± 150 | **33 ± 10** | 475 ± 156 | 29 ± 9 | guarda |
| Corredor, 4 + 16 | 1.393 ± 1.666 | 624 ± 712 | 604 ± 688 | **140 ± 93** | 137 ± 92 | memória |
| Esgotos (geom. real, pop. sintética), 4 + 8 | 1.527 ± 1.030 | 838 ± 556 | 843 ± 570 | **51 ± 30** | 52 ± 30 | memória (~16× sobre o heap) |
| Esgotos (geom. real, pop. sintética), 4 + 16 | 3.300 ± 2.083 | 1.725 ± 1.092 | 1.677 ± 1.038 | **136 ± 82** | 145 ± 85 | memória (~13× sobre o heap) |

**Leitura da ablação:**
- Em sala aberta, quem ganha é o **heap**.
- Com alvos ilhados (caso raro nos mapas reais), ganha a **guarda**. O compilador do GI já garante que todo *spawn* é estaticamente alcançável a partir da entrada (`assertProgressionReachable`).
- Em corredores e nos esgotos com população sintética, ganha a **memória de falha** (~4,5–16× sobre o heap; o "~30×" só aparece contra o GI real). Nesses casos as criaturas bloqueadas refazem a mesma busca nula a cada 50 ms.
- Fora desses casos, a memória **não ajuda ou atrapalha um pouco**: custa uma chave de texto por consulta.
- O "até 111×" da revisão 1 comparava GI real com GI_OPT no cenário de 8 ilhados. Esse cenário é raro e o ganho vem quase todo da guarda. A revisão 1 inflou o número.

### 4.4 A memória de falha: o que ela precisa observar (correção da revisão HIGH, item 2)
A memória pula uma busca quando "nada que a busca lê mudou desde a última falha deste mover para estas metas". No harness, o contador de versão subia em toda chegada e partida. **Isso basta no modelo, porque o modelo não tem outras mudanças. Não basta no GI real.**

No GI real, o resultado da busca depende de mais entradas:
- de `takenBy` (`party-hunt.ts` :277-291) ou de `occupied` (`hunt.ts` :1826), que mudam também quando:
  - uma unidade fica caída ou volta (`isActive`: `isDowned`, `health > 0`);
  - uma criatura morre (`health <= 0`) ou nasce/ganha posição (*spawn*, `arbitrateSpawn`);
  - uma reserva `movement` é criada, cancelada ou trocada;
- das metas (posição do alvo e troca de alvo pelo targeting, P5);
- do mapa compilado e da sala (troca de região).

**Controle negativo** (`memo_negative.mjs`, `evidence/RD-02/EXP-02-1_memo_negative.json`, com o `stepToward` real):
- Cenário: um corredor; a criatura X está parada no meio dele; a criatura B tenta passar; **X morre no beat 40**.

| Política | Onde B engaja | Rastro |
|---|---|---|
| Sem memória (GI hoje) | beat 144 | referência |
| Memória com versão só de movimento | **nunca** — o `null` velho fica para sempre, 299 buscas puladas | **diverge** |
| Memória com versão em toda mudança de entrada | beat 144 | **idêntico** à referência |
| Os três, sem a morte (controle) | — | idênticos |

**Exigência para qualquer proposta de memória:**
- a versão sobe em **toda** mutação de entrada: posições, reservas, conjunto vivo/ativo/caído, *spawn* e *despawn*, sala e mapa;
- ou a chave é um hash dessas entradas;
- o teste negativo "morte que libera o corredor" é obrigatório;
- a memória é descartável: nunca persistida, e recalculada igual depois de qualquer fronteira de liquidação.

### 4.5 R-01-5 — linha de visão e alcance
**Simetria** (20.000 pares aleatórios a distância 2–7, num 67×37 com 20% de paredes):

| Algoritmo | Pares assimétricos | Pares com visão |
|---|---|---|
| Modelo canônico do Canary | **0** (e 0 em 511.920 pares na varredura exaustiva 9×9 com um bloqueio) | 40% |
| Bresenham direcional | **1.296 (6,5%)** — A vê B mas B não vê A | 41% |
| Bresenham simétrico (exige as duas direções) | 0 | 38% |
| *Supercover* | 0 | 23% (bem mais restritivo) |

- A forma canônica do Canary é simétrica.
- O Bresenham simétrico e o *supercover* discordam do canônico em 15,7% e 20% dos pares, respectivamente.
- Custo de qualquer método: < 1 µs por par (p99 ≤ 1,1 µs).

**Impacto sobre o alcance** (pares dentro de Chebyshev ≤ r, no modelo canônico, neste mapa sintético denso):

| Alcance | Pares sem visão |
|---|---|
| 2 | 22% |
| 3 | 32% |
| 4 | 40% |
| 5 | 47% |
| 7 | 60% |

No *supercover*, 42–77% dos pares em alcance ficam sem visão. Ou seja: quando o GI tiver ataque a distância, **a linha de visão muda quem pode ser alvo**.

O GI já tem o bit (`BLOCK_PROJECTILE`, `blocksProjectile`), e nada o usa (`space.ts:438-441`).

**Licença:** o modelo canônico do laboratório (`losCanonical`) foi **reescrito do zero** a partir de uma especificação de comportamento (§7). Ele dá o mesmo resultado da versão anterior em 5.623.128 pares (número não reverificável: o script foi descartado; os 20.000 pares da parte C são idênticos aos da revisão 1).

### 4.6 Teto de expansões (4096)
**Tetos encontrados por tamanho de mapa:**

| Mapa | Consultas alcançáveis que voltaram `null` por bater no teto |
|---|---|
| 128×128 | 2–4 de 400 |
| 256×256 | **115–124 de 400** |

- `gi_null_but_reachable` separa esses casos dos verdadeiramente inalcançáveis. Em 256², todos os nulos das células alcançáveis eram cortes do teto; em 128², 2–4 de 2–5 nulos.
- Nos 9.600 casos, 0 consultas voltaram `null` sendo alcançáveis em 32² e 67×37.

**Isso já é semântica documentada do R4.** §6.6.4 da proposta do R4 (`PHASE_4_R4_DESIGN_PROPOSAL.md` :2688):
- "a alcançabilidade reutiliza o planejador verificado";
- um alvo além do limite é **deterministicamente inalcançável**;
- acima de 4096 tiles de pé, o `staticReachability` cai para a busca.

**Consequências:**
- Subir o teto é uma **mudança de semântica**, não uma otimização.
- O único mapa real do snapshot (esgotos, 61×11) não chega perto do teto.
- O ponto não é "corrigir", é **registrar o limite de tamanho de mapa**, a partir de 128² na prática.

**O modelo do Canary** (tabela de 512 nós, raio 12, ordem de vizinhos do Canary, heurística dele), contado só dentro do raio de 12:
- **Caminho mais caro que o ótimo:**
  - 10–15% das buscas em 32² e 67×37 (por exemplo, 26 de 205 e 10 de 98);
  - o excesso de custo foi de +6,5–10,8% em média nesses mapas, e de +2,9–14,3% em todos os mapas.
- **Falso "sem caminho" dentro do raio:** 0–2 de cerca de 200.
- **Tabela cheia:** 3–14 de 400 consultas em 128² e 256².
- Fora do raio de 12, o Canary não persegue. É decisão de design dele.
- **Diferenças declaradas do modelo:**
  - não modela o desempate SIMD, só o escalar;
  - trata *sludge* (`blockPathFind` sem parede) como bloqueio puro;
  - não aplica o teto de 100 nós, que não vale quando `maxSearchDist ≠ 0`.

### 4.7 Conflitos, travas, congestionamento e formação (modelo do beat)
- **Conflitos simultâneos:** a arbitragem por ordem — quem decide antes reserva — mudou o plano de um mover em **0,15 a 14,5 casos por execução** (`contention_mean`). A contagem foi feita numa execução separada, não cronometrada.
- **Travas reais** (estado estável em que uma criatura tem meta livre mas nenhum caminho):

| Onde | Execuções com trava (de 20) |
|---|---|
| Corredores sintéticos | 4–5 |
| **Esgotos (geometria real, população sintética)** | **14** |
| Sala aberta | 0 (o que sobra é saturação, ver abaixo) |

  - **Saturação** = nenhuma meta livre em volta do alvo: 10,5 de 16 criaturas e 26 de 32 em sala aberta.
  - O modelo fixa o alvo da criatura no nascimento. No GI real, o P5 (`blockedNow` → troca de alvo) redistribui parte disso. O modelo **superestima** travas e saturação.
- **Inanição:** criaturas presas atrás de outras no corredor e nos esgotos ficam ociosas quase o tempo todo (`maxIdleBeats_p90` ≈ 790–800 de 800). O experimento não mede ator ocioso com caminho livre.
- **Coesão da formação** (distância de Chebyshev de cada seguidor ao predecessor, média/máximo):
  - 1,9–2,0 / 19 em sala 67×37;
  - 1,25–1,29 / 12 no corredor;
  - **1,08 / 7 nos esgotos**;
  - 3,5 / 34 em 128².
  - O máximo é o seguidor que fica atrás quando o líder corre para a primeira criatura. A regra D5 não produziu sobreposição nem perda do grupo.
- **Campo de distância estático (FIELD).** Calcula um campo por alvo e desce o gradiente pelos tiles livres; testada só a variante gulosa.
  - Ignora a ocupação ao rotear.
  - Engajamento: 0,95 → 0,68 em party 4+4.
  - Cria travas em sala aberta: 12 a 14 de 20 em solo com 16 e em party com 16 ou 32; 19–20 de 20 nos esgotos.
  - **Rejeitado.**
- **Cache de caminho (CACHE).** Guarda o caminho e o reusa enquanto o alvo não muda e o próximo tile está livre.
  - Economiza **0,3–1%** das buscas no corredor e nos esgotos, ~3% em party 4+4 e até ~31% no solo com 4 criaturas.
  - **Muda o comportamento** (rastro diferente em todos os cenários).
  - **Rejeitado como padrão.**

### 4.8 Frequência de replanejamento
- O GI replaneja uma vez por passo iniciado, e uma vez por beat para cada mover que falhou.
- No corredor com 16 criaturas: ~14.100 buscas por 800 beats (17,6 por beat), 99% nulas.
- Nos esgotos com 16: ~12.500 buscas, 99% nulas.
- A memória de falha corta 92–93% delas sem mudar o resultado (dentro do modelo; ver §4.4 para o GI real).

**Latência por beat** (p99 / máximo, µs). O beat é **tempo de jogo** e a liquidação roda offline, então 50 ms não é um prazo de relógio; serve só de régua:

| Cenário | GI real | GI_OPT |
|---|---|---|
| Esgotos 4 + 16 | 9.483 / 17.490 | 3.337 / 6.830 |
| Corredor 4 + 16 | 11.641 / 35.441 | 3.869 / 6.538 |
| 8 ilhados | 116.353 / 179.749 | 721 / 2.745 |
| **128², 4 + 16** | **527.144 / 1.052.652** | 24.810 / 51.083 |

### 4.9 Custo do predicado de ocupação (lista × conjunto)
Por busca, contando a construção do predicado e 400 sondagens (µs):

| Entidades | `list.some` | `Set` |
|---|---|---|
| 5 | **4,5** | 8,3 |
| 20 | 12,7 | 11,9 |
| 40 | 27,1 | **10,8** |
| 80 | 46,8 | **11,4** |

- Por sondagem isolada, o conjunto já ganha com 5 entidades (55 contra 41 ns). Mas, contando a construção, a lista vence até ~20 entidades.
- Os números por sondagem são ruidosos (variam de 20 a 76 ns sem tendência clara).
- **Conclusão:** o conjunto só compensa acima de ~20 entidades (party 4 + 16 criaturas), e o ganho é pequeno perto do custo da busca.

### 4.10 Esgotos com a população autorada (re-verificação da revisão HIGH, achado 1)
Os cenários de party nos esgotos usam a geometria real com população sintética. O produto não admite esse caso: Rookgaard é solo, e o conteúdo põe 1 a 4 ratos por sala, uma sala por vez. Para medir o caso que existe, `sewers_authored.mjs` roda o conteúdo do snapshot como está:
- **Mapa e população:** `map.rookgaard.sewers` e `hunt.rookgaard.sewers`; Main solo na entrada; salas 1..10 em ordem; os ratos da sala nascem nos primeiros *spawns* livres da região (aproximação de `arbitrateSpawn`); a sala seguinte só nasce quando a atual é limpa.
- **Durações de passo reais:** Main nível 1 (speed 110 → 550 ms = 11 beats) e rato (speed 67 → 900 ms = 18 beats), com chão padrão 150, pela curva de `step.ts`.
- **Sem combate:** uma criatura adjacente "morre" depois de 10–39 beats (sorteado por semente).
- **Planejador:** o `stepToward`/`meleeGoals` reais, sem memória e com memória de versão completa (morte e *spawn* incluídos).

| Durações | Execuções que limparam as 10 salas | Travas | Maior ociosidade de uma criatura | Memória com versão completa |
|---|---|---|---|---|
| **Reais** (11 / 18 beats) | **20 de 20** (média de 1.708 beats) | **0** | 57 beats | rastro idêntico; pula 521 de ~830 buscas |
| Do laboratório (ator 4, criatura 3–8) | 16 de 20 | 0 | 77 beats | rastro idêntico |

**Leitura:**
- Com a população e as velocidades autoradas, o planejador do GI não trava nos esgotos **no modelo** (sem combate; morte por temporizador). As travas de §4.1 e §4.7 vêm da população sintética.
- A memória com versão completa ficou exata também com mortes e *spawns* (controle positivo do §4.4).
- **Hipótese nova (H), só com as durações do laboratório:** nas 4 execuções em que a criatura sorteou a mesma duração de passo do ator (4 beats), os dois ficaram rodando em volta de um pilar (x = 3, y = 3–4) num ciclo de 2 passos, sem nunca ficarem adjacentes, até o limite de 6.000 beats. A perseguição é simétrica e simultânea: cada um mira onde o outro está. Com as durações reais (11 contra 18) isso não aconteceu. Se uma criatura do conteúdo tiver a mesma duração de passo do Main, o ciclo pode existir no GI. Não foi testado; fica como F-02-18.

## 5. Determinismo
- **Reprodutibilidade:** todos os braços foram reproduzíveis. Mesma semente ⇒ mesmo rastro completo de movimento (`reproducible = true` nas 154 combinações).
- **Braços exatos** (HEAP, HEAP_GUARD, HEAP_MEMO, GI_OPT): deram o **mesmo rastro do GI real em 14/14 cenários × 20 sementes**, incluindo a geometria real dos esgotos e 128².
- **Braços não exatos:** os braços com peso, o campo e o cache mudam o rastro, como esperado. O W160_HYBRID coincidiu com o GI em 3 cenários.
- **RNG:** nenhum braço consome RNG. O movimento do GI não sorteia nada, e as otimizações exatas também não.
- **Comparação com as referências:**
  - o Canary não é portável no desempate (depende do conjunto de instruções);
  - o TFS não especifica o desempate e corrompe a chave do heap;
  - o OTCv8 usa `float`;
  - **o GI é o único dos quatro com ordem total inteira e portável.**

**Prova de equivalência do HEAP com o `stepToward`.** Os passos que fazem o mesmo passo e a mesma contagem de expansões valerem para qualquer entrada:
1. **A heurística é consistente.** Um passo cardinal muda a Manhattan de cada meta em no máximo 1, ou seja, `h` cai no máximo **10**, que é o custo do passo. Um passo diagonal muda a Manhattan em no máximo 2: `h` cai no máximo **20**, contra custo **35**. O mínimo sobre as metas preserva a desigualdade. Logo, todo nó sai da fila com `g` final: **nunca há reabertura**, e o conjunto fechado do heap não muda nada.
2. **Mesma ordem de saída.** Os dois retiram o mínimo pela mesma ordem total (f, g, índice). Com ordem total não há empate a resolver. A varredura do GI e o heap escolhem o mesmo nó a cada iteração, desde que as entradas da fronteira sejam as mesmas.
3. **Mesmas entradas na fronteira.** O heap faz exclusão preguiçosa e só insere de novo um nó quando há **melhora estrita** de `g`; o GI só troca `g` sob a mesma condição. Entradas velhas são descartadas ao sair, sem expandir.
4. **Mesmo teto.** O teto conta só as retiradas válidas, incluindo a origem e a meta, como no GI. Os dois param na mesma iteração.
5. **Mesmo primeiro passo.** O pai é atualizado na mesma ordem de vizinhos (`STEPS`) e só em melhora estrita. A reconstrução volta pelo mesmo pai até o mesmo primeiro passo.
6. **Mesmas isenções.** Metas isentas de `blockPathFind` e de `blocked` pela mesma regra.
7. **Guarda monotônica.** Ver §4.3: ocupação só remove tiles, e o interior de um caminho mora num único componente "through" vizinho da origem e de uma meta.

O experimento confirma a prova (0 divergências de passo e de expansões por consulta). Mas **a prova, não o experimento, é o que sustenta "qualquer entrada"**.

## 6. Compatibilidade com o R4 e regressão do solo

### 6.1 Fatias 3d-β, 4 e 5
- **Condição 2 do slice 3c** (`PHASE_4_R4_SLICE3C_DESIGN.md` :158-160): congela o contrato de sorteios (Q1/Q7) e o timer (Q2). **Ela não fala de movimento.**
  - Estender o mesmo cuidado ao movimento é **inferência do laboratório**. O raciocínio: depois da primeira execução de party gravada (fatia 5), uma mudança de caminho muda eventos e posições, e quebraria replays e liquidações em k partes.
  - O documento não diz isso.
- **PTY9 e PTY10** ainda **não estão registrados**. Não podem servir de prova hoje.
- **3d-β** (listas SELF/ALLY, taunt, cura) não toca o planejador.
- **4** (recompensas) não depende dele.
- **5** (superfície, grace, `ACTOR_DOWNED`) é onde a primeira execução de party fica gravada.
- **T8 HOLD:** o kernel de party segue fora de produção; nada aqui propõe destravá-lo.

### 6.2 O solo VERIFIED usa o mesmo planejador (correção da revisão HIGH, item 5)
- `stepToward` e `meleeGoals` são os mesmos no solo (`hunt.ts` :1826, :1864) e na party.
- A liquidação do solo é "uma função pura do estado durável" (`PHASE_3_5_IMPLEMENTATION_NOTES.md` :182). Corridas solo em andamento são liquidadas pelo código que estiver no ar.
- Portanto **"antes da fatia 5" não é uma janela livre**: qualquer mudança **não exata** no planejador muda hoje as corridas solo em voo e os goldens do solo.
- **Mudanças exatas** (heap com a mesma ordem, guarda, memória com versão completa) são compatíveis com qualquer fatia, desde que provadas byte a byte pelas suítes que já existem:
  - PTH13–PTH15 em `tests/unit/space.test.ts`; o PTH14 compara com um oráculo exaustivo;
  - `tests/unit/movement-fidelity.test.ts`;
  - `tests/fixtures/hunt-simulation.test.ts`, com golden sobre os esgotos autorados (`engine-determinism.test.ts` não usa mapa e não exercita `stepToward`);
  - `phase-4-r4-k1-solo-equivalence.test.ts`.
- **Mudanças não exatas** (linha de visão no alcance, peso, cache, teto) exigem uma de duas coisas:
  - um **modelo de movimento versionado** gravado na corrida, de modo que a corrida antiga liquide com a regra antiga;
  - ou uma **janela sem corridas em voo**.

### 6.3 Liquidação em k partes
- A memória de falha é um *cache*. Perdê-la numa fronteira de liquidação só faz recalcular o mesmo `null`; ela não precisa ser persistida.
- A guarda estática depende só do mapa compilado, que é imutável por run.

## 7. Licenças
- **Canary, TFS e o fork do PO** (GPL-2.0): só leitura e paráfrase.
  - Os "modelos" de Canary do experimento são código do laboratório. **Não devem ser levados ao GI.**
  - **Correção da revisão HIGH (item 8):** a versão anterior do modelo de linha de visão estava próxima demais de uma transliteração de `checkSightLine`. Foi apagada.
  - No lugar entrou `losCanonical`, reescrito do zero a partir de uma **especificação de comportamento**: reta de Wu/Abrash canônica e a regra "liberado a ≤ 1 do destino".
  - A equivalência foi conferida em 5.623.128 pares (0 diferenças); o script dessa conferência foi descartado junto com o código antigo, então esse número não é reverificável. O que é reverificável: os 20.000 pares da parte C deram resultados idênticos aos da revisão 1.
- **OTCv8, otcv8-dev, OTCR e vBot** (MIT): nada copiado. A ideia de "duas buscas" do vBot já existe no GI.
- **nExBot:** o README mostra um selo "MIT", mas o repositório **não tem arquivo LICENSE**. Por isso fica só em conceitos (citados acima), sem nenhum código.
- **Algoritmos públicos** — linha de Wu/Abrash, Bresenham, *supercover*, heap binário, Dijkstra, rotulação de componentes e mulberry32 — são de domínio público ou de literatura aberta. As implementações são do laboratório.
- O bundle do motor do GI e o `rookgaard.json` ficaram no disco local, fora da pasta compartilhada. A evidência publicada só tem números.

## 8. Limites do experimento
- **Modelo do beat:**
  - sem combate e sem targeting (alvo fixo no nascimento);
  - sem mortes, *spawns* tardios, `blockedNow`/P5 ou velocidade de chão;
  - durações de passo escolhidas pelo laboratório (atores 4 beats, criaturas 3–8, diagonal ×3);
  - os obstáculos dinâmicos são **só unidades em movimento**.
- **Mapas:** sintéticos (10–20% de paredes, 1% de `blockPathFind`) mais a **geometria** de um mapa real do GI (`map.rookgaard.sewers`, 61×11). Nos cenários de party, a população é sintética: 8 ou 16 criaturas em três salas ao mesmo tempo (2–4× a densidade autorada) e uma party de 4 que o produto não admite em Rookgaard (solo, RK1–RK4). A população autorada foi medida à parte (§4.10).
- **Ruído das medições:** os tempos foram medidos com 4 processos em 4 vCPUs compartilhadas. O desvio padrão de CPU por execução chega a 60–120% da média em cenários com travas, porque as sementes diferem muito.
- **FIELD:** só a variante gulosa foi testada.
- **"Cortar ~5× as avaliações de heurística só guardando a heurística":** não foi medido como braço separado. É estimativa a partir de `hEvals/scanned`.
- **Alocação:** os números de `heapUsed` não capturam vetores tipados (§4.2).
- **Rótulos das tabelas:** as células chamadas "alcançável" podem conter algumas consultas inalcançáveis (`gi_null` de 0–5 em 400 nos mapas pequenos). Os campos de otimalidade e de equivalência contam todas elas.

## 9. Rastreio da Review HIGH (revisão 1 → revisão 2)

| # | Gravidade | Item | Onde foi tratado |
|---|---|---|---|
| 1 | BLOCKER | Evidência ausente; falta `gi_null_but_reachable` | `evidence/RD-02/` (JSON, recorte determinístico, hashes, comandos, sementes); §4.6 |
| 2 | MAJOR | Invalidação da memória incompleta para o GI real | §4.4 (lista de entradas, controle negativo com morte, exigência) |
| 3 | MAJOR | Ganho da memória exagerado; falta ablação | §4.3 (braços HEAP_GUARD e HEAP_MEMO); R-02-4 rebaixada a condicional; "111×" requalificado |
| 4 | MAJOR | Rejeição do peso depende do modelo | §4.1 (confiança MÉDIA, troca *deadlock* → *livelock*, atribuição do +10 corrigida, esgotos) |
| 5 | MAJOR | Regressão do solo | §6.2; F-02-15 marcado como inferência |
| 6 | MAJOR | Memória não reportada; rascunho do módulo | §4.2 (`peakOpen`, `entries`, 28 B/tile, HEAP_PURE, ESCALATE_PRINCIPAL; piso de 8.671 B explicado) |
| 7 | MAJOR | Metodologia | §3 (geometria real, 128², aquecimento, latência por beat, sementes, obstáculos dinâmicos declarados, fragmentação provada) |
| 8 | MAJOR | Transliteração do LoS | Reescrito; §7 |
| 9 | MINOR | Ordem de vizinhos do modelo; *sludge*; teto de 100 | Ordem corrigida no código; §4.6 e §2.2 |
| 10 | MINOR | Denominador | §4.6 (dentro do raio: 10–15%; +6,5–10,8% / +2,9–14,3%) |
| 11 | MINOR | Limiar do TFS; argumento do Canary | §2.3 (n ≥ 11 / 13, superado por §9.1/R5: ~9 tiles); §2.2 (termo efetivo) |
| 12 | MINOR | Números | ~66–125 ms (agora ~59–104 ms p50); CACHE 0,3–31%; 1.674 arquivos; "a partir de 128²"; execuções recontadas |
| 13 | MINOR | Garantias por construção; rastro; coesão; variância; expansões; "~5×"; FIELD | §3; rastro completo; coesão §4.7; desvio padrão nas tabelas; `mism_expanded_per_query`; §8 |
| 14 | MINOR | Prova de equivalência | §5 |
| 15 | MINOR | R-02-6 já é semântica do R4 | §4.6 |
| 16 | MINOR | `takenBy`: incluir construção | §4.9 (a lista vence até ~20) |
| 17 | NIT | `isSightClear` :998; selo do nExBot; W160 = GI em 3; "alcançável" contém inalcançáveis | §1, §7, §4.1, §8 |

### 9.1 Re-verificação (Review HIGH, segunda rodada)
| # | Gravidade | Item | Onde foi tratado |
|---|---|---|---|
| R1 | MAJOR | Esgotos: geometria real, população sintética e impossível no produto | Rótulo corrigido em §3, §4.1, §4.3, §4.7, §8 e nos achados e recomendações; cenário autorado novo (§4.10, `EXP-02-1_sewers_authored.json`) |
| R2 | MINOR | Ganho da memória sobre o heap | ~4,5–16× (§4.3; F-02-08) |
| R3 | MINOR | Custo da variante pura; opção (b) | +4–26% (§4.2); (b) reformulada |
| R4 | MINOR | Números residuais | +6,5–10,8%; estáveis no corredor com 16 = 16/20; nulos em 128² e 256²; `entries` mínimo 189 |
| R5 | MINOR | Limiar do TFS | ~9 tiles; frase não medida retirada (§2.3) |
| R6 | MINOR | "Nenhum ator parado com caminho livre" | Retirado (não medido) |
| R7 | NIT | `engine-determinism`; PTH15; 5.623.128 pares | §6.2; §2.1; §7 |

