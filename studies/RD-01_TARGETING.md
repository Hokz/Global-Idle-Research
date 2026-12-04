# R&D-01 — Targeting e retargeting

Status: **REVIEW_READY — aguardando validação do Diretor** (2026-12-02). Revisão independente HIGH: CHANGES_REQUIRED (13 apontamentos, nenhum bloqueador) → todos tratados nesta revisão 2; ver §8.
Autorização: decisão do Diretor "R&D-00 ACCEPTED / GO R&D-01" (2026-12-02 15:32 UTC).
Fontes: S1 nExBot `19632d41`, S2/S8 vBot 4.8 (dentro de otclientv8 `aacfe3f1`), S3 Canary `666a60f6`,
S4 TFS `1561fa91`, S5 otcv8-dev `3d321395`, **S7 baseline `Hokz/canary@f6b81a85` (referência primária
de regras, decisão 1 do Diretor)**, GI snapshot `112a753f`.
Rótulos: **V** = verificado no código citado ou medido; **H** = hipótese.

> Regra de leitura: nenhuma linha de código externo foi copiada. Fórmulas e constantes aparecem como
> paráfrase com arquivo e linha. A regra do GI que importa aqui é **produto**: "a política de alvo é
> estratégia do jogador, persistida e validada" (`PHASE_4_SPEC.md` §11.1, `LOCKED`) e os valores de
> política já aprovados pelo PO são `FIRST_IN_REACH` (hoje), `ASSIST_FRONTLINE` e
> `LOWEST_HEALTH_IN_REACH` (PO-Q7 = A, para R5; §11.5). Este estudo **não propõe política nova**.

---

## 1. Dois problemas diferentes

| Problema | Quem decide no GI | Referência natural |
|---|---|---|
| **A. Alvo do ator** (o personagem do jogador escolhe em quem bater) | tática persistida (`tactics.ts`), executada no servidor | bots (vBot, nExBot): é exatamente o que um bot decide pelo jogador |
| **B. Alvo da criatura** (o monstro escolhe qual ator atacar) | regra do mundo (`party-targeting.ts`) | servidores (Canary baseline, Canary atual, TFS) |

Misturar os dois foi o erro mais comum nas fontes: os bots modelam o **adversário** (nExBot `monster_ai.lua`)
para escolher o próprio alvo; os servidores não têm "alvo do jogador" algum.

---

## 2. Implementações reais — fluxo e algoritmo

### 2.1 Canary baseline S7 (`f6b81a85`) — alvo da criatura (V)

Fluxo por *think* de 1000 ms (`creature.hpp:47` `EVENT_CREATURE_THINK_INTERVAL = 1000` no S3; o mesmo no S4):

`targetDistance` é um atributo do **tipo de monstro** (a distância que ele quer manter; 1 = melee,
`monster.hpp:441`), não a distância até o alvo.

1. `onThink_async` (`monster.cpp:1717-1759`): se não há alvo, ou o alvo ficou inatacável
   (`!canUseAttack`), ou é inalcançável para um melee (`targetDistance <= 1 && !hasFollowPath`), e o
   monstro não tem caminho de follow → `searchTarget(NEAREST)` (ou `RANDOM` no modo de teste de
   fogo amigo). Se está fugindo e não consegue atacar → `searchTarget(DEFAULT)`.
2. `onThinkTarget` (`:2150-2209`): troca periódica. Acumula `targetChangeTicks`; a cada
   `changeTargetSpeed` ms, se não há *challenge* (`challengeFocusDuration`) nem cooldown, sorteia
   `changeTargetChance >= uniform_random(1,100)` e então busca **RANDOM se `targetDistance <= 1`
   (melee), senão NEAREST** — **não** usa os pesos `strategiesTarget`. Essa busca vai pelo caminho
   assíncrono `requestTargetSearchCompute` → `prepareTargetSearchCompute` → `completeTargetSearchCompute`
   (`:1065-1290`), que usa um *ranker* em arquivo separado; o ranker do S7 **não foi extraído** neste
   estudo — o equivalente no S3 é `src/creatures/monsters/monster_targeting.cpp`. A semântica
   RANDOM/NEAREST acima vem do `onThinkTarget` do S7 e do source map do GI (§10), não do ranker.
3. `searchTargetImmediate` (`:905-1063`): com `DEFAULT`, um sorteio 1..100 em faixas acumuladas
   nearest→health→damage→random. Filtro de elegibilidade: `isTarget` (removido, inatacável, zona de
   proteção, invisível, outro andar, facção) **e** (`targetDistance == 1` **ou** `canUseAttack`, que
   exige alcance de algum feitiço e `isSightClear`, `:2104-2116`) — logo, **para melee não há filtro de
   alcance nem de linha de visão** na busca. Exclui o alvo atual se melee e sem caminho
   (`skipCurrentUnreachable`, `:935`).
   - **nearest:** menor Chebyshev + facção×100; empate → o primeiro da lista (`<` estrito).
   - **health:** menor **HP absoluto** (`getHealth()`), + facção×100000.
   - **damage:** maior total no `damageMap` (`creature.cpp:1278-1297`, acumulado sem decaimento).
   - **random:** `uniform_random(0, n-1)`.
   - Se nada foi escolhido, pega o primeiro da `targetList` que `selectTarget` aceitar (`:1056-1063`).
4. `challengeCreature` (`:3479-3496`): taunt — seleciona o desafiante e bloqueia a troca periódica por
   `targetChangeCooldown` ms.

Observações verificadas:
- O ramo `else` de NEAREST (`:977-991`) é **inalcançável** — `resultList` vazio já retornou em `:949-951` —
  e, se fosse alcançado, desreferenciaria `getTarget` nulo. Código morto, sem efeito.
- O RNG é global (`uniform_random`), não semeado por luta: não reproduzível por replay.
- O S7 já tem a busca de alvo assíncrona (`requestTargetSearchCompute`, `:1064`) com épocas de
  decisão; o S3 atual mantém o mesmo desenho (R&D-00, F-00-06).

### 2.2 TFS S4 (`1561fa91`) — alvo da criatura (V)

- `searchTarget` (`monster.cpp:498-555`) só tem **NEAREST** e **RANDOM** (`DEFAULT` cai em RANDOM);
  sem estratégias por HP ou dano.
- NEAREST usa **Manhattan** (`distX + distY`), não Chebyshev.
- O candidato **exclui sempre o `followCreature` atual** (`:504`): uma busca nunca re-escolhe o alvo atual.
- O taunt **também bloqueia** a troca periódica, por outro mecanismo: `challengeCreature`
  (`:1992-2009`) fixa `targetChangeCooldown = 8000` e `onThinkTarget` (`:934-941`) zera
  `canChangeTarget` enquanto esse cooldown for positivo. (Correção da revisão: a versão 1 deste estudo
  dizia o contrário.) Diferença real para o Canary: no TFS a duração é fixa em 8 s; no Canary vem do
  chamador (`targetChangeCooldown`, padrão 6000 ms segundo o source map do GI §10).

### 2.3 vBot 4.8 (S8, Lua, OTCv8) — alvo do ator (V)

- Laço de 100 ms (`targetbot/target.lua:38`). Lê espectadores num raio 6 (13×13); com mais de 10
  monstros reduz para raio 3 (`:39-50`, o comentário diz "6x6", o raio 3 dá 7×7).
- Para cada monstro vivo calcula `findPath(..., 7, {ignoreCreatures=true, ...})` (`:60`) — **caminho
  ignorando criaturas**: um alvo cercado por outros parece alcançável.
- Prioridade aditiva (`creature_priority.lua:1-60`): +1 se é o alvo atual; fora de `maxDistance`
  devolve só esse +1; senão + prioridade de configuração, +10 se caminho = 1, +5 se ≤ 3, bônus de HP%
  em faixas (0,2…2,5; ou +5 abaixo de 30% com `chase`), bônus de AoE (diamond arrow, +4 por monstro).
- Escolha: maior prioridade com `>` estrito, na ordem dos espectadores (`target.lua:64-69`) —
  **empate depende da ordem que o cliente devolve**.
- **Caso de borda (V):** o alvo atual **além** de `maxDistance` recebe prioridade 1 (> 0) e continua
  contado como alvo (`creature_priority.lua:6-18` com `target.lua:64`) — o bot pode ficar preso a um alvo
  distante enquanto nada mais pontua.
- Histerese: apenas o +1 do alvo atual.

### 2.4 nExBot (S1, Lua) — alvo do ator (V, salvo indicação)

Camadas sobrepostas, cada uma com sua própria histerese:

1. **Pontuação** (`targetbot/priority_engine.lua:558-592`): base = prioridade de config × 1000; HP em
   faixas (135…5); distância por comprimento de caminho (120, 80, 50, 25, 15, 5, 2); *stickiness* (+35
   ao atual, mais por HP baixo e duração do ataque) ou penalidade de troca (−35…−160) para os outros;
   ameaça (MonsterAI: DPS, onda prevista, *facing*, cooldown, trajetória…) com teto 350 (`:187`,
   `:435`); cenário (trava, *finish-kill*, *cluster*, antizigue-zague); mobilidade.
2. **Limiar no coordenador** (`target_coordinator.lua:1088-1104`): se o atual está abaixo de 70% de HP,
   só troca com vantagem ≥ 15/25/40/75 conforme o HP.
3. **Máquina de estados de ataque** (`attack_state_machine.lua:368-416`): troca sempre se o alvo morreu;
   troca rápida se a prioridade de *config* do novo é maior (cooldown 400 ms); senão delega ao
   `PriorityEngine.shouldAllowSwitch`.
4. **Trava de cenário** (`monster_scenario.lua:319-383`): *engagement lock* até o alvo morrer; bloqueio
   abaixo de 30% de HP; cooldown por cenário (1 s … 5 s); limite de trocas por minuto; antizigue-zague.

Achados verificados de correção no S1:
- **Código inalcançável** (V): em `shouldSwitch`, quando `PriorityEngine` existe, o retorno vem
  sempre do `shouldAllowSwitch` (`:386-391`); o cooldown de 2500 ms, o bloqueio de HP crítico e a
  exigência de vantagem ≥ 500 (`:400-415`) nunca rodam. E o *fallback* do `shouldAllowSwitch`
  (`priority_engine.lua:598-627`) devolve `true` em todos os ramos (o `CC_SWITCH` é calculado e não usado).
- **Mistura de unidades** (V por leitura; efeito H): `shouldAllowTargetSwitch` compara a prioridade
  nova (escala de milhares: config × 1000) com limiares absolutos 300/400/500+HP
  (`monster_scenario.lua:349-356, 369-372`). Para qualquer criatura configurada com prioridade ≥ 1 esses
  portões **sempre passam**; só a trava de engajamento, o bloqueio ≤ 30%, o cooldown, o limite por minuto
  e o antizigue-zague de fato filtram.
- Inalcançável: *skip list* de 10 s por criatura (`combat_constants.lua:38`) e *hold-target* que
  reaquire o alvo anterior por 10 s (`attack_state_machine.lua:445-470`).
- Tudo depende de relógio de parede (`nowMs`), `pcall` e estado global — não traduzível literalmente
  para o motor do GI (F-00-08).

### 2.5 OTCv8 / OTCR (S2, S5, S6)

O cliente não escolhe alvo sozinho: fornece `g_game.attack`, `getAttackingCreature` e `findPath`
(Dijkstra no S5, `map.cpp:841-843`). Toda a inteligência de alvo da distribuição OTCv8 está no vBot (§2.3).

### 2.6 Global Idle (`112a753f`) — os dois problemas (V)

**A. Ator.** `tactics.ts:274-283` `selectTarget('FIRST_IN_REACH')` = a criatura viva de **menor índice**
entre as que estão **em alcance**; alcance = adjacência Chebyshev 1 no mesmo andar (`hunt.ts:1652`
`inReachOf`), inclusive para armas de distância e varinhas (a arma só recusa se a distância exceder o
alcance dela, `hunt.ts:971, 1080`). Recalculado **a cada tick** (`hunt.ts:1936`), sem estado: não há
"alvo atual" persistido. O líder anda até a primeira criatura (por índice) para a qual existe passo
(`chaseStep`, `:1696-1730`), pulando as inalcançáveis naquele beat. Na party (`party-hunt.ts:312-318`)
cada ator usa a própria política sobre o próprio alcance; seguidores andam pela trilha, não atrás de alvos.
A política é chamada **duas vezes** por ator e por tick: no ataque (S2 `attackStep`, `party-hunt.ts:428-434`; solo
`hunt.ts:1936`) e no Attack Spell (S5; solo `hunt.ts:1966` via `actionSlots`), com as criaturas agindo entre as duas.

**B. Criatura.** `party-targeting.ts` implementa a decisão do Principal P0–P7: taunt expira (P0) ou
manda (P1); timer a cada `ceil(intervalMs/1000)` ticks (P2); sem candidatos → `HOLD` (P3); alvo ausente
ou fora de C → `FORCED` com `choose` (P4); alvo bloqueado agora → troca entre os não bloqueados ou
`ALL_BLOCKED` (P5); troca periódica com sorteio de chance (P6); senão `KEPT` (P7). Candidatos C =
atores vivos, não caídos, **estaticamente** alcançáveis. `choose` usa os pesos do perfil (0–2 sorteios),
desempate por menor slot, HP absoluto em `health`, dano acumulado em `damage`. Ordem de sorteios
contratual: chance → estratégia → escolha. Fora de produção até a fatia 5 (T8 HOLD).

**Divergência deliberada já documentada (V):** a troca periódica do GI aplica os pesos do perfil, enquanto
o Canary usa RANDOM para melee e NEAREST para distância — registrada como *ADAPT* no
`PHASE_4_CANARY_SOURCE_MAP.md` §10 e na especificação §9.6.

---

## 3. Comparação por tema do escopo

| Tema | Canary S7 | TFS | vBot | nExBot | GI |
|---|---|---|---|---|---|
| Elegibilidade | visível, mesmo andar, atacável, fora de PZ; **só para monstros de distância** também alcance de feitiço + linha de visão (`canUseAttack`) | idem, menos estratégias; exclui o alvo atual | vivo, monstro, caminho ≤ 7 ignorando criaturas | caminho válido por perfil (melee/ranged), *skip list*, quarentena | ator: vivo + adjacente. criatura: vivo, não caído, alcançável estaticamente |
| Prioridade | sorteio entre 4 estratégias | nearest/random | aditiva pequena | aditiva grande (7 componentes) | ator: índice; criatura: perfil ponderado |
| Distância | Chebyshev | Manhattan | comprimento de caminho | comprimento de caminho | Chebyshev (`nearest`); ator: só adjacência |
| HP | absoluto | — | percentual | percentual | absoluto (`health`); spec R5 "lowest health" sem dizer qual |
| Ameaça | `damageMap` sem decaimento | — | — | DPS, onda, *facing*… | `damageBy` por slot, sem decaimento |
| Persistência | alvo fica até busca/periodic | idem | +1 ao atual | 4 camadas | ator: nenhuma (recalcula); criatura: `target` + timer |
| Histerese | cooldown `changeTargetSpeed` + chance | idem | +1 | stickiness + limiar + cooldown + trava | criatura: timer + chance; ator: nenhuma (mas a ordem de índice é estável) |
| Inalcançável | exclui o atual se melee sem caminho | — | caminho ignora criaturas (falso positivo) | *skip* 10 s | criatura: P3/P5; ator: só adjacência; líder pula sem passo |
| Linha de visão | `isSightClear` para alvo à distância | idem | do cliente | do cliente | **não existe** (`blocksProjectile` declarado, "nada atira ainda", `space.ts:438`) |
| Obstáculo dinâmico | `hasFollowPath` | — | — | reachability com TTL | P5 `blocked` (ocupação agora) |
| AoE | — (alvo) | — | +4/monstro na área | componente AoE/cluster | — |
| Foco de party | — | — | — | follow | `ASSIST_FRONTLINE` aprovado (R5) |
| Proteção de aliado | taunt (`challengeCreature`) | taunt com bloqueio fixo de 8 s | — | — | taunt `applyTaunt` (Knight, fatia 3d-β) |
| Desempate | ordem da `targetList` | ordem da lista | ordem do cliente | ordem do cliente | **menor índice / menor slot** (determinístico) |
| Frequência | 1000 ms | 1000 ms | 100 ms | tick de 50 ms + eventos | 1 tick (1000 ms) |
| Reprodutível | não (RNG global) | não | não | não | **sim** (sfc32 semeado, sorteios contados) |

---

## 4. Experimento EXP-01-1 (sintético) — revisão 2

`experiments/EXP-01-1/` (código do laboratório) importa do snapshot local o planejador (`stepToward`,
`meleeGoals`), `selectTarget`, `selectTargetsForTick`, `staticReachability` e o RNG do GI, num bundle que
**fica no disco local** (decisão 4 do Diretor). Resultados: `evidence/RD-01/EXP-01-1_results.json`
(hash de reprodutibilidade em `EXP-01-1_hashes.txt`, sobre o arquivo `_deterministic`).

**Modelo e limites (ler antes dos números):**
- Atores **estacionários**; sem movimento do líder nem trilha.
- **Ordem do tick do experimento ≠ ordem do GI:** aqui é seleção das criaturas → movimento → ataque dos
  atores → ataque das criaturas, num passo por tick. No GI a party faz S2 `attackStep` → S3a seleção →
  strike → down → S5 `slotStep` (`party-hunt.ts:547-554`), com movimento por *beat* de 50 ms, e a política
  de alvo é chamada **duas vezes** por ator e por tick (S2 e o Attack Spell em S5; solo em `hunt.ts:1936`
  e `:1966`). O experimento chama uma vez.
- Dano sorteado 4–12 (ator) e 0–3 (criatura) no RNG do GI; **A2** repete tudo com dano da criatura
  proporcional ao HP máximo (0–3 para 30 HP, 0–6 para 60 HP). HP máximo alterna 30/60 e algumas
  criaturas **começam feridas** (ex.: 15/30, 36/60).
- Sem obstáculos dinâmicos: `blocked` da criatura é sempre falso e as salas não têm portas. **O
  comportamento diante de alvo inalcançável não foi medido**; E1, E3 e E5 (§5) estão cobertos só por leitura de código.
- 200 sementes por célula; as tabelas mostram média ± desvio-padrão **de uma execução**. O erro-padrão da
  média é ≈ dp/14; uma diferença só é tratada como real quando passa de ~3 erros-padrão.
- Políticas medidas: as três do GI/spec (`FIRST_IN_REACH`, `ASSIST_FRONTLINE`, `LOWEST_HEALTH_IN_REACH`),
  uma leitura alternativa de `ASSIST_FRONTLINE` (alvo do Frontline no tick anterior), e **hipotéticas não
  aprovadas** (variante %, NEAREST, prioridade no formato do vBot, pontuação neutra do laboratório com e sem
  histerese, `KEEP_CURRENT_IN_REACH`). A pontuação do laboratório usa valores próprios; nenhuma constante do
  nExBot é transcrita (o S1 não tem licença). A prioridade "vBot" transcreve constantes do vBot (MIT), só no laboratório.
- **Nada disto é evidência de produção.**

**Determinismo (V):** 0 divergências de hash/contagem de sorteios em **16.000** pares de execuções.

### 4.1 Alvo do ator (A, média ± dp)

| Cenário | Política | ticks p/ limpar | trocas voluntárias | A→B→A | dano recebido | ator-ticks ociosos |
|---|---|---|---|---|---|---|
| SOLO_SURROUND | FIRST_IN_REACH (GI) | 37,4±2,0 | 0,355±0,48 | 0 | 194,5±26,1 | 1 |
| | LOWEST_HEALTH_IN_REACH (abs.) | 37,5±2,1 | 0 | 0 | 176,0±18,6 | 1 |
| | LOWEST_HEALTH % | 37,5±2,1 | 0 | 0 | 199,4±20,3 | 1 |
| | KEEP_CURRENT_IN_REACH (hipot.) | 37,5±2,0 | 0 | 0 | 184,7±17,6 | 1 |
| | pontuação ± histerese | 37,5±2,1 | 0 | 0 | 199,4±20,3 | 1 |
| PARTY_OPEN (4) | FIRST_IN_REACH (GI) | 11,6±0,8 | 2,5±0,83 | 0 | 38,8±7,5 | 9,6 |
| | ASSIST_FRONTLINE (mesmo tick) | 11,5±0,8 | 2,845±1,0 | 0 | 39,6±7,9 | 9,1 |
| | ASSIST_FRONTLINE (tick anterior) | 11,6±0,8 | 2,5±0,83 | 0 | 40,3±7,9 | 9,5 |
| | LOWEST_HEALTH_IN_REACH | 14,0±1,0 | 1,68±0,99 | 0 | 39,0±6,9 | 19,3 |
| | KEEP_CURRENT_IN_REACH (hipot.) | 12,4±0,9 | **0** | 0 | 37,8±6,8 | 12,7 |
| | pontuação (lab) | 14,0±1,0 | 1,565±0,89 | 0,005 | 39,0±6,8 | 19,1 |
| | pontuação + histerese (lab) | 14,1±1,0 | **0** | 0 | 39,5±7,3 | 19,8 |
| | prioridade formato vBot | 14,2±1,1 | 0,16±0,37 | 0 | 39,4±7,4 | 20,0 |
| PARTY_CORRIDOR (4 em fila) | **todas iguais** | 84,3±1,7 | 0 | 0 | 32,2±5,3 | **310,0±5,0** (≈3,7 atores ociosos por tick) |
| RANGED_PROBE (alcance 4, hipot.) | FIRST_IN_REACH | 26,6±1,7 | 0 | 0 | 96,3±13,0 | 0 |
| | NEAREST_IN_REACH | 26,7±1,7 | 0,705±0,46 | 0 | 99,4±12,6 | 0 |
| | LOWEST_HEALTH abs. / % | 26,6 / 26,6 | 0 / 0,105 | 0 | 90,1 / 102,1 | 0 |

**A2 (dano ∝ HP máximo) inverte a comparação absoluto × percentual:** SOLO 301,6 (abs.) × 276,6 (%);
RANGED 150,9 × 124,1. Ou seja, qual "menor HP" é melhor **depende de como dano e HP se relacionam nas
criaturas**; o experimento não decide a questão.

### 4.2 Retarget da criatura (B, PARTY_OPEN, atores FIRST_IN_REACH)

Perfis reais do baseline S7 (`evidence/RD-01/creature_profiles_baseline.txt`, 1.671 monstros com
`changeTarget`): chance 0 em 359; 1–10% em 1.048; 11–30% em 229; >30% em 35. Entre os de chance > 0:
476 são `nearest = 100` puros, 4 são `random = 100` puros, 813 são mistos — **700 deles exatamente
70/10/10/10** — e 19 não têm `strategiesTarget` (soma 1.312).

| Perfil (todos com 30% a cada 2 s, salvo Rat) | GI P6: retargets | Canary melee: retargets | GI: dano nos atores | Canary: dano nos atores |
|---|---|---|---|---|
| Rat (chance 0) | 0 | 0 | 38,8 | 38,4 |
| nearest 100 | 0,52±0,50 | 5,22±2,14 | 37,9 | 29,1 |
| **misto 70/10/10/10 (o mais comum)** | **2,07±1,57** | **5,22±2,14** | 36,3 | 29,1 |
| random 100 | 5,76±2,28 | 5,22±2,14 | 26,0 | 29,1 |

A diferença **é função do perfil**, não da ADAPT em si: com `random = 100` o GI se comporta como o
Canary; com o perfil mais comum, o GI troca ~2,5× menos; com `nearest = 100`, ~10× menos. A chance de
30% usada aqui é maior que a da maioria dos monstros (1–10%), então os números absolutos são um teto.

### 4.3 Custo por decisão (C, Node 22, ns; varia por máquina)

| Política | pior caso, 8 | pior caso, 64 | todas em alcance, 8 | todas em alcance, 64 |
|---|---|---|---|---|
| FIRST_IN_REACH (GI) | 57,2 | 319,6 | 23,8 | 17,9 |
| ASSIST_FRONTLINE | 61,8 | 314,2 | 15,3 | 25,0 |
| LOWEST_HEALTH_IN_REACH | 92,6 | 468,2 | 105,3 | 692,7 |
| pontuação + histerese | 99,2 | 478,8 | 132,9 | 1.247,8 |

"Pior caso" = só a última criatura está em alcance (varredura completa). Todas as políticas são O(n) por
chamada; o máximo medido (~1,25 µs com 64 criaturas, todas em alcance, pontuação com histerese) é desprezível perto do tick de 1000 ms, mesmo com
duas chamadas por ator por tick (V para o microbenchmark; o custo em produção não foi medido).

### 4.4 Leitura dos resultados

1. **Não houve oscilação A→B→A de ator** em nenhuma política (≤ 0,005 por luta). O que existe são trocas
   de mão única.
2. **`FIRST_IN_REACH` troca quando uma criatura de índice menor chega à adjacência** (V em
   `tactics.ts:281`; medido 0,355 solo, 2,5 party). Abandona um alvo ferido; é determinístico.
3. **Manter o alvo atual elimina essas trocas** — tanto a política hipotética mais simples
   (`KEEP_CURRENT_IN_REACH`: 0 trocas) quanto a histerese sobre pontuação (de 1,565 para 0 em party).
   No solo a histerese não teve efeito (a pontuação já não trocava). **Custo medido:** em party,
   `KEEP_CURRENT_IN_REACH` limpa **mais devagar** que `FIRST_IN_REACH` (12,36 × 11,58 ticks, ≈ +7%,
   ≈ 9 erros-padrão) e tem mais ator-ticks ociosos (12,7 × 9,6); o dano recebido não difere de forma
   significativa. **O benefício é previsibilidade, com custo pequeno de ritmo em party.**
4. **Absoluto × percentual é dependente do modelo** (§4.1, A × A2). O único argumento firme para
   "absoluto" é coerência com o Canary (`monster.cpp:999-1019`) e com a estratégia `health` da criatura no GI.
5. **`ASSIST_FRONTLINE` com Frontline em `FIRST_IN_REACH`** (V analítico): seja f o alvo do Frontline
   (menor índice no alcance dele) e c o menor índice no alcance do seguidor. `ASSIST` escolhe f se f está no
   alcance do seguidor, senão c; `FIRST_IN_REACH` escolhe c. Eles diferem **só** quando o seguidor alcança
   f **e** um índice c < f que o Frontline não alcança. Medido: trocas voluntárias +14% (2,5 → 2,845) e
   dano dentro do desvio. Lendo "alvo atual" como o do tick anterior, as trocas ficam iguais às de
   `FIRST_IN_REACH`. **Em nenhuma das leituras a política produz foco mensurável** neste modelo.
6. **Foco não ajudou neste modelo (H):** políticas que concentram (menos alvos distintos) tiveram mais
   ator-ticks ociosos e limparam mais devagar; com atores parados, não generalizar.
7. **Geometria domina a política** (V, sintético): no corredor, ≈3,7 dos 4 atores ficam ociosos por tick
   com qualquer política, porque o alcance é adjacência. Isso é R&D-03/06 (posição), não alvo.

---

## 5. Casos de borda e modos de falha

| # | Caso | Onde | Estado |
|---|---|---|---|
| E1 | Alvo do ator inalcançável (porta de 1 tile) | GI: elegibilidade = adjacência; líder pula a criatura sem passo (`hunt.ts:1714-1729`) | Coberto **por leitura**; não medido |
| E2 | Alvo à distância atrás de parede | GI: sem linha de visão; distância/varinha atacam o adjacente | Ausente; só importa quando houver alcance > 1 |
| E3 | Todos os atores bloqueados para a criatura | P5 `ALL_BLOCKED` mantém o alvo | Coberto **por leitura**; não medido |
| E4 | Alvo morre no mesmo tick pela mão de outro ator | GI recalcula; atores em ordem de slot veem o HP atualizado | Coberto |
| E5 | Taunter cai | `cancelTauntsBy` → próxima decisão `FORCED` | Coberto **por leitura** |
| E6 | `ASSIST_FRONTLINE`: "alvo atual do Frontline" | o ator não tem alvo persistido; a política é chamada em S2 e em S5 | **Indefinido** — leituras em R-01-1 |
| E7 | `LOWEST_HEALTH_IN_REACH` com HP máximos diferentes | spec "lowest health" | **Ambíguo** (absoluto × %) |
| E8 | Empate | GI menor índice/slot; bots: ordem do cliente | GI melhor |
| E9 | `damageBy` sem decaimento | GI e Canary acumulam a luta toda | Igual ao Canary |
| E10 | Alvo além do alcance continua alvo | vBot (+1 ao atual) | Defeito do vBot; não existe no GI |
| E11 | Portão de troca com unidades misturadas | nExBot | Defeito do nExBot; lição para qualquer pontuação futura |

---

## 6. Compatibilidade com o modelo de tick e as fatias R4

- **Tick de 1000 ms (V):** igual ao *think* de criatura do Canary/TFS. Os bots decidem a 50–100 ms
  porque reagem a um servidor que não controlam; no GI o servidor **é** a simulação.
- **Ordem de sorteios (V):** as três políticas aprovadas não sorteiam; não mudam a ordem contratual.
- **Equivalência solo (V):** solo e party chamam o mesmo `selectTarget` (`hunt.ts:1900`,
  `party-hunt.ts:312-318`); o golden do solo e o de party (PTY9) só ficam intactos enquanto o padrão for
  `FIRST_IN_REACH`. Com um ator, `ASSIST_FRONTLINE` ≡ `FIRST_IN_REACH` (o ator é o Frontline).
  `LOWEST_HEALTH_IN_REACH` muda o solo — escolha do jogador, não regressão.
- **Implementação de `ASSIST_FRONTLINE` (V):** a assinatura atual
  `selectTarget(policy, creatures, inReach)` (`tactics.ts:274-278`) não recebe o alvo do Frontline; a
  fatia que a implementar precisa passar esse dado e fixar de qual chamada (S2 ou S5) ele vem.
  Nota: o Frontline é o índice 0 no código e o "Slot 1" na especificação.
- **3d-β:** dona da reconciliação C11 e da taunt. **Fatia 4:** sem dependência nova (`damageBy` já existe).
  **Fatia 5:** as políticas entram como valores de enum (migração aditiva, spec §11.2).

---

## 7. Recomendações (detalhe em `recommendations/RD-01_RECOMMENDATIONS.md`)

Nenhuma é política nova; as escolhas de semântica estão marcadas PRODUCT_DECISION_REQUIRED.

- **R-01-1 (P1, PRODUCT_DECISION_REQUIRED / C11)** decidir o que é "o alvo atual do Frontline" em
  `ASSIST_FRONTLINE`: (a) a escolha do Frontline no mesmo tick e na mesma etapa (S2 para o ataque, S5 para o
  Attack Spell); (b) a escolha do Frontline no tick anterior; (c) um alvo persistido do Frontline (estado
  novo). Em todas, Frontline caído/ausente/sem alvo ⇒ `FIRST_IN_REACH`. Informar o PO de que, com o
  Frontline em `FIRST_IN_REACH`, (a) e (b) não mostraram foco mensurável no modelo sintético.
- **R-01-2 (P1, PRODUCT_DECISION_REQUIRED)** fixar se "lowest health" é absoluto ou percentual. O
  experimento **não** decide (depende do modelo); recomendação fraca por absoluto, só por coerência com o
  Canary e com a estratégia `health` da criatura. Desempate: menor índice (já na spec).
- **R-01-3 (P2, KEEP)** não acrescentar histerese às políticas aprovadas; documentar que `FIRST_IN_REACH`
  troca quando um índice menor fica adjacente. Se o PO quiser "não abandonar alvo ferido", a opção mais
  simples **medida** é `KEEP_CURRENT_IN_REACH` (0 trocas, sem pontuação; em party ≈ 7% mais lenta para
  limpar a sala) — política nova, só com o PO.
- **R-01-4 (P2, INCOMPATIBLE)** não importar a pontuação aditiva nem as camadas do nExBot.
- **R-01-5 (P3, MISSING futuro)** linha de visão como pré-requisito de qualquer alcance > 1 — R&D-02.
- **R-01-6 (P3, KEEP + informar)** manter a ADAPT da troca periódica da criatura, informando que o
  efeito depende do perfil: igual ao Canary para `random = 100`, ~2,5× menos trocas no perfil mais comum
  (70/10/10/10), ~10× menos em `nearest = 100` — com monstros um pouco mais perigosos no modelo.

---

## 8. Revisão independente HIGH — rastreio

| # | Sev. | Apontamento | Tratamento |
|---|---|---|---|
| — | — | **Re-verificação:** os 13 resolvidos; N1 (dp × erro-padrão; custo de `KEEP_CURRENT` em party), N2 (contagem de perfis), N3 ("pior caso" × máximo medido), todos MINOR | Corrigidos nesta revisão |
| 1 | MAJOR | TFS: taunt bloqueia, sim (cooldown 8 s) | §2.2, §3, F-01-12 corrigidos |
| 2 | MAJOR | Tabela de custo não batia com o JSON; benchmark era melhor caso | Benchmark refeito com pior caso; §4.3 lido do JSON publicado |
| 3 | MAJOR | "Manter o atual" alegado como medido sem ter sido | `KEEP_CURRENT_IN_REACH` medido |
| 4 | MAJOR | "10×" era efeito do perfil | Varredura de perfis + distribuição real do baseline; §4.2, R-01-6, F-01-07 |
| 5 | MAJOR | Absoluto × % era artefato do modelo | A2 com dano ∝ HP: resultado inverte; R-01-2 rebaixada a ambiguidade |
| 6 | MAJOR | R-01-1: duas chamadas por tick, leitura é decisão, "±3%" falso | Leituras listadas, PRODUCT_DECISION_REQUIRED, +14% corrigido, leitura "tick anterior" medida |
| 7 | MINOR | Ordem do tick e dispersão | §4 limites + média ± dp |
| 8 | MINOR | "Oscilação" sem medir A→B→A | A→B→A medido (≈0) |
| 9 | MINOR | Inalcançável não medido | Declarado em §4 e §5 |
| 10 | MINOR | `targetDistance`, caminho assíncrono, linha `:935` | §2.1 e §3 corrigidos |
| 11 | MINOR | Equivalência solo estrutural, assinatura | §6 |
| 12 | MINOR | Política não relatada; corredor | `ASSIST_FRONTLINE_LOWEST` removida; "≈3,7 atores" |
| 13 | MINOR | Constantes do nExBot transcritas; artefatos sem hash | Pontuação neutra do laboratório; hashes de run.mjs, resultados e bundle |
