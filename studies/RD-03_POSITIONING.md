# R&D-03 — Posicionamento e inteligência de movimento

Autorização: DIRECTOR GO "EXP-02-2 + R&D-03", mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` (2026-12-02 21:27 UTC).
Base do GI: snapshot `112a753f` (somente leitura); `main` do GI em `d4c82a46` (entre os dois, só documentação mudou).
Nada foi escrito no GI. Nenhum código externo foi copiado; as referências são parafraseadas com repositório, SHA, arquivo e linha.

Natureza das afirmações: **V** = verificado (evidência reproduzível); **H** = hipótese; **I** = inferência do laboratório.

## 1. O que o GI faz hoje (V, leitura do snapshot)
- **Trilha (`LOCKED`):** o Slot 1 lidera; cada slot seguinte pisa no tile que o predecessor acabou de deixar. Depois que o combate começa, cada ator mantém o próprio alvo (`docs/DECISIONS.md` :885-887).
  - No motor: `party-hunt.ts` :376-401 (`beat`). O líder anda por `chaseStep` (`hunt.ts` :1696-1724): fica parado se tem criatura adjacente e, se não tem, anda para a primeira criatura, em ordem de índice, para a qual exista passo. O seguidor anda por `followerStep` (:332-353): vai para o tile `follow` ou para perto do predecessor, **mesmo que esteja lutando**.
- **Alcance:** só adjacência (`inReachOf`, `hunt.ts` :1652-1656). Arma de distância e varinha existem (`actorAttack`, :1125-1135), mas também atacam só a distância 1.
  - Esta é a "reading 1" aceita do R2 (`PHASE_4_R2_IMPLEMENTATION_NOTES.md` :489-491): "Standing at range, kiting and line of sight would be a new tactical policy, which is a non-goal."
- **O GI já previu o efeito** (`PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :165-180, F9):
  - membros atrás do líder nunca andam até uma criatura;
  - num corredor, só o Frontline e quem uma criatura alcança atacam;
  - um membro à distância a dois tiles de toda criatura não causa dano.
  - **Compromisso registrado:** antes da fatia 5, mostrar ao PO um exemplo concreto dos esgotos, com uma party de quatro e o dano de cada membro em 90 ticks. "Repositioning would be a new product decision for a later slice."
- **Assento inicial (§6.4, `party-space.ts` :168-198):** o Slot 1 começa na `entry`; os slots 2–4 ocupam os tiles de menor custo do planejador a partir da `entry`, com desempate por linha e depois coluna. A proposta original C2, por anel de Chebyshev (`PHASE_4_R4_DESIGN_PROPOSAL.md` :152), foi substituída.
- **m11** (`PHASE_4_R4_SLICE3B_IMPLEMENTATION_NOTES.md` :62-80): um teste de CI exige que todo mapa *party-capable* assente uma party de 4. Hoje nenhum mapa é *party-capable*: os esgotos são de Rookgaard.

## 2. Referências (paráfrase; nada copiado)

| Fonte | O que faz | Onde |
|---|---|---|
| Canary S7 `f6b81a85` (GPL-2.0, só paráfrase) | **Distância:** o monstro com `targetDistance > 1` mantém a distância pedida. Se estiver perto demais, recua para um tile vizinho que aumente a distância; se estiver longe ou sem linha de visão, delega ao A* | `src/creatures/monsters/monster.cpp` :2641 (`getDistanceStep`) |
| Canary S7 | **Dança:** quando o monstro já pode atacar, com chance `1 − staticAttackChance` ele troca para um tile que mantém a mesma distância de Chebyshev e o ataque. A escolha é sorteada | :2539-2560 (`doFollowCreature`), :2579 (`getDanceStep`) |
| Canary S7 | **Fuga:** com HP ≤ `runAwayHealth`, o monstro foge (passo de distância com `flee`) e não usa ataque corpo a corpo | :1469 (`isFleeing`) |
| nExBot (licença ambígua: só conceito) `19632d41` | **Votação de intenções** com prioridades: fuga de emergência 100, seguir o líder 95, evitar onda 90, finalizar 80, manter distância 55, reposicionar 40, perseguir 35. Usa limiar de confiança, **histerese** de 0,10 para sair de uma posição segura e uma **guarda contra oscilação** (no máximo 4 movimentos em 2 s) | `targetbot/movement_coordinator.lua` :48-73, :91-98, :821-883 |
| nExBot | Faixa de distância padrão 4 para personagens à distância | `targetbot/attack_coordinator.lua` :222, :424 |
| vBot 4.8, S8 dentro de S2 `aacfe3f1` (MIT do repositório) | **`rePosition`:** se o tile do personagem tem poucos vizinhos livres, ele anda para o vizinho livre que tem mais vizinhos livres. A iteração `pairs` deixa o desempate não determinístico | `modules/game_bot/default_configs/vBot_4.8/targetbot/creature_attack.lua` :10-48, :171-172 |
| vBot 4.8 | **`keepDistance`:** mantém o caminho até o alvo em [R, R+1]. **Perseguir** abaixo de um HP (`killUnder`); atrair (*lure*); evitar ataques frontais | mesmo arquivo :174-200 |

**Leitura comparada (I):**
- As três fontes separam "segurar posição enquanto pode atacar" de "andar até o alvo quando não pode".
- No GI, essa separação existe só para o líder (`chaseStep`). O seguidor obedece à trilha mesmo em combate.
- Nas fontes, manter distância e linha de visão é parte do comportamento à distância. No GI, é um non-goal do R2.
- As fontes usam sorteio (dança do Canary) ou ordem de tabela (vBot). No GI, qualquer política precisa ser sem sorteio, ou com sorteio dentro do contrato de RNG, e com desempate fixo.

## 3. Experimento EXP-03-1 — método (revisão 2)
- **Motor real.** O motor puro do snapshot é empacotado tal como está (`base`). Uma cópia recebe as políticas do laboratório por `experiments/EXP-03-1/make.py`, ligadas por `globalThis.__exp031`. O snapshot nunca é alterado.
- **Controle de identidade (V):** com todas as flags desligadas, o motor do laboratório é idêntico ao base.
  - 144 casos: 4 mapas × party 2–4 × nível 8/20 × 3 sementes × k=1/30, 240 ticks.
  - 0 divergências no sha de eventos, estado, RNG e sorteios (`equiv-flags-off.txt`).
  - O bundle da revisão 2 só acrescenta os ramos `p1g` e `p1d`. Ele reproduz as linhas da `matrix.jsonl` (40/40 iguais, amostra em `corridor1`).
- **Políticas do laboratório.** Nenhuma muda fórmula, RNG ou alvo de ataque; só quem anda e o alcance.
  - **P0:** o GI, com a trilha `LOCKED`.
  - **P1, ENGAGE_IF_IDLE:** o seguidor sem criatura ao alcance usa o passo de perseguição do líder (`chaseStep`: uma busca por criatura, em ordem de índice, até achar passo). Se não houver passo, segue a trilha.
  - **P2, HOLD_WHEN_ENGAGED:** o seguidor com criatura ao alcance não anda.
  - **P1d4:** como P1, mas só persegue criatura a Chebyshev ≤ 4 do seguidor, numa única busca com as metas de todas elas. Sem criatura perto, segue a trilha sem buscar. É a variante de custo limitado.
  - **P1g:** como P1, numa única busca com as metas de todas as criaturas vivas. Só medida em custo.
  - **P3, RANGED:** a metade de trás da party (slots ⌈n/2⌉…n−1) ataca a Chebyshev ≤ 4, com linha de visão simétrica (Bresenham nos dois sentidos sobre `blocksProjectile`).
    - O dano é a fórmula corpo a corpo atual. A precisão à distância (`LOCKED`, R6) **não** é modelada; P3 mede só o efeito de **posição** do alcance.
    - O ramo "líder à distância" do patch nunca roda na matriz, porque o slot 0 nunca é à distância.
  - Combinações: P1+P2, P1d4+P2, P2+P3 e P1+P2+P3.
- **Mapas:**
  - os esgotos autorados (`sewers`). A matriz de 300 ticks é **dominada pela sala 10 sem fim**: toda execução chega lá, e o nível 20 por volta do tick 90;
  - uma sala aberta 21×11 com 6 ratos sem fim (`open`);
  - um corredor de 1 tile (`corridor1`) e um de 2 tiles (`corridor2`), com a entrada num beco e 4 ratos sem fim do outro lado. A sala é única; o avanço de sala não é testado nesses mapas.
  - O rato e o perfil de alvo são os autorados.
- **Party:** cavaleiros nível 8 ou 20, **sem kit de magia** (só ataque corpo a corpo; `harness.ts` não define `kit`). Party de 2 ou 4 membros, 10 sementes, 300 ticks, passo k=1.
- **Métricas por execução:**
  - mortes;
  - dano por membro;
  - menor fatia de dano de um membro (`minShare`);
  - tempo em combate: ticks com criatura viva ao alcance, sobre ticks vivo, separado para líder e seguidores;
  - ociosidade: criatura viva na sala e nenhuma ao alcance;
  - dano recebido;
  - membros caídos;
  - maior sequência de ticks sem acerto (`maxStall`);
  - distância média ao líder (`spread`).
- **Custo** (revisão 2): a janela de 90 ticks do cenário D13 do EXP-02-2 (4 cavaleiros nível 20 **com** kit, esgotos), com a política ligada, nos offsets 0, 90 e 180.
  - Duas variações: motor base e motor com o `heap-module` da RIP-0003.
  - Execução: 3 aquecimentos e 10 repetições.
  - Scripts e saída: `cost.sh`, `cost.mjs`; `cost-d13.jsonl` e `cost-d13-summary.tsv`.
- **Determinismo por partição (V):** cada política (P0, P1, P2, P1+P2, P3, P1+P2+P3, P1d4, P1d4+P2), party 2 e 4, nível 20, os 4 mapas e 3 sementes.
  - k=1, k=25 e k=300 dão o mesmo sha em **192 de 192** casos (`ksplit.json`).
  - **Limite:** não houve controle negativo para o ksplit (não foi construída uma política com estado escondido).

## 4. Resultados (V no modelo do laboratório; evidência em `evidence/EXP-03-1/`)

### 4.1 O exemplo D7: esgotos, party de 4, 90 ticks, 10 sementes (`d7-90-summary.tsv`)

| Nível | Política | Dano médio por membro (slots 1/2/3/4) | Mortes | Ociosidade dos seguidores |
|---|---|---|---|---|
| 20 | **P0 (GI)** | **399 / 109 / 24 / 7** | 19,4 | 86% |
| 20 | P1 (B) | 311 / 233 / 148 / 98 | 28,5 (+47%) | 76% |
| 20 | P1+P2 (C) | 290 / 211 / 243 / 177 | 34,1 (+76%) | 67% |
| 20 | P1d4+P2 (C limitado) | 337 / 220 / 156 / 146 | 31,3 (+61%) | 72% |
| 20 | P3 | 375 / 139 / 284 / 191 | 36,4 (+88%) | 64% |
| 8 | **P0 (GI)** | **301 / 77 / 28 / 9** | 15,7 | 87% |
| 8 | P1 (B) | 224 / 169 / 126 / 97 | 23,2 (+48%) | 74% |
| 8 | P1+P2 (C) | 178 / 165 / 160 / 181 | 26,1 (+66%) | 66% |
| 8 | P1d4+P2 (C limitado) | 244 / 180 / 166 / 98 | 26,2 (+67%) | 71% |

- No GI de hoje, o quarto membro causa 7–9 de dano em 90 ticks; em 3 de 10 sementes, **zero**.
- Com qualquer opção de movimento, nenhum membro fica com zero.
- A party do D7 do laboratório é **sem kit**. O D7 que o GI mostrar ao PO deve sair do harness do próprio GI.

### 4.2 Matriz de 300 ticks: mortes contra P0 (sementes melhores em 10), party 4

| Mapa, nível | P0 | B (P1) | C (P1+P2) | C limitado (P1d4+P2) | P2 | P3 |
|---|---|---|---|---|---|---|
| sewers, 8 | 87 | +40% (10/10) | +63% (10/10) | +69% (10/10) | +5% (6/10) | +71% (10/10) |
| sewers, 20 | 111 | +35% (10/10) | +52% (10/10) | +57% (10/10) | +6% (8/10) | +65% (10/10) |
| open, 8 | 103 | +53% (10/10) | +80% (10/10) | +86% (10/10) | +2% (5/10) | +85% (10/10) |
| open, 20 | 120 | +59% (10/10) | +86% (10/10) | +96% (10/10) | +12% (7/10) | +92% (10/10) |
| corridor1, 8 | 8 | +196% | +561% | +1% | 0% | +13% |
| corridor1, 20 | 8 | +233% | +724% | +13% | 0% | +21% |
| corridor2, 8 | 16 | +764% | +668% | +465% | 0% | +2% |
| corridor2, 20 | 16 | +1173% | +914% | +726% | 0% | +2% |

- **Party 2:** B de +10% a +25% e C de +12% a +31% nos mapas abertos.
  - `corridor1`: B de +208% a +214%; C de +605% a +724%.
  - `corridor2` (party 2 não trava): +103% a +107%.
  - P2 sozinho fica entre −1% e +4%.
- **Ociosidade dos seguidores, party 4, nível 20:**
  - esgotos: P0 76%, B 64%, C 55%, C limitado 53%;
  - sala aberta: P0 79%, B 54%, C 39%, C limitado 34%.

### 4.3 Custo no cenário do portão D-4 (`cost-d13-summary.tsv`; p50 em ms, janela de 90 ticks)

| Perfil, offset | P0 base | B base | C base | C limitado base | P0 heap | B heap | C heap | C limitado heap |
|---|---|---|---|---|---|---|---|---|
| authored, 0 | 29,6 | **544** (18×) | **620** (21×) | 360 (12×) | 19,5 | 197 | 286 | 150 |
| ct1000, 0 | 39,7 | **1.159** (29×) | **435** (11×) | 205 (5×) | 23,7 | 458 | 203 | **68** (1,7×) |
| ct1000, 90 | 11,6 | 31,6 | 24,7 | 13,8 | 11,1 | 26,7 | 20,2 | 12,1 |
| ct1000, 180 | 16,1 | 37,3 | 15,7 | 21,7 | 14,7 | 27,5 | 15,3 | 16,4 |

- **Por que custa (V, modelo):** cada seguidor ocioso faz, a cada beat de 50 ms, as mesmas buscas sem caminho que o EXP-02-2 mediu.
  - P1 usa uma busca por criatura.
  - Uma busca única com as metas de todas as criaturas (P1g) não resolve: 669–818 ms.
- **INFERÊNCIA:** o GI mede de 10 a 40 vezes mais que o laboratório no mesmo formato. **B e C ingênuos estourariam o D-4 com folga.**
  - Mesmo o C limitado com heap custa 1,7–5× o P0 do motor base no offset 0 (2,9–7,7× o P0 com heap).
  - Qualquer movimento novo dos seguidores precisa passar pelo perfil do D-4 antes de ser aceito.

### 4.4 Achados
1. **Ociosidade estrutural (V, modelo):**
   - Com P0 e party 4, os seguidores ficam ociosos 72–79% dos ticks com criatura viva (esgotos e sala aberta, níveis 8 e 20). O tempo em combate deles é de 13–22%.
   - A menor fatia de dano de um membro é 7–11%.
   - A causa é a trilha `LOCKED` combinada ao alcance de adjacência.
2. **Trava de assento (V, modelo; novo):** quando a `entry` fica num beco e os assentos do §6.4 cercam o líder, o líder fica preso pelos próprios seguidores.
   - O `chaseStep` do líder não acha passo, e os seguidores já estão adjacentes ao predecessor.
   - **Medido:** o líder visita **1 tile** em 300 ticks em `corridor1` (party 2 e 4) e em `corridor2` (party 4) (`seatlock.json`).
   - A party só mata o que vem até ela: 8–16 mortes em 300 ticks.
   - Nos esgotos e na sala aberta não ocorre, porque o líder tem um passo livre.
   - O m11 verifica que a party **cabe**, não que o líder **anda**.
3. **Mover seguidores tem benefício grande e custo grande.**
   - **Benefício:** C domina B nos mapas abertos e no `corridor1`. B só ganha de C no `corridor2` com party 4, onde quem segura bloqueia a passagem.
   - **Custo:** B e C ingênuos custam 11–29× o P0 no pico (§4.3).
   - **C limitado (raio 4)** guarda o benefício nos mapas abertos (+57% a +96%) a um custo bem menor, mas **não** quebra a trava de assento (`corridor1` de +1% a +13%).
4. **P2 sozinho não ajuda:** −1% a +12%; 0/10 sementes melhores nos corredores.
5. **P3 (alcance à distância)** dá +65% a +92% nos mapas abertos com party 4, sem mover ninguém. Custo de até 1,7× o P0 (67,6 contra 39,7 ms no `ct1000@0`).
   - Divide o dano melhor que o P0 (`minShare` 0,107–0,17, contra 0,066–0,114), mas pior que o P1, porque concentra nos slots à distância.
   - Não quebra a trava (+2% a +21%).
   - É non-goal do R2, e a RIP-0006 (linha de visão) foi adiada pelo PO.
6. **Retirada tática: não mensurável no conteúdo atual (V).** 0 membros caídos em 1.440 execuções de 300 ticks e no D7. Fica como REQUIRES_EXPERIMENT, com uma criatura que ameace.
7. **Oscilação: não medida.** INFERÊNCIA: o `maxStall` não sobe com P1 nos mapas abertos, mas o `maxStall` não mede idas e voltas.

## 5. Comparação com as referências (I)
- **Seguidor que engaja quando ocioso:** é o "perseguir" do vBot/nExBot e o `doFollowCreature` do Canary. O GI só faz isso para o líder. As fontes replanejam com a frequência do cliente; no GI, isso a cada beat custa caro (§4.3).
- **Segurar posição:** é o padrão das três fontes. No modelo, só vale **junto** com o engajar.
- **Manter distância e linha de visão:** existe nas três fontes. No GI é non-goal do R2.
- **Dança, `rePosition` e fuga:** dependem de sorteio ou de ordem de tabela nas fontes; sem benefício medível no conteúdo atual.
- **Votação de intenções com histerese (nExBot):** resolve oscilação de um bot com entrada ruidosa. Não recomendada (INFERÊNCIA: o GI é determinístico por tick; oscilação não medida).

## 6. Limites
- **Modelo de laboratório:**
  - cavaleiros sem kit na matriz e no D7, com kit no custo;
  - só ratos;
  - sala aberta e corredores são mapas sintéticos;
  - nos esgotos, a sala 10 sem fim domina.
- **P3:** usa o dano corpo a corpo; precisão, munição e mana à distância não são modelados.
- **Custo:** os valores absolutos do laboratório são 10–40 vezes menores que os do GI (EXP-02-2 §2). A proporção entre políticas é o dado útil.
- **Políticas não exatas:** todas mudam o rastro. Pela RIP-0009 (`APPROVED`: "versioned movement model requirement for non-exact changes"), exigem modelo de movimento versionado.
  - **Leitura do laboratório, não texto do Diretor:** antes da fatia 5 não há corrida de party armazenada, então uma mudança só no caminho da party poderia entrar sem versão. Quem decide é o Diretor.
- **Ganho em mortes não é ganho de produto por si:** XP, loot e supply por hora mudam. O balanceamento é do PO.
