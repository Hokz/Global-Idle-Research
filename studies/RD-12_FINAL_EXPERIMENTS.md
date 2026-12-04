# R&D-12 — Experimentos finais: determinismo, partição, conservação e interações das RIPs aprovadas

**Mandato:** GO do Diretor na mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr` (2026-12-04 14:26:48 UTC), com os registros `7414220866` (PDR-6) e `7414325253` (reconciliação final) do PR #143 adotados por ela. Texto literal em `CLAUDE.md`.

**Base:** GI `main` `ed317a8b`; PR #143 head `e418e549` (aberto), conferidos às 14:30 UTC por `gh api --method GET`. O motor e as funções de domínio vêm do snapshot local somente leitura do PR #143 (o mesmo do EXP-08-1/09-1/10-1). O EXP-12-2 usa a cópia do motor do `main` `ea111dbd` (= `ed317a8b`) com as flags do EXP-06-1. Nada foi escrito no GI. T8, o Game Studio e o Controller continuam em HOLD.

**Regra de leitura:** tudo aqui é **medida de laboratório** (motor real em conteúdo do rato e tabela sintética `synA`; liquidação, Depot, BANK, resgates e concorrência em **modelo**). **Nada é medida do Global Idle.** As medidas do GI (transação real, travas, pool de conexões, D-4) continuam obrigatórias pela RIP-0022, antes da ativação da fatia 5.

## 0. O que foi escolhido e o que não foi refeito
Critério do GO: "Prioritize determinism, partition invariance, conservation and interactions between approved RIPs. Reuse existing experimental evidence. Do not repeat validated experiments without a concrete reason."

| Pergunta | Já validada antes | O que faltava | R&D-12 |
|---|---|---|---|
| Partição do motor | F-10-04 (18/18) | — | não refeita |
| STOP_HUNT por truncagem na **liquidação** | F-10-10 (20/20) | "não cobre o estado do motor nem os bloqueios de suprimentos" (RIP-0021 campo 11) | **EXP-12-1 `supply`** |
| PDR-6, gatilho de suprimento | nunca medida (decisão de 14:21) | zero inicial, esgotamento, zero persistente, reposição, partição | **EXP-12-1 `supply`** |
| Conservação com filtro (emenda 4), custódia (emenda 5), inelegíveis (emenda 6), negativos (emenda 7), BANK e guarda de início (14:26) | só a forma antiga da conservação (EXP-09-1) | o contrato final inteiro numa liquidação, com controles negativos | **EXP-12-1 `settle`** |
| Capacidade dinâmica | F-10-13 (caso A) | o gatilho ZERO da PDR-3 (X15) | **EXP-12-1 `micro`** (reusa os casos do EXP-10-3) |
| Resgate × início concorrentes | nunca | teste exigido às 14:26 | **EXP-12-1 `conc`** (modelo abstrato) |
| RIP-0014/0015 × bloqueios de poção (X6) | consumo de poções (F-06-08) | o tick do gatilho e a partição sob as regras | **EXP-12-2** |

Não refeitos: EXP-08-1 (D1), EXP-09-1 (pool e elegibilidade coletiva), EXP-10-1/10-2 (desempenho e banco modelo), EXP-10-3 (ordem da capacidade dinâmica), EXP-06/07 (cura e ordem). A capacidade cheia (OD-6r, 14:26) é a variante `full` já medida no EXP-09-1; o R&D-12 só confirma que o pool não depende da carga individual.

## 1. EXP-12-1 `supply` — PDR-6 no rastro real do motor
**Montagem.** `engine12.ts` = `engine10.ts` do EXP-10-1 sem mudança, mais `run12`. O motor do PR #143 já emite, a cada poção bebida, um evento com o estoque restante (`supply` para Health Potion, `mana` com `source: 'potion'` para Mana Potion; na party, com `targetSlot`). O detector correto ('edge') dispara quando o estoque passa de positivo a zero **no tick do evento**. Composições n1 (Sorcerer), n2 (Knight + Sorcerer), n4 (Knight, Paladin, Druid, Sorcerer); nível 8; rato ×1 e ×4; 10 sementes; 1.800 ticks; k ∈ {1, 5, 30}; estoques: zero (0/0), esgotamento (3/3) e reposição (3/3 com +3/+3 a cada membro nos ticks 300 e 600, fronteira comum a todos os k). Respostas ALERT (não para) e END (para no fim do tick do gatilho). Munição: o motor tem a contagem (`projectilesUsed`), mas o kit do laboratório não usa lançador; **não medida**.

**END com término no fim do tick.** O GI avança em spans de k ticks. Se o gatilho cai no meio do span, o detector correto descarta o span e o ressimula do seu início por (t − início) ticks, a partir do estado e dos fluxos salvos (o motor é reiniciável; F-10-04). Dois detectores errados de propósito: 'edge-boundary' compara os estoques nas fronteiras do span e encerra na fronteira; 'level-boundary' dispara sempre que o estoque está em zero na fronteira.

**Resultados** (`evidence/EXP-12-1/supply-summary.json`, `supply.tsv`, `supply-partition.tsv`):

| Propriedade (PDR-6) | Correto ('edge') | Negativos |
|---|---|---|
| Partição k ∈ {1, 5, 30} (gatilhos, tick de fim, estado final do motor, fluxos, XP, Gold e loot da liquidação) | **ALERT 180/180, END 120/120** | 'edge-boundary': ALERT difere em 120/180 (os 60 iguais são os de estoque zero, sem gatilho), END em 59/120; 'level-boundary': ALERT 180/180 e END 119/120 diferem |
| Zero inicial não dispara | **120/120** (garantido pela estrutura: o detector exige estoque anterior > 0 e o motor não bebe com estoque zero) | o valor do teste está no negativo: 'level-boundary' dispara em 120/120 |
| Zero persistente não redispara (≤ 1 por ator × recurso) | **120/120** | 'level-boundary' redispara em 60/60 |
| Esgotamento dispara | 120/120 | — |
| Reposição + novo esgotamento redispara | 30/60: todos os 30 de ×1; nos 30 de ×4 a caçada termina antes do tick 300 da reposição (menos de 300 spans com k = 1; a causa não foi registrada) | — |
| END termina no fim do tick do gatilho (`state.tick = t`) | **60/60** com qualquer k (esse check vale por construção do detector; a prova é a partição END 120/120 com o estado do motor no hash) | 'edge-boundary' termina até **k − 1 ticks depois**: com k = 5, em 51/60 corridas (máx. 4 ticks; média 2,2 sobre as 60, 2,55 sobre as 51 atrasadas), XP diferente em 31/60; com k = 30, em 59/60 (máx. 29; média 18,2 sobre as 60, 18,56 sobre as 59), XP diferente em 56/60 |
| Custo da ressimulação | k = 5: 51 ressimulações em 60 corridas, 130 ticks descartados (máx. 4); k = 30: 59, 1.095 ticks (máx. 29) | — |

**Semântica do tick (achado do próprio laboratório).** O `tick` de um evento do motor é o número do tick que o contém, contado de 1: o motor incrementa `span.tick` antes de qualquer evento do tick (`hunt.ts` :1940 e `party-hunt.ts` :640 no snapshot `e418e549`). O estado no fim desse tick tem `state.tick = t`; com k = 1 não há nenhuma ressimulação (`resims = 0` em todas as linhas de k = 1 de `supply.tsv`). A primeira rodada do laboratório truncou em `t + 1` e quebrou a partição em 59/120 casos de END; a saída dela foi descartada e não fica como evidência (só a linha do log de 14:41). Um teste de regressão do GI precisa fixar essa convenção.

## 2. EXP-12-1 `settle` — o contrato final na liquidação
**Montagem.** `settle12.ts` (modelo do laboratório) sobre os spans do motor real (synA ×1, 3.600 ticks; n1, n2, n4; níveis 2, 8 e 20; 10 sementes; k ∈ {1, 5, 30}). Ordem por abate: elegibilidade coletiva (portões reais de `settlePartyRewards`) → XP e Gold (emenda 1) → nível efetivo → capacidade Σ `capacityFor` **cheia** dos sobreviventes → por queda, sorteio de identidade, filtro da party, colocação (`placeDrop` real) → gatilhos da PDR-3. Fechamento: Depot com 6 slots livres; o que não cabe fica pendente; Gold no BANK com ID de operação; dois resgates (o jogador libera 2 e depois 50 slots); guarda de início depois do fechamento e de cada resgate.

Variantes corretas: `base` (filtro aceita tudo), `filter` (recusa raridade COMMON, aceita queijo; o filtro depende da raridade sorteada), `stamina` (o último membro esgota a Stamina aos 5 min: oportunidades inelegíveis), `light` (cargas individuais zero), `pouch` (solo com Loot Pouch de 4 slots). Cada `neg*` é uma implementação errada de propósito.

**Resultados** (`evidence/EXP-12-1/settle-summary.json`, `settle.tsv`, `settle-partition.tsv`; 90 casos por variante, 30 da `pouch`):

| Teste | Resultado |
|---|---|
| Partição k ∈ {1, 5, 30}, todas as variantes (corretas e negativas) | **1.200/1.200 iguais** (13 variantes × 90, mais 30 da `pouch`) |
| Todas as identidades nas corretas: gerado = admitido + recusado pelo filtro + desperdiçado (por queda e por quantidade); admitido = Depot + pendente no fechamento; pendente antes = resgatado + pendente depois; IDs únicos; Gold no BANK uma vez; guarda de início | **390/390** (base, filter, stamina, light 90 cada; pouch 30). **Autoconsistência do modelo:** a conservação do resgate e "nenhum resgate nem corrida criados na recusa" valem por construção (o modelo não cria nada quando recusa); o que transfere são os negativos abaixo |
| OD-6r: pool independente da carga individual (`base` = `light`, hash) | 90/90, **por construção** (o modelo só lê as cargas no negativo); o teste útil é o negativo da linha seguinte |
| D1 com filtro: o filtro não move o fluxo de identidade (`base` e `filter` com o mesmo estado final do fluxo e o mesmo número de sorteios) | **90/90** |
| Negativo: capacidade líquida (capacidade − carga) | pego 90/90 (o pool passa a depender da carga) |
| Negativo: filtro antes do sorteio | pego 90/90 (fluxo ou resultado muda) |
| Negativo: sortear para registrar a oportunidade inelegível | pego 90/90 (fluxo muda) |
| Negativo: pendente perdido quando o Depot enche | pego 87/87 (os 3 sem pendente não exercitam) |
| Negativo: início sem guarda | pego 87/87 |
| Negativo: resgate repetido sem idempotência | pego 87/87 (ID duplicado) |
| Negativo: Gold depositado duas vezes | pego 90/90 |
| PDR-3: NOFIT só para queda aceita pelo filtro que não cabe | em `filter`, NOFIT = desperdiçadas por capacidade em 90/90 (**autoconsistência**: o modelo grava um NOFIT a cada desperdício); o que discrimina: o negativo que dispara também por queda recusada tem NOFIT **estritamente maior** em **77/77** casos; nos outros 13 a diferença é zero, lida como "não exercitado" (o negativo é o correto mais disparos extras, então nunca fica abaixo; a condição não foi calculada à parte) |

**Negativos do campo 17 da RIP-0018:** rodados aqui: filtro que pula sorteio, Gold duplicado, resgate duplicado, pendente perdido no fechamento, capacidade líquida, início sem guarda, NOFIT por recusa do filtro e o **D3 no pool** (sortear a identidade numa queda de abate bloqueado; aqui com o nome "sorteio para registrar inelegíveis", porque registrar a oportunidade é o pretexto do erro); o nível gravado no §3 (`micro`); o início concorrente no §4 (`conc`, modelo abstrato). **Não rodados:** portão por membro (já coberto pelo EXP-09-1) e expiração automática do pendente (o modelo não tem tempo).

**Ponto de método (vale para os testes do GI):** **todos os controles negativos são invariantes à partição** (as 1.200 comparações incluem as negativas). Partição igual **não** prova conservação, custódia, idempotência nem guarda; cada propriedade precisa do próprio oráculo, como a emenda 4/5/7 já pede.

**Volumes do modelo (synA, 1 h, só para escala):** em `base`, 70.122 quedas elegíveis geradas, 8.478 admitidas e 61.644 desperdiçadas por capacidade; **61.644 gatilhos NOFIT brutos** (um por queda aceita que não cabe, ~685 por corrida) contra 60 gatilhos ZERO. Pendente no fechamento em 87/90 corridas (1.874 itens no total); depois dos dois resgates, 7. Na `stamina`, 64.813 quedas inelegíveis registradas à parte, sem sorteio. Na `pouch`, 1.467 gatilhos POUCH.

## 3. EXP-12-1 `micro` — X15 (casos construídos do EXP-10-3)
(`evidence/EXP-12-1/micro.tsv`)
- **Caso A** (solo, armazenamento no limite, o abate do tick 101 sobe de nível, o do 102 traz 1 queijo): com o nível efetivo ('kill-xp'), gatilhos `[ZERO@100]` com k = 1, 5 e 30. Com o nível gravado no fim do span (negativo), `[ZERO@100]` com k = 1 e `[ZERO@100, NOFIT@102]` com k = 5 e 30: **a lista de gatilhos muda com a partição**. A regressão X15 da RIP-0018 §5c pega esse erro.
- **Caso B** (o abate que sobe traz o queijo): o negativo dá `NOFIT@101` em todos os k. Igual entre k, diferente do correto: só um golden do nível efetivo pega.
- **Caso C** (party de 2, armazenamento a meio, o membro 1 cai no tick 60): o gatilho ZERO aparece no **tick 61**, o primeiro abate depois da queda, porque o modelo lê a capacidade pela testemunha do abate. Se o ZERO deve ser avaliado no tick da queda ou no próximo abate é o "exact capacity stop boundaries" do Architect.

## 4. EXP-12-1 `conc` — guarda de início × fechamento e resgate (modelo abstrato)
(`evidence/EXP-12-1/conc.tsv`.) Não é o GI: cada operação é uma sequência de passos sobre `{run ativa, pendente}`; "sem trava" enumera todas as intercalações; "trava da conta" torna cada operação atômica.

| Operação A | Operação B | Isolamento | Intercalações | Violações (corrida criada com pendente) |
|---|---|---|---|---|
| fechamento em duas escritas (encerra a run, depois grava o pendente) | início | sem trava | 10 | **2** |
| fechamento atômico | início | sem trava | 4 | 0 |
| resgate parcial "no lugar" (remove só o resgatado) | início | sem trava | 4 | 0 |
| resgate parcial "apaga tudo e reinsere o resto" | início | sem trava | 10 | **4** |
| qualquer um | início | trava da conta | 2 | 0 |

Leitura (I): a guarda de início é segura se (a) o fechamento grava o fim da run e o pendente na mesma transação, (b) o resgate nunca deixa o pendente transitoriamente vazio, e (c) o início lê run ativa e pendente sob a mesma trava ou o mesmo instantâneo. O protocolo de travas do GI não foi medido; é o "validated lock protocol" do registro de 14:26.

## 5. EXP-12-2 — gatilhos de suprimento sob as regras de mana aprovadas (X6)
**Montagem.** Motor `lab63` do EXP-06-1 (flags desligadas = motor base, provado lá). Braços: `base`, `C-g20` (RIP-0015, regra C refinada), `R30` (RIP-0014 com piso 30%, configuração possível; o padrão é 0%), `C-g20+R30`. Solo Sorcerer, Druid e Knight no nível 13 (rato ×2 e ×3); party KDS e KS no nível 18 (×3); estoques HP/Mana 3/3, 0/3 e 3/0; 20 sementes; 600 ticks; k ∈ {1, 5, 30}. Mesmo detector 'edge'.

**Resultados** (`evidence/EXP-12-2/supply-rules-summary.json`, `supply-rules.tsv`):
- Partição dos gatilhos (tick, ator, recurso), do tick final e dos sorteios: **1.920/1.920** (480 por braço).
- Estoque zero não dispara: HP **640/640**, Mana **640/640** (garantido pela estrutura do detector, como no §1).
- O mesmo ator nunca esgota HP e Mana no mesmo tick: **1.920/1.920** (as duas poções dividem o cooldown). Atores diferentes no mesmo tick: **1** caso (party KDS, `base`). A deduplicação de alertas precisa tratar vários atores no mesmo tick.
- **Quando** a Mana Potion se esgota (mediana do 1º gatilho, estoque 3/3): o piso `R30` adia o esgotamento no Druid e no Sorcerer solo (×2: 57,5 → 77 ticks; ×3: 49 → 53; **as corridas do Druid e do Sorcerer solo deram resultados idênticos** em todos os 480 pares (mesmo hash), então é um único dado, não dois); no Knight e na party, nenhuma mudança. A `C-g20` não mudou nenhuma mediana nesta grade (com estoque 3 e limiar 30%, a poção esgota pelo limiar antes de a regra C agir). Com END, a configuração dos slots muda o fim da caçada: os goldens da RIP-0021 precisam fixar a configuração (X6 confirmada).

## 6. Riscos de implementação restantes
| # | Risco | Evidência | Dono |
|---|---|---|---|
| R1 | **END no meio do span** precisa do tick exato do gatilho dentro do span e de truncagem do **estado do motor** (ressimulação ou parada dentro do motor). Detectar na fronteira do checkpoint termina até k − 1 ticks depois e muda XP e loot | §1 (F-12-02) | Architect/Validar (campo 11 da RIP-0021) |
| R2 | Convenção do tick do evento (contado de 1; fim do tick = `state.tick = t`); um erro de um tick quebra a partição | §1 (F-12-03) | Architect; teste da RIP-0021 |
| R3 | **NOFIT bruto** dispara a cada queda que não cabe (~685 por hora no modelo). Sem deduplicação por estado (como a transição da PDR-6), o alerta vira ruído e o registro cresce | §2 (F-12-05) | Architect ("alert deduplication") |
| R4 | Ponto de avaliação do ZERO na queda de um membro (no tick da queda ou no próximo abate) | §3 caso C | Architect ("exact capacity stop boundaries") |
| R5 | Corridas da guarda de início: fechamento em duas escritas e resgate "apaga e reinsere" deixam passar um início com pendente | §4 (F-12-07) | Architect/Validar (protocolo de travas); teste de concorrência da RIP-0018 §5d item 5 |
| R6 | Partição igual não pega erro de conservação, custódia, idempotência nem guarda | §2 (F-12-04) | Testes com oráculo próprio (RIP-0018 campo 17) |
| R7 | Vários atores esgotando no mesmo tick | §5 | Architect (deduplicação) |
| R8 | A configuração dos slots (piso da RIP-0014) muda o tick do esgotamento e, com END, o fim da caçada | §5 (F-12-08) | Goldens da RIP-0021 com configuração fixa |
| R9 | Pendente no fechamento é comum quando o Depot é pequeno (87/90 no modelo); o fechamento escreve Depot e pendente na transação (X16) | §2 | Medida no GI pela RIP-0022 no D-4 |

## 7. Hipóteses não resolvidas (o laboratório não as transforma em regra)
- **H1 (munição):** o gatilho de AMMUNITION segue o mesmo detector de transição; o motor conta projéteis, mas nenhum kit do laboratório usa lançador. Não medido.
- **H2 (reposição no meio da caçada):** o motor atual não repõe suprimento durante a caçada; o EXP-12-1 repôs entre spans, numa fronteira comum a todos os k. Se a reposição real puder acontecer dentro de um span (comando de equipamento do RE3 ou loot), o detector precisa do evento de reposição no rastro.
- **H3 (custo):** a ressimulação descarta até k − 1 ticks por gatilho de END (≤ 1 com o polling de 2 s, F-10-10); o custo no GI depende da transação real (RIP-0022).
- **H4 (Depot):** o modelo conta o Depot em slots e libera espaço por resgate; o espaço real do Depot e sua regra de empilhamento são do GI.
- **H5 (concorrência):** o modelo do §4 é abstrato; o GI usa transações e travas de linha que o laboratório não mediu.
- **H6 (conteúdo):** só o rato real e a tabela sintética `synA`; volumes (desperdício, NOFIT, pendente) não valem para o conteúdo do jogo.
- **Fora do alcance do laboratório (R&D-11 §9):** os REQUIRES_EXPERIMENT que dependem de conteúdo real ou do GI (F-02-10, F-02-18, F-03-06, F-04-09, F-05-05, F-06-10, F-07-06, F-07-08, F-07-09, F-07-11, R-08-8, formação da RIP-0017) continuam abertos: o R&D-12 não os refez porque não há conteúdo nem GI novos que mudem a resposta.
- **H7 (Loot Pouch solo):** a Loot Pouch foi modelada em 4 slots; o tamanho real e a regra "pouch cheia" exata são do GI.

## 8. Requisitos preservados
- **D-4:** nenhuma medida aqui substitui a medida obrigatória da RIP-0022 no D-4 (transação real, pool, timeout), nem a evidência da transação de party antes da ativação da fatia 5.
- **T8:** HOLD; nada aqui é GO de implementação ("No implementation GO, WIP preserved, T8 HOLD, Controller paused, PR B deferred").
- **Regras `LOCKED`:** nenhuma tocada. Sem cópia de código externo; Canary, TFS e nExBot não foram usados nesta fase.
- **Código do GI:** compilado só no disco local (`/home/user/research-local/rd12/`); em `/mnt` ficam só o código do laboratório e a evidência.
