# R&D-07 — IA de monstro (alvo, aggro, troca de alvo, perseguição, proteção do Frontline) e o efeito da ordem da party

**Autorização:** GO do Diretor, 2026-12-03 19:22 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`):
> "Investigate monster targeting, aggro, threat, target switching, pursuit, attack selection, positioning, frontline protection and interaction with party support mechanics. Additionally, isolate the party-order effect discovered in R&D-06. Separate physical formation, actor processing order, healing priority and action scheduling. Test equivalent permutations using identical seeds. Preserve deterministic execution, solo compatibility and existing approved gameplay contracts. Do not introduce unapproved gameplay rules or modify Global Idle production code."

**Motor:** main do GI `ed317a8b` (19:23 UTC). Desde `ea111dbd` só mudaram Stamina e domínio (PR #111); **nenhum arquivo de `packages/game-engine` mudou**, então a cópia local de `ea111dbd` é o motor atual. Nada foi escrito no GI. T8 HOLD.

**Vocabulário:** como no R&D-06 ("abates" = criaturas mortas; "wipe" = party inteira caída; "c/ caído" = corrida com ao menos um ator caído). Assento KDS = slot 0 Knight, slot 1 druida, slot 2 feiticeiro; KSD = druida e feiticeiro trocados. V = verificado; I = inferência; H = hipótese.

## 1. O GI hoje (V, leitura de `ea111dbd` = `ed317a8b`)
### 1.1 Contratos aprovados que governam o tema
- **`DECISIONS.md` :875-896 (PO-Q5, `LOCKED` 2026-09-28):** alvo configurável por criatura (`TargetingProfile`: intervalo e chance de troca; pesos nearest, health, damage, random); Exeta Res força o lançador como alvo; **sem IA por dificuldade**; ator caído fora até o fim; formação em trilha atrás do Slot 1; cada ator mantém o próprio alvo; cura de aliado pelo menor percentual; "no generic aggro system is added".
- **`OPEN_QUESTIONS.md` :225-229:** "combat consequences of Party ordering beyond Slot 1 being the Frontline" — **decidido** em 2026-09-28: perfil de cada criatura, **empates para o slot mais baixo**, ordem PO-Q7, trilha atrás do Slot 1, ouro e loot na ordem dos slots.
- **`PHASE_4_SPEC.md` §9.6 (:1314-1400):** ordem do tick ("actors act in slot order; creatures act in index order", :1325); "**Ties go to the lower slot** — ADAPT" (:1340); "every re-selection uses the weights" — ADAPT (:1341); "No generic aggro system is added: the taunt is the one override" (:1364); trilha (:1374). SLT18 exige que nenhum caminho de criatura leia ameaça ou aggro (:2752).

### 1.2 Como a criatura escolhe e persegue (`party-targeting.ts`, `party-hunt.ts`)
- **Candidatos** (`candidatesFor`, :341-358): atores vivos, não caídos e alcançáveis no mapa estático, **em ordem de slot** (`bySlot`, :180-181).
- **Estratégias** (`score`/`chooseByStrategy`, :234-278): `nearest` = menor Chebyshev; `health` = menor vida **absoluta**; `damage` = maior `damageBy[slot]`; `random` = um sorteio. **Empate: o primeiro na ordem de slot** (comparação estrita `<`).
- **Passo por tick** (`selectCreatureTarget`, :619-660, regras P0–P7): taunt expira; `TAUNTED` mantém o lançador; no instante de troca, o relógio avança; `HOLD` sem candidatos; `FORCED` sem alvo válido; `BLOCKED_SWITCH`/`ALL_BLOCKED` quando o alvo está bloqueado agora; `PERIODIC` com a chance; senão `KEPT`.
- **Dano por ator** (`recordDamage`, :486-517): só golpes (S2 e Attack Spell do S5) alimentam `damageBy`. **Cura não gera ameaça.**
- **Taunt** (`applyTaunt`, :392-414; `castTaunt` em `party-hunt.ts` :571-589): Exeta Res no 3 × 3 do Knight, 6000 ms, só quando uma criatura da área visa outro membro ativo; `cancelTauntsBy` (:466-475) solta o taunt quando o Knight cai. **Só a partir do nível 20** (`PHASE_4_SPEC.md` :1360, :1735; `spell.challenge.level = 20`): o kernel não confere o nível ao lançar (`castable`, `hunt.ts:1350-1352`), porque o slot recusa na **configuração** a magia que o personagem não cumpre (SLT16, SPEC :1782) — não é lacuna pelo SPEC (V no texto; a recusa na configuração, fora do motor, não foi conferida no código).
- **Perseguição** (`creatureStep`, `party-hunt.ts` :378-395): a criatura anda para um tile de corpo a corpo do alvo, se não estiver adjacente. Não há fuga, dança, distância de ataque nem volta ao spawn.
- **Ataque** (`strikeStep`, :491-504): um golpe corpo a corpo no alvo adjacente, no intervalo do conteúdo. **A criatura do GI não tem lista de ataques**: o rato tem `attack: { intervalMs: 2000, maxDamage: 8 }` (`rookgaard.json`). Não há seleção de ataque.
- **Rato** (`rookgaard.json`, igual em `ed317a8b`): `nearest 100`, `changeTarget { 4000 ms, 0% }` — nunca troca por período; escolhe o mais próximo, empate para o slot mais baixo.

### 1.3 Onde a ordem de assento entra (V)
| Fator | Onde | O que a ordem decide |
|---|---|---|
| Formação física | trilha (`trailPredecessor`, `party-space.ts` :260-270; `relink`, `party-hunt.ts` :506-524), assento inicial (`seatParty` em `initialPartyState`, :938-966), ordem das chegadas e partidas no beat (:397-424) | quem segue quem, onde cada um fica |
| Ordem de processamento | S2 `attackStep` (:449-457), S4 `downStep` (:526-541), S5 `slotStep` (:591-609) | quem golpeia, cai e age primeiro no tick; com o fluxo de combate único, **quem recebe qual sorteio** |
| Prioridade de cura | `alliesOf` (:543-547) → `lowestHealthAlly` (`kit.ts:449-466`) | desempate da cura de aliado (o primeiro) |
| Desempate das criaturas | `bySlot` (`party-targeting.ts` :180-181) | quem a criatura escolhe quando dois atores empatam |
| Agendamento das ações | S5 por ator (cada ator roda todos os seus slots antes do próximo) | se a cura de um ator vem antes do ataque do outro |

## 2. Referências (paráfrase; GPL e nExBot sem LICENSE só por conceito)
- **Canary S7** (`Hokz/canary@f6b81a85`, GPL-2.0) — baseline do GI (`PHASE_4_CANARY_SOURCE_MAP.md` §10):
  - `src/creatures/monsters/monster.cpp` :905-1063 (`searchTargetImmediate`): um sorteio escolhe a estratégia pelos pesos; `nearest` por Chebyshev com desempate **para o primeiro da lista de alvos** (ordem de chegada, com `pushFront` para quem ataca, :676-708, :783-801); `health` absoluta; `damage` pelo mapa de dano; `random` uniforme.
  - :2150-2209 (`onThinkTarget`): a troca periódica, com a chance, busca **aleatório** para criatura corpo a corpo (`targetDistance <= 1`) e "nearest" para as de distância — o GI aplica os pesos nas duas (ADAPT). O *challenge* bloqueia a troca enquanto dura (`challengeFocusDuration`, :3479-3490).
  - :2452-2560 (`getNextStep`, `doFollowCreature`): segue o alvo por caminho; sem caminho, "dança" com `staticAttackChance`; foge abaixo de `runAwayHealth` (`isFleeing`, :1469-1471); volta ao spawn sem jogadores na tela; passo aleatório ocioso.
  - :2104-2149 (`canUseAttack`, `canUseSpell`): lista de ataques e feitiços com intervalo, chance e alcance — a **seleção de ataque** do Canary.
- **TFS** (`otland/forgottenserver@1561fa9`, GPL-2.0), `src/monster.cpp`: mesma estrutura; `nearest` usa **distância de Manhattan** (:498-520); a troca periódica corpo a corpo também é aleatória (:955-959); o *challenge* fixa 8000 ms (:1992-2009).
- **nExBot** (`19632d4`, sem LICENSE), `targetbot/monster_ai.lua` e módulos: o bot **modela o monstro do lado do cliente** (direção, padrões de feitiço, "ameaça imediata", previsão de ondas) para fugir e escolher alvo. Não é IA de servidor; o conceito útil é que o adversário observa quem o monstro está visando.
- **Tabelas de ameaça (MMOs clássicos, só conceito):** ameaça por dano e por cura, com o tanque gerando ameaça extra. **O GI e o Canary não têm** (PO-Q5: "no generic aggro system").

## 3. Método (EXP-07-1)
Tudo roda numa **cópia** do motor (`ea111dbd`), fora do GI. `experiments/EXP-07-1/make.py` aplica remendos de laboratório controlados por `globalThis.__exp07`. **Sem flags, as saídas do motor remendado são idênticas às do motor base** (sha de eventos, estado e sorteios; controle de identidade abaixo). Nenhuma regra nova entra no motor: cada flag só **reordena** o que o motor já faz.

| Fator | Flag | O que muda (e só isso) |
|---|---|---|
| F — formação física | `trail` | a ordem da trilha (`slotIndex` → posto na trilha), o assento inicial e a ordem das chegadas/partidas do beat |
| P — ordem de processamento | `proc` | a ordem dos atores em S2 (golpe), S4 (queda) e S5 (slots de ação) |
| H — prioridade de cura | `heal` | a ordem dos aliados que a cura de aliado percorre (`alliesOf`) |
| T — desempate das criaturas | `tie` | a ordem de slot que `bySlot` usa para desempatar — o que também permuta a lista de `pickRandom` (`party-targeting.ts:290`) na estratégia random |
| agendamento | `sched: 'phase'` | S5 por **fase** (fase 0: regeneração e Health Potion de todos; 1: curas; 2: Mana Potions; 3: suporte; 4: ataques) em vez de **por ator** (motor, PO-Q7) |
| sorteio | `rng: 'role'` | um fluxo de sorteio **por papel** (K, D, S) e um fluxo 'C' comum às criaturas e às defesas dos atores, derivados da mesma semente e reiniciados a cada corrida; o motor usa **um** fluxo compartilhado |

O sorteio por papel existe só no laboratório: com o fluxo compartilhado do GI, trocar a ordem de dois atores também troca **quais números** cada um recebe. Com fluxos por papel, cada ator puxa do seu próprio fluxo; o que muda entre células é estrutural **mais** a divergência que se acumula depois que as ações se separam (os fluxos dessincronizam e o fluxo 'C' é comum). Não é um isolamento perfeito; é a melhor separação disponível.

**Knight e Exeta Res:** o contrato dá o taunt ao Knight **só a partir do nível 20** (§1.2). As rodadas de **nível 18 rodam com o Knight sem Exeta Res** (`NO_TAUNT=1`); as de nível 20, com. (A primeira rodada do nível 18 deu o taunt ao Knight, fora do contrato; a Review HIGH apontou, e ela foi refeita. Os arquivos antigos ficam em `evidence/EXP-07-1/fora-do-contrato/`, só como registro. As rodadas de nível 20 foram refeitas junto e reproduziram as anteriores em 5.760/5.760 sha.)

**Rodadas** (20 sementes, 600 ticks; ML0 = Magic Level do modelo, x3–x5 ratos; ML real = Magic Level **ilustrativo** do laboratório, D/S 15 e K 4, x5/x6/x8 ratos; composições do R&D-06):
- `order` — assento KDS (`[K, druida heal-friend, S]`) e KDsS (`[K, druida light-healing, S]`); cada fator em `[0,1,2]` (motor) ou `[0,2,1]` (KSD); KDS com as 16 células + 2 de agendamento por fase; KDsS com as 6 células de "um fator por vez"; sorteio compartilhado e por papel; níveis 18 e 20. **11.520 corridas.** Mede também os golpes recebidos **antes da primeira queda do Knight** (`hitsPreK`).
- `heal` — KDS, druida heal-friend com aliados na ordem do motor (K antes de S) e invertida (`heal=[2,0,1]`, S antes de K); os dois sorteios; níveis 18 e 20. **960 corridas (480 pares).**
- `profiles` — assento nativo, perfis de alvo **de laboratório** para o rato (conteúdo, não regra: o `TargetingProfile` já é configurável por criatura, PO-Q5), Knight com e sem Exeta Res, níveis 18 e 20: 5.760 corridas; mais o braço R100c0 (random sem troca periódica) no nível 20: 480. **6.240 corridas.** No nível 18 só o braço "sem taunt" vale para o contrato.
- Total: **18.720 corridas**, das quais 1.440 (braço com taunt do nível 18 em `prof-*-18`) estão fora do contrato e não são usadas: **17.280 válidas**. `orderViolations` = 0 em todas (a ordem PO-Q7 dos slots de cada ator nunca foi quebrada).

**Controles (`equiv.mjs`, `evidence/EXP-07-1/equiv.json`; `healpos.ts`; `pairs.mjs`):**
| Controle | Resultado |
|---|---|
| Identidade: lab sem flags = motor base (party) | 96/96 sha iguais |
| Identidade: ordens explícitas `[0,1,2]` = motor | 48/48 |
| Solo (`simulateHunt`) com as flags de ordem e agendamento ligadas = motor | 48/48 — esperado por construção (o caminho solo não lê as flags de ordem); confirma que o remendo não vaza para o solo. O sorteio por papel não se aplica ao solo |
| **Completude**: KDS com F+P+H+T em `[0,2,1]` = assento KSD nativo, comparando a lista **ordenada** de eventos e o estado inteiro rotulados por papel | 48/48 (sorteio compartilhado) e 48/48 (por papel) |
| Partição k ∈ {1, 5, 30} (determinismo entre spans) | 84/84 |
| Controle negativo: cada fator sozinho muda o sha | F, P, T, agendamento, sorteio: 12/12. H com `[0,2,1]`: 0/12 — **não é controle negativo**: para o druida (slot 1) essa troca não muda a ordem dos aliados (K continua antes de S) |
| **Controle positivo de H** (`healpos.ts`; testa a função `lowestHealthAlly` do motor, sem remendo — não a flag `heal` de ponta a ponta; a flag só reordena a lista que essa função recebe): percentuais exatamente iguais → a ordem decide (K antes de S → K; S antes de K → S); percentuais diferentes → a ordem não importa | ok |

Os controles de `equiv.mjs` são estruturais e, no nível 18, ainda rodam o Knight com Exeta Res (fora do contrato); como só comparam o laboratório com o motor ou com o assento nativo na mesma configuração, a conclusão não muda.

A completude responde à pergunta do GO **no escopo medido** — a troca dos slots 1 ↔ 2 numa party de 3, com H nulo nesse par: **os quatro fatores esgotam o efeito dessa troca de assento**. Party de 4 e outras permutações não foram medidas.

## 4. Resultados — a ordem da party decomposta
### 4.1 O efeito total (assento KDS × KSD nativo, wipes em 60, sorteio por papel; compartilhado entre parênteses)
| Cenário | KDS | KSD |
|---|---|---|
| KDS ML0 nível 18 / 20 | 19 (18) / 25 (20) | 3 (8) / 7 (6) |
| KDS ML real nível 18 / 20 | 12 (10) / 11 (11) | 4 (9) / 6 (5) |
| KDsS ML0 nível 18 / 20 | 6 (5) / 9 (5) | 5 (5) / 7 (8) |
| KDsS ML real nível 18 / 20 | 21 (18) / 30 (23) | 17 (18) / 25 (24) |

É o F-06-10 do R&D-06: no KDS, o feiticeiro no Slot 2 (índice 1; o Slot 1 é o Frontline) ajuda no ML0; no ML real a diferença fica perto do ruído (§7). No KDsS (os dois atores de trás se curam) o assento quase não importa. (O R&D-06 mediu 22 → 8 no KDS ML0 18 com outras sementes e com o taunt no nível 18; mesmo sentido.)

### 4.2 Formação (F) e desempate (T)
Com P e H do motor, as quatro combinações de F × T (wipes / c/caído / caiu D / caiu S / % dos golpes no D / % no S; sorteio por papel):

| Cenário | F=KDS T=KDS (motor) | F=KSD T=KDS | F=KDS T=KSD | F=KSD T=KSD |
|---|---|---|---|---|
| KDS ML0 18 | 19 / 35 / 27 / 19 / 15,1 / 24,2 | **2** / 36 / 8 / 2 / 21,3 / 6,2 | 12 / 37 / 13 / 12 / 9,7 / 28,1 | 5 / 36 / 7 / 10 / 15,9 / 17,7 |
| KDS ML0 20 | 25 / 40 / 29 / 25 / 15,6 / 28,7 | **2** / 41 / 7 / 2 / 21,1 / 7,7 | 14 / 43 / 18 / 14 / 12,8 / 28,5 | 8 / 41 / 8 / 15 / 13,9 / 21,7 |
| KDsS ML0 18 | 6 / 42 / 14 / 6 / 23,7 / 16,4 | **0** / 41 / 0 / 0 / 23,4 / 4,3 | **0** / 41 / 0 / 0 / 7,4 / 22,3 | (todos KSD) 5 / 43 / 5 / 19 |
| KDsS ML real 18 | 21 / 58 / 41 / 21 / 33,9 / 20,4 | **0** / 57 / 0 / 1 / 24,2 / 3,3 | **1** / 57 / 7 / 1 / 9,8 / 26,3 | (todos KSD) 17 / 58 / 17 / 37 |
| KDsS ML real 20 | 30 / 60 / 54 / 30 / 45,9 / 26,5 | **3** / 60 / 3 / 9 / 33,5 / 11,5 | **4** / 60 / 11 / 4 / 19,7 / 34,8 | (todos KSD) 25 / 60 / 25 / 52 |

(Sorteio compartilhado: mesmos sinais e ordens de grandeza, `order-*-summary.tsv`, `effects.tsv`. KDS ML real: F e T sozinhos mudam wipes de −9 a +3, sem padrão.)

**O que é verificado (V):**
1. **Trocar só F ou só T derruba os wipes** (KDsS ML real 20: 30 → 3 e 30 → 4; KDS ML0 20: 25 → 2 com F); trocar os dois (o assento KSD nativo) **no KDsS** só muda quem cai por último (6 → 5, 9 → 7, 21 → 17, 30 → 25); **no KDS** também reduz os wipes (ML0: 19 → 5 e 25 → 8 com P e H do motor; 19 → 3 e 25 → 7 no assento nativo), (I) porque troca quem fica exposto: o feiticeiro, que se cura, no lugar do druida heal-friend, que não se cura.
2. **O efeito acontece depois que o Knight cai.** O Knight é o primeiro a cair em quase todas as corridas com queda; a exceção é o KDS ML real, onde o druida cai primeiro em 0–25 de 60 conforme a célula. "c/caído" (quase sempre = "o Knight caiu") **quase não muda** com F ou T no KDS ML0 e no KDsS (35 / 36 / 37 / 36 no KDS ML0 18; 60 em todas no KDsS ML real 20); o que muda é se o resto da party sobrevive a ele. **Exceção: KDS ML real**, onde F muda "c/caído" (por papel, nível 18: 37 → 26 com F e 27 com F+T; compartilhado, nível 20: 32 → 39 com F) — ali o druida também cai primeiro em parte das corridas.
3. **Antes da queda do Knight**, ele recebe 78–92% dos golpes; no motor, o ator do **meio da trilha, que vence os empates** (D), recebe 0–8%, e o do **fim da trilha** (S), 8–17%. Trocar F põe o druida no fim e o feiticeiro no meio: antes da queda, D 8–18% e S 0–2%. Ou seja: **antes da queda, o segundo alvo é o fim da trilha, não o Slot 2 (índice 1).**
- Escolhas de alvo com empate (`%escolhas c/ empate`): 28–76% nestas células (nearest) — o desempate é frequente.

**O mecanismo depois da queda não foi identificado (H).** Candidatos: com o Knight fora, o ator do meio passa a liderar a trilha (`relink`) e, se também vence os empates, junta os dois canais; com F ou T trocados, os canais ficam em atores diferentes. A parcela de golpes depois da queda **não** confirma isso sozinha (KDS ML0 18: D/S 49 / 49% no motor × 45 / 52% com F, e wipes 19 × 2), então a explicação fica como hipótese. Separar os canais seria mudar contrato decidido (§6, R-07-2).

### 4.3 Prioridade de cura (H): sem efeito observado
- No par KDS ↔ KSD, o druida heal-friend vê os aliados na mesma ordem (K antes de S) nos dois assentos: H é nulo **por construção** nesse par (0/60 pares mudam em todas as células).
- Teste dirigido (`heal`, S antes de K): **480/480 pares com sha idêntico** (960 corridas; níveis 18 e 20, os dois sorteios, os dois ML; o druida curou cerca de 16 vezes por corrida).
- **Por quê (V, `kit.ts:449-466`):** `lowestHealthAlly` escolhe o **menor percentual** de vida abaixo do limiar; a ordem dos aliados só decide **empate exato** de percentual. O controle positivo (`healpos.ts`) mostra que, com empate exato, a ordem decide. Nesta amostra nenhum empate exato decidiu uma cura (I: não instrumentado diretamente; o sha idêntico mostra que nenhuma cura mudou de alvo).
- **Escopo:** K, D e S têm vidas máximas diferentes, o que torna o empate exato raro. Com aliados da mesma vocação e nível (party de 4, ou dois atores iguais) o empate é plausível; não foi medido.

### 4.4 Ordem de processamento (P): pequena no wipe
- Sozinho, P muda wipes em −4 a +2 por 60 (`effects.tsv`); muda os sha de 60/60 pares.
- No KDS ML real, P trocado reduz "c/ caído" (−8 a −12 por 60, nos dois sorteios). O mecanismo **não foi isolado** (H: quem golpeia primeiro em S2 decide qual rato morre antes). REQUIRES_EXPERIMENT.

### 4.5 Agendamento (por ator × por fase): sem efeito observado, mas **há caminho estrutural**
- Com sorteio por papel: **479/480 desfechos idênticos** (o sha difere pela ordem dos eventos no mesmo tick). O par que diverge é do KDS ML real nível 18 (Knight sem taunt), com Δwipes +1.
- Com o sorteio compartilhado do GI: 60/480 desfechos iguais; Δwipes −2 a +3 por 120 — sobretudo redistribuição dos números entre atores.
- **Caminhos estruturais existentes (V por leitura):** (a) por fase, todas as Health Potions (fase 0) vêm antes de todas as curas; por ator, a cura de aliado do druida (slot 1) lê o percentual do feiticeiro (slot 2) **antes** da poção dele; (b) um taunter fora do slot 0 mudaria a ordem entre o taunt e os ataques de quem vem antes. O caminho (a) foi exercitado só raramente nesta amostra (1 par: KDS ML real 18, x6, semente 19 — no tick 225, por ator, o druida cura o feiticeiro com heal-friend (+179); por fase, o feiticeiro bebe a Health Potion (+80) antes e a cura não sai; traço conferido pela Review HIGH rodada 2); (b) não foi exercitado (o Knight está sempre no slot 0).
- Conclusão: sem efeito relevante **nesta amostra**; não é nulo por construção. O agendamento por ator é contrato (PO-Q7) e fica.

### 4.6 Sorteio compartilhado × por papel
O sorteio compartilhado **não cria** o efeito da ordem: as tabelas por papel e compartilhadas têm os mesmos sinais. Ele adiciona ruído — a só redistribuição do sorteio (fase × ator, compartilhado) mudou wipes em −2 a +3 por 120 nesta rodada (e em até 9 por 120 na rodada fora do contrato). Para medir efeitos de ordem, o sorteio por papel é a ferramenta certa — **só no laboratório**: no GI, o fluxo único é o contrato verificado (determinismo e replay).

## 5. Resultados — IA de monstro (perfis de laboratório, assento nativo)
Perfis: N = nearest 100, H = health 100, D = damage 100, R = random 100, MIX = 70/10/10/10; c0/c25 = chance de troca periódica 0% ou 25% a cada 4000 ms. O rato do GI é **N100c0**. Linhas completas em `prof-*-summary.tsv` e `prof-r0-summary.tsv`. Afirmações sobre o taunt usam **só o nível 20** (§3).

### 5.1 Alvo e proteção do Frontline (% dos golpes no Knight, nível 20, com taunt)
| Perfil | KDS ML0 | KDS ML real | KDsS ML real |
|---|---|---|---|
| N100c0 (rato do GI) | 61% | 73% | 33% |
| H100c0 (menor vida absoluta) | 48% | 68% | 23% |
| D100c0 (maior dano) | 48% | 78% | 22% |
| R100c25 (aleatório, com troca) | 68% | 75% | 51% |
| R100c0 (aleatório, sem troca) | 66% | 76% | 48% |

- **health** usa vida **absoluta** (V): o Knight, com a maior vida máxima, raramente é o menor. Mesmo assim recebe 40–68% dos golpes no KDS ML real (os outros estão fora de alcance ou bloqueados), mas raramente **cai** (1–4 vezes em 60; o druida 20–35).
- **damage**: 94–97% das escolhas são empate (no início ninguém causou dano) e o desempate (slot mais baixo) decide. Quem concentra depende de quem bate: no KDS ML real, o Knight (78%); no KDsS, o druida (KDsS ML0 20: 43,8% no D × 38,9% no K).
- Escolhas com empate por estratégia: nearest 27–68%; health 3–9%; damage 94–97%.
- **Proteção do Frontline:** no KDsS ML real nível 20 o Knight cai em 59–60 de 60 corridas com nearest, health, damage e MIX; a proteção é parcial em todos os perfis.

### 5.2 Troca de alvo e perseguição
- Com c0, `PERIODIC` = 0 (V); com c25, cerca de 1.700–2.400 trocas periódicas por 60 corridas.
- **random** (com ou sem troca periódica) tem os menores wipes na maioria das combinações do nível 20 (R100c25: 0–5; R100c0: 0–11) e passa **71–86%** dos ticks de criatura viva com o alvo fora do alcance, contra **57–74%** do nearest.
- O braço R100c0 separa os dois efeitos: N100c25 troca ~2.000 vezes e persegue tanto quanto N100c0; R100c0 não troca e persegue tanto quanto R100c25. **O efeito vem da estratégia random** (alvos espalhados, mais andar), **não da troca periódica** (V nesta amostra).
- `BLOCKED_SWITCH`/`ALL_BLOCKED` (o alvo está bloqueado por outras criaturas) aparecem em todos os perfis: o corredor e a trilha bloqueiam o acesso aos de trás.
- `HOLD` = 0 (sempre há candidato).

### 5.3 Interação com o suporte: o taunt (Exeta Res), nível 20
Pares com a mesma semente, Knight com × sem Exeta Res (`taunt-pairs.tsv`, 28 combinações):
- **Parcela de golpes no Knight:** sobe com o taunt em 27 de 28 combinações; a exceção (KDsS ML real D100c0) tem 0,2 casts por corrida. É o efeito que o contrato prevê.
- **Abates:** de −25,6 a +12,2 por corrida. Com random e MIX, quase sempre menos (−6 a −26, exceto KDsS ML real MIX +1,2); com nearest, misto (−19,5 a +12,2); com damage, ~0.
- **Wipes** (corridas com wipe só com taunt × só sem, somando as 4 combinações de cada perfil): N100c0 15 × 29; N100c25 18 × 22; H100c0 8 × 9; D100c0 3 × 4; R100c25 6 × 3; R100c0 10 × 3; MIX 20 × 11. **Com o rato do GI (N100c0) o taunt tende a ajudar**; com random e MIX tende a atrapalhar.
- Hipótese do custo (H, não isolada): o taunt puxa criaturas para o Knight, ele persegue e ataca menos, e o mana gasto não vai para o ataque.
- **Conclusão (I):** efeito de **balanço de conteúdo** (perfil da criatura, custo e duração do feitiço), não de regra.

### 5.4 Seleção de ataque, posicionamento, aggro/ameaça
- **Seleção de ataque:** não existe no GI (V): uma criatura tem um golpe corpo a corpo. O Canary tem lista de ataques e feitiços com chance, intervalo e alcance (§2). Não foi experimentada: seria regra nova.
- **Posicionamento:** a criatura só anda para o corpo a corpo (V); não há distância de ataque, fuga, dança nem volta ao spawn. Idem: regra nova.
- **Aggro/ameaça:** **ausente por contrato** (PO-Q5 `LOCKED`; SLT18). O R&D-07 não propõe tabela de ameaça. A cura não gera alvo (V).

## 6. Respostas ao GO
| Pergunta | Resposta |
|---|---|
| Alvo | Por perfil configurável (pesos nearest/health/damage/random), desempate para o slot mais baixo (V). O desempate decide 3–97% das escolhas, conforme a estratégia. |
| Aggro / ameaça | Não existe e não deve existir (PO-Q5 `LOCKED`). O único override é o taunt. |
| Troca de alvo | Periódica pela chance do perfil; forçada quando o alvo cai, sai do alcance ou está bloqueado (`FORCED`, `BLOCKED_SWITCH`, `ALL_BLOCKED`). A troca periódica em si não mudou o tempo de perseguição; a estratégia random mudou. |
| Perseguição | Anda até o corpo a corpo do alvo; 51–92% do tempo de criatura viva é perseguição, conforme o perfil e a composição. |
| Seleção de ataque | Inexistente no GI (um golpe). Lista de ataques seria regra nova, fora do GO. |
| Posicionamento | Só aproximação. Fuga/dança/spawn seriam regra nova. |
| Proteção do Frontline | Antes de cair, o Knight recebe 78–92% dos golpes; ele cai primeiro em quase todas as corridas com queda (60/60 no KDsS ML real nível 20; 57–58 no 18). O taunt aumenta a parcela dele. |
| Interação com o suporte | Taunt: §5.3. Cura não gera ameaça; a prioridade de cura não mudou nada nesta amostra (§4.3). |
| Efeito da ordem — formação e desempate | **Grande**: trocar só um dos dois derruba os wipes; o efeito aparece **depois da queda do Knight**; mecanismo H (§4.2). |
| Processamento | Pequeno no wipe; reduz "c/ caído" no KDS ML real; mecanismo não isolado (§4.4). |
| Prioridade de cura | Sem efeito observado (480/480 pares); só age em empate exato de percentual (§4.3). |
| Agendamento | Sem efeito relevante observado (479/480 com sorteio por papel), mas há caminho estrutural (poção × cura de aliado) (§4.5). |
| Permutações equivalentes com mesmas sementes | Completude 48/48 + 48/48 para a troca dos slots 1 ↔ 2 numa party de 3 (§3). |
| Determinismo / solo | Partição 84/84; identidade 96/96 e 48/48; solo inalterado 48/48. |

## 7. Limites
- Só **ratos** (o único conteúdo de criatura do GI hoje) e perfis de laboratório.
- **ML real é ilustrativo** (R&D-06 §7).
- O **sorteio por papel** e o agendamento por fase **não existem no GI**: são instrumentos de medida, com o resíduo de divergência descrito em §3.
- 60 corridas por célula. Ruído: numa célula de 60 corridas com ~30% de wipes, o desvio binomial é ~3,5, e a diferença entre duas células ~5; a redistribuição do sorteio moveu wipes em −2 a +3 por 120 nesta rodada (até 9 na rodada fora do contrato, §4.6). As diferenças de ML real do KDS (12 → 4, 11 → 6) e as de P ficam perto do ruído; as de F sozinho no KDS ML0 (−15 a −23) e de F ou T sozinhos no KDsS ML real (−14 a −27) ficam fora dele; as do KDsS ML0 (−5 a −9) ficam perto.
- Taunt: o mecanismo do custo não foi isolado. Nível 18 sem taunt, como o contrato manda.
- Composições de 3 atores; só a troca dos slots 1 ↔ 2. Party de 4 não foi medida.
- O mecanismo do efeito F/T depois da queda do Knight não foi identificado.

## 8. Recomendações e achados
`recommendations/RD-07_RECOMMENDATIONS.md` (R-07-1..9) e `FINDINGS_INDEX.md` (F-07-01..12). A orientação de UX (R-07-3) e o critério de teste (R-07-9) viram a **RIP-0017**; o resto são contratos mantidos ou experimentos pendentes.
