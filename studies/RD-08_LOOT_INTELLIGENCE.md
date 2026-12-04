# R&D-08 — Loot Intelligence (geração, posse, elegibilidade, filtro, capacidade, overflow, economia e desempenho)

**GO:** mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy` (2026-12-03 23:38 UTC).
**Escopo:** avaliar os contratos de recompensa aprovados do GI, incluindo D1 e a fatia 4 de R4 em andamento, sem tocar nem interromper o Game Studio. Preservar a paridade solo, o determinismo, a conservação de itens e as regras aprovadas. Toda melhoria é proposta de pesquisa, nunca mudança automática.
**Revalidação:** main do GI `ed317a8b` (2026-12-03 23:53 UTC, sem commits novos); PR #143 aberto, head `e418e549` (base `ed317a8b`), lido só por snapshot local.
**Natureza:** **V** = verificado (leitura com arquivo e linha, ou experimento reproduzível); **I** = inferência do laboratório; **H** = hipótese.

## 1. O GI hoje (V, leitura)

### 1.1 Contratos aprovados
- **Gold e loot de party** (`DECISIONS.md` :929-936, `LOCKED` 2026-09-28). O Gold de um abate é dividido igualmente entre os atores vivos, e o resto vai para o slot mais baixo. Cada parte vai para o Gold Pouch do próprio personagem. Um item físico nunca é duplicado: vai para a primeira Loot Pouch com espaço, em ordem de slot. Com todas as bolsas cheias vale o `loot-skipped` de hoje, e uma Loot Capacity cheia nunca encerra a caçada.
- **Regras A–D** (`DECISIONS.md` :938-956, `APPROVED` pelo PO em 2026-10-09).
  - A: a elegibilidade é decidida no ponto de processamento de cada abate.
  - B: a Stamina para de ser consumida quando o ator cai.
  - C: cada candidato usa a sua própria Loot Policy, com fall-through determinístico. A leitura do Diretor acrescenta que um candidato cuja política recusa o item, cuja bolsa não tem espaço ou cuja Capacity não basta passa o item adiante.
  - D: um ator com Stamina zero sai dos candidatos de loot físico, e a parte de Gold dele não é redistribuída.
- **SPEC §9.7** (`PHASE_4_SPEC.md` :1403-1442):
  - "Loot uses the pooled Loot Capacity (`DOMAIN_MODEL.md` §5.7)". Cada item vai para no máximo um ator. Cada candidato é julgado pela sua própria política, pelo espaço da sua própria bolsa e pela sua própria Capacity.
  - "Stamina filters after the split" (`ADR-014`, I14).
- **`DOMAIN_MODEL.md` §5.7** (:598-621):
  - Uma Loot Capacity cheia não encerra a caçada (`LOCKED BY PRODUCT`).
  - A capacidade é "pooled across the Active Party", como um orçamento só.
  - O loot é materializado na liquidação, dentro da mesma transação do XP e do Gold.
- **Penalidade de queda e morte** (SPEC :1394-1395; design §5.4 :228-234; `run.ts` :2389-2397). A penalidade de um ator caído é a perda por morte de hoje, liquidada uma vez. Sem 7 bênçãos, a Loot Pouch é esvaziada e o Gold Pouch é perdido; com 7, os dois ficam (proteção binária).
- **Sinalizado pelo PO para o Design Stress Test** (`DECISIONS.md` :710-712; SPEC :1434-1438): se o item deve se perder quando todas as bolsas estão cheias, ou se precisa de overflow ou de uma condição de parada. Até lá vale o `loot-skipped`.

### 1.2 Geração (motor) e identidade (domínio)
- **Motor** (`hunt.ts` :760-800, `killCreature`):
  - O Gold é sorteado no fluxo de combate.
  - O loot físico é sorteado num fluxo próprio (`lootRng`), entrada por entrada, na ordem autorada. Cada entrada tem um número **fixo** de sorteios: um para a chance (a menos que seja certa) e um para a quantidade (a menos que mínimo e máximo sejam iguais). Assim, cair ou não cair nunca muda quantos números a próxima entrada consome.
  - O motor só diz o que caiu. Política, espaço e Capacity são estado durável e ficam com o domínio.
- **Identidade** (`items/rarity.ts`, `rollIdentity`): a raridade e os afixos saem de um terceiro fluxo (`streams.identity`). Um item que não é `rarityEligible` (queijo, poção) não consome sorteio.
- **Solo** (`hunt/run.ts` :1533-1595): por queda, na ordem identidade → `accepts` (política) → `placeInPouch`. Uma recompensa com Stamina zero cai inteira.

### 1.3 Party na fatia 4 (PR #143, `party-rewards.ts`; pura, sem chamador de produção, C5)
- **Testemunha** (`party-hunt.ts`): no ponto de processamento de cada abate, os slots não caídos, em ordem crescente. Um abate em S2 conta um ator que S4 derruba no mesmo tick; um abate em S5 não conta.
- **`goldShares`**: `floor(G/n)` para cada testemunha e o resto para o slot mais baixo, tudo em bigint. O `n` conta quem está com Stamina zero.
- **`settlePartyRewards`**: cada membro passa pelo seu próprio portão. A parte de quem não foi recompensado, resto incluído, não é redistribuída.
- **`placeDrop` (D1)**:
  - Sem candidato: `ineligible`, sem sorteio.
  - Com candidato: a identidade é sorteada **uma vez**, antes de qualquer candidato. Os candidatos são tentados em ordem de slot: política, depois espaço, depois Capacity. A colocação é tudo-ou-nada e acontece no máximo uma vez.
  - O motivo do skip é o do primeiro candidato cuja política aceitou o item; é `policy` só quando todas recusaram.
  - D2 (sortear por candidato) e D3 (sortear sempre) foram rejeitadas no design (§4, :167-187); o §6.2 adota D1.
- **`placeInPouch`** (`items/move.ts` :459-540), por candidato e por queda:
  - guarda de congelamento, testemunha de runtime, trava da Loot Pouch;
  - espaços livres e plano de colocação; se não há plano, `no-space`;
  - Capacity, em que um empilhável pesa peso × quantidade; se não cabe, `over-capacity`;
  - só então escreve.
  - Capacity = 400 oz + 10 oz por nível acima do 1 (`custody.ts` :88; `shared/constants.ts` :84-88). Há 20 espaços por bolsa (`items.lootPouchSpaces`).
- **Travas**: a liquidação trava **todos** os participantes primeiro, em ordem de `characterId` (design §5.3). Por isso a trava por candidato dentro de `placeInPouch` é reentrante (I: não há interbloqueio novo).
- **DB adiado, pendente da decisão C1 do Diretor** (notas da fatia 4 :89, :110-111; opções A e B abertas): a ligação em `run.ts`, a persistência e PXP7/8/10/11 ficam para a fatia seguinte. Os testes da fatia 4 cobrem as funções puras: PXP3 (D1, fall-through, motivo do skip, resto e Stamina zero), PXP4 e PXP9.

### 1.4 Conteúdo autorado (V)
- O único monstro é o rato: 5 XP, Gold 1–4 com chance 1, queijo com chance 0,3941 e quantidade 1.
- O queijo pesa 4,00 oz, empilha até 255 e o serviço o compra por 2 gold.
- A tabela de raridade e os afixos existem, mas nenhum monstro autorado derruba item elegível a raridade. Por isso o laboratório usa uma tabela de loot **sintética** (`synA`, §3).

## 2. Referências (só paráfrase; Canary e TFS são GPL-2.0; o nExBot não tem LICENSE e é usado só por conceito)
- **Canary**, fork baseline `f6b81a85`.
  - **Posse.** O corpo pertence a quem causou mais dano, ou ao dono desse invocador (`monster.cpp` :3314-3323). Membros da party do dono podem abri-lo (`party.cpp` :735). Não há distribuição automática: cada jogador saqueia.
  - **Geração.** Um callback gera o loot com um fator pessoal (`ondroploot__base.lua`). Cada item tem chance × um fator aleatório de 95–105% (`monstertype.lua` :39-40). Um único número aleatório decide se o item cai e também a quantidade (:48, :59). O RNG é global, sem semente nem replay (`functions.lua` :68-76).
  - **Quick loot** (`game.cpp` :3584-3640). Uma lista aceita ou ignorada (os mesmos dois modos da Loot Policy do GI) e contêineres por categoria, com fallback para o principal (:3747). Um empilhável pode ser movido **em parte** quando falta espaço. O jogador é avisado de falta de Capacity ou de espaço.
- **TFS** `1561fa91`.
  - O loot só é gerado se o dono do corpo tiver mais de 14 h de Stamina (`default_onDropLoot.lua` :12). A mensagem de loot vai para a party (:35).
  - Com o corpo sem espaço livre, a função de geração **retorna antes de sortear** (`container.lua` :6). O consumo do RNG passa a depender do estado do contêiner.
- **nExBot** `19632d4`, só conceitos.
  - Uma lista de itens ou "todo item".
  - Uma **Capacity mínima** abaixo da qual o bot para de saquear (`looting.lua` :46, :105, :244-247).
  - Um limite de perigo para saquear (:239-240).
  - Contêineres aninhados quando o principal enche (:343, :481-523).
  - Corpos ordenados por distância (:858-866).
  - Não há prioridade por valor.
- **Leitura (I).** O GI já é mais forte que as referências em determinismo: tem fluxos separados, número fixo de sorteios por entrada e identidade só para quem pode receber. Nenhuma referência distribui loot automaticamente entre membros. A Capacity mínima do nExBot e o aviso de bolsa cheia do Canary são as duas ideias que conversam com a pergunta de overflow do PO (§5.7).

## 3. Método (EXP-08-1)
- **Código e fluxos (V).** O motor e o domínio vêm do snapshot do PR #143, e o laboratório os importa sem cópia: `simulateHunt`, `simulatePartyHunt` (com testemunha), `placeQuantity`, `settlePartyRewards`, `settleRewardsByKill`, `lootCandidates`, `placeDrop`, `goldShares`, `rollIdentity` e `accepts`. Os fluxos de combate, loot e identidade são separados e semeados, como no GI.
- **Três shims só do laboratório:**
  - `@global-idle/shared` sem `ids.ts`, que importa `uuid`, ausente aqui;
  - os esquemas zod do `game-data` reduzidos a uma verificação de `kind` (descarta defaults e transformações do zod; para os 5 itens, o rato e a tabela de raridade usados, todos os campos estão explícitos no conteúdo);
  - os módulos de banco que `policy.ts` importa e que `accepts` não usa.
- **Modelo do laboratório (não é código do GI):**
  - A Loot Pouch e a Capacity ficam em memória e espelham `placeInPouch`: plano de colocação, depois Capacity, tudo-ou-nada.
  - O nível fica fixo durante a corrida; o GI usa o nível até o abate.
  - A carga inicial é **sintética**: Knight 150 oz, Paladin 120 oz, druida e feiticeiro 80 oz. O consumo de poções não é descontado.
  - Os **parâmetros de combate** do harness são **sintéticos**, herdados do EXP-07-1 (`harness.ts` :58-64): vida base 150, CLUB, ataque 30 a cada 2000 ms, armadura 4, poção de vida 60–90 abaixo de 25%, 10 poções de vida e 20 de mana. Eles determinam abates por hora, quedas e mortes, e portanto todos os números por hora.
  - Os valores de mercado são **sintéticos**, exceto o queijo (2): lança 5, adaga 10, capacete 12, casaco 15. A raridade multiplica o valor por 1/2/5/10/25/100.
- **Grade:**
  - composições n1 (K), n2 (K, S), n3 (K, DS, S) e n4 (K, P, DS, S), todas no nível 20 e no ML0 (Exeta Res permitido no 20);
  - dano do rato ×1 (autorado) e ×4 (sintético, para haver quedas);
  - loot `rat` (autorado) e `synA` (sintético: queijo 0,3941; capacete 0,08; casaco 0,04; adaga 0,06; lança 0,10 em quantidade 1–3);
  - 10 sementes, 3600 ticks (1 h), k = 30, totalizando 160 corridas do motor;
  - n1 usa o motor solo, porque o de party exige de 2 a 4 atores.
- **Variantes de liquidação sobre o mesmo registro do motor:**

  | Variante | O que é |
  |---|---|
  | `V0` | produção: D1, ordem de slot, política "coletar tudo" |
  | `pol` | o slot 0 recusa FOOD e a lança |
  | `stam` | o slot 0 tem 20 min de Stamina, ativada |
  | `rr` / `ll` | ordens de **laboratório** (rodízio; mais Capacity livre primeiro) |
  | `D2`, `D2pol`, `D2stam` | o desenho rejeitado D2, com e sem as mudanças acima |
  | `D3`, `D3pol`, `D3stam` | o desenho rejeitado D3, com e sem as mudanças acima |
  | oráculo **pooled** | um único ator virtual com a soma das Capacities, cargas e espaços; só onde o conjunto de candidatos nunca muda (sem queda, Stamina ampla) |

- **Controles:**
  - paridade solo: 40 corridas, com o caminho solo (réplica de `run.ts`) contra o caminho de party com um ator;
  - partição: k ∈ {1, 5, 30}, 10 corridas de 2400 ticks com Stamina esgotável;
  - conservação de itens e de Gold em todas as 1760 liquidações.
- **Desempenho:**
  - tempo de relógio (`performance.now`, não CPU) do motor e da liquidação do laboratório;
  - tentativas de `placeInPouch` por queda, multiplicadas pelas consultas por tentativa contadas na leitura estática (I).

## 4. Resultados

### 4.1 Determinismo e D1 (V)
| Teste | Resultado |
|---|---|
| Paridade solo: caminho de party com 1 ator × réplica do solo (eventos, Gold, bolsa, nº de sorteios de identidade) | **40/40 iguais** (rat e synA; Stamina ampla e esgotável) |
| Partição k ∈ {1, 5, 30}: registro do motor e liquidação | **10/10 iguais** (×1 e ×4, synA, slot 0 com 20 min) |
| Conservação: colocado + skip + inelegível = caído; bolsa = colocado; Gold postado + sem dono = G | **1760/1760** itens, **1760/1760** Gold |
| D1: quedas com identidade diferente ao mudar política, Stamina ou ordem (synA, 80 corridas) | **0** em pol, stam, rr e ll |
| D2 (rejeitada): idem | **2423 quedas em 58/80 corridas** (pol); **1535 em 30/80** (stam) |
| D3 (rejeitada): desfechos | iguais a D1 em 160/160 e 40/40 (ver abaixo) |
| D3: posição do fluxo de identidade | difere em **10/40** corridas de paridade (synA esgotada: em média 263,5 × 75,2 sorteios) e em 10/160 da grade |

- **Por que D3 não muda desfecho (V + I).** Dentro de uma corrida, ficar sem candidato não tem volta: não há revive na Fase 4 (SPEC :311, :1382), e a Stamina só cai. Os sorteios extras de D3 acontecem depois do último item que alguém poderia receber. Eles só mudam a posição do fluxo, e isso é exatamente o que o PTY9 ("the same stream positions", design :80-81) proíbe. Fica confirmado que D1 é a única das três que é ao mesmo tempo invariante ao estado das bolsas e às políticas (contra D2) e solo-compatível (contra D3).

### 4.2 Capacidade e overflow (V no modelo; cargas e valores sintéticos)
Médias por corrida, `V0`, com a duração média. As corridas ×1 duram cerca de 1 h. As corridas ×4 terminam em wipe (n1 2,8 min; n4 21 min). A versão normalizada por hora está em `perhour.tsv`. "skip por Capacity" conta eventos de queda; as colunas "qtd" contam quantidade.

| comp | dano | loot | duração | abates/h | qtd caída | qtd coletada | skip por Capacity | skip por espaço | 1º skip (s) | tentativas/queda |
|---|---|---|---|---|---|---|---|---|---|---|
| n1 | ×1 | rat | 59,6 min | 1233 | 492 | 110 | 382 | 0 | 1024 | 1,00 |
| n1 | ×1 | synA | 59,6 min | 1233 | 953 | 41 | 796 | 0 | 250 | 1,00 |
| n4 | ×1 | rat | 60 min | 2309 | 917 | 481 | 436 | 0 | 2017 | 3,24 |
| n4 | ×1 | synA | 60 min | 2309 | 1800 | 172 | 1412 | 0 | 491 | 3,86 |
| n4 | ×4 | synA | 21 min (wipe) | 1799 | 489 | 172 | 277 | 0 | 487 | 2,36 |

- **A Capacity enche antes dos espaços.** Nenhuma corrida teve skip por espaço: com os pesos autorados, 20 espaços nunca chegam a encher.
- **Só com conteúdo autorado:**
  - Um Knight solo de nível 20 enche a Capacity de queijo em cerca de 17 min. Depois disso, 78% do queijo da hora é perdido.
  - Uma party de 4 enche em cerca de 34 min.
- **Com `synA`:** a party de 4 coleta 9,6% do valor sintético caído (937 de 9782 por hora). Isso faz do overflow o desfecho dominante numa caçada idle de 1 h, e a pergunta do Design Stress Test deixa de ser marginal (I).
- **"Valor perdido trocável".** É o valor bruto das quedas puladas quando algum candidato carregava uma linha inteira de menor valor cuja remoção abriria Capacity suficiente. Fica em 550–974 por hora em `synA` ×1, cerca de 11% do valor perdido. **Não é teto nem piso**, só ordem de grandeza: considera só remover uma linha inteira (remover parte de uma pilha de queijo aumentaria o número), não desconta o valor removido e avalia cada queda isolada, sem a troca anterior. Os valores são sintéticos.
- **Loot Policy.** É a ferramenta que já existe: com o slot 0 recusando FOOD e a lança (`pol`), o valor que esse slot coleta sobe (n1 synA: 280 × 236 por hora com menos itens) e o espaço vai para equipamento.

### 4.3 Posse e distribuição (V no modelo)
- **Concentração.** A primeira-que-cabe em ordem de slot concentra o loot no slot 0 só no começo. Quando as Capacities saturam (×1), a divisão final fica perto de 1/n: n4 com 0,23/0,24/0,26/0,26 e n3 com 0,30/0,35/0,35.
- **Ordens de laboratório:**
  - em ×1 nenhuma ordem coloca menos que `V0`: de 0% a +3,7% (n2 synA: `rr` +2,4%, `ll` +2,5%; n4 synA: `ll` +3,7%);
  - em n2 e n4 ×4 synA o **colocado** cai: n4 151,7 (`rr`) e 150,3 (`ll`) contra 172,3 em `V0` (−12/−13%), n2 72,9/71,5 contra 82,7 (−12/−14%). Em n3 ×4 synA e em ×4 rat não muda (n3: 131,3/132,6 contra 132,1).
  - **Mas o colocado não é o que fica** (§4.3a). Todas as 80 corridas ×4 terminam em wipe: sem bênçãos, o retido é 0 em todas as ordens. Em n2 ×1 synA (o Knight cai em 8/10 corridas, entre 3222 e 3557 s), o retido pelos slots não caídos é 50,6 (`V0`), 52,7 (`rr`) e 55,1 (`ll`): a ordem de slot retém **menos**, porque concentra o loot no Frontline, que é quem cai.
  - Leitura (I): a ordem de slot usa cedo a Capacity do Frontline. Isso coleta mais quando ele cai **com** 7 bênçãos e retém menos quando ele cai **sem** elas.
- **Pooled × por candidato.** O oráculo com um orçamento só coleta **+0 a +1 item por hora** (44 corridas comparáveis). A "folga pooled" contada no momento do skip (até 750 quedas por hora) é só a soma de restos menores que um item. Na prática o fall-through por candidato **é** o orçamento pooled do §5.7.
- **Partir uma pilha entre bolsas**, como o Canary faz em parte, ganharia no máximo o que o oráculo mostra: nada mensurável aqui.
- **Quedas e Stamina zero (regras A e D).** Com ×4, uma média de 22,7 quedas **por corrida** em n4 synA (65,7 por hora; corridas de 21 min) e 3,7 em n2 (35,0 por hora; 6,8 min) foi perdida enquanto um ator **caído** ainda tinha espaço. Isso é a regra A `APPROVED` funcionando, não um defeito.

### 4.3a Penalidade de queda: o que fica com a party (V no modelo; `retention.tsv`)
| comp | dano | loot | corridas com queda / wipe | colocado (V0) | retido sem bênção | Gold postado | Gold retido sem bênção |
|---|---|---|---|---|---|---|---|
| n1 | ×1 | rat | 2 / 2 | 110 | 88 | 3071 | 2462 |
| n2 | ×1 | synA | 8 / 0 | 84,5 | 50,6 | 4586 | 2473 |
| n3, n4 | ×1 | — | 0 / 0 | igual | igual | igual | igual |
| todas | ×4 | — | 10 / 10 | 10,8–255 | **0** | 77–1564 | **0** |

- Com 7 bênçãos, o retido é igual ao colocado (proteção binária, `run.ts` :2389-2397).
- O modelo aplica a perda ao fim da corrida; no GI ela é liquidada na queda. O total retido é o mesmo, porque um caído não recebe mais nada (regra A).
- Esta é a consequência principal de cair para o loot (tópico 3 do GO): ela pesa muito mais que o loot perdido com espaço sobrando num caído.

### 4.4 Gold: o resto vai para o slot mais baixo (V)
| comp (×1, só corridas sem queda) | parte do Gold por slot | teoria com G uniforme em 1..4 |
|---|---|---|
| n2 (2 corridas) | 0,598 / 0,402 | 0,60 / 0,40 |
| n3 | 0,600 / 0,200 / 0,200 | 0,60 / 0,20 / 0,20 |
| n4 | **0,703** / 0,099 / 0,099 / 0,099 | 0,70 / 0,10 / 0,10 / 0,10 |

- **Sem Stamina esgotada e sem queda** (I): como o Bank é compartilhado pela Game Account (PO-Q4, `DECISIONS.md` :666-667), o total da conta não muda.
- **Com queda sem bênção** (V no modelo): o Gold fica no Gold Pouch, que é perdido na queda. O resto concentra 58–70% do Gold no slot 0, que é o Frontline e quem mais cai. Em n2 ×1 (o Knight cai em 8/10 corridas), a party retém em média 2473 de 4586 Gold por corrida (54%).
- **Com o slot 0 esgotado aos 20 min de 60:**

  | comp | Gold sem dono medido | Teoria, regra atual (2/3 × parte do slot 0) | Teoria, só a parte igual (2/3 × 1/n) |
  |---|---|---|---|
  | n2 | 39,6% | 40,0% | 33% |
  | n3 | 41,0% | 40,0% | 22% |
  | n4 | **50,2%** | 46,7% | 17% |

  O medido em n4 fica acima da teoria porque 71,3% do Gold cai depois dos 20 min, não 2/3 (68,6% em n2, 68,1% em n3; ponderado por Gold, mesmas 10 sementes, rat ×1, `killfrac.tsv`).

  O resto de cada abate do rato vai para o slot esgotado e se perde. É a combinação de três regras aprovadas: o resto vai para o slot mais baixo, a Stamina filtra depois da divisão, e nada é redistribuído.
- O efeito é forte quando o G por abate é pequeno perto de n (rato: 1–4 gold) e some quando G ≫ n (I).

### 4.5 Economia (V no modelo; valores sintéticos fora do queijo)
- **Gold por hora da conta:**

  | comp | Gold da conta por hora | Por personagem |
  |---|---|---|
  | solo | 3090 | 3090 |
  | n2 | 4586 | 2293 |
  | n3 | 5440 | 1813 |
  | n4 | 5782 | 1446 |

  A party de 4 rende 1,87 × o solo para a conta, ou 0,47 × por personagem. São valores postados; sem bênção, o que cai com quem é derrubado se perde (§4.3a: n2 retém 2473 dos 4586, e o solo, 2462 dos 3071, porque 2/10 Knights solo morrem).
- **Queijo:** coletado inteiro, valeria 985 gold por hora para o solo (24% da renda com o Gold). Com a Capacity, rende 220 (7%).
- **Torneira e sumidouro.** Na caçada de ratos o loot físico é uma torneira pequena perto do Gold, e a Capacity a limita mais do que qualquer regra de divisão. Medir o efeito econômico real exige tabelas de loot e preços autorados de outras criaturas (REQUIRES_EXPERIMENT).

### 4.6 Desempenho
- **Motor (V):** cerca de 0,6 s de relógio por hora de caçada para uma party de 4 (synA), Node 22, uma thread.
- **Liquidação em memória do laboratório (V):** 48 µs por queda. Isso **não** representa a produção, que é limitada pelo banco.
- **Banco (I, leitura estática de `placeInPouch`):** cada tentativa faz cerca de 8 idas ao banco antes de concluir `no-space`, e 9 antes de `over-capacity`:

  | Passo | Idas ao banco |
  |---|---|
  | guarda de congelamento | 1 |
  | testemunha de runtime (trava, claim, transação, run) | cerca de 4 |
  | trava da bolsa | 1 |
  | contagem de espaços | 1 |
  | leitura dos itens carregados | 1 |
  | Capacity (lê os itens de novo) | +1 |

  - Com as bolsas saturadas, cada queda tenta todos os candidatos: 3,86 tentativas por queda em n4 synA, ou cerca de **35 idas ao banco por queda**.
  - Com 1565 quedas por hora, são cerca de 54 mil idas por caçada-hora só para concluir `loot-skipped`.
  - Mil caçadas simultâneas dariam cerca de 15 mil consultas por segundo nesse regime.
  - É estimativa, não medida: o laboratório não tem o banco do GI.
- **Ordem de travas (V, design §5.3):** todos os participantes são travados antes, então não há interbloqueio novo por causa do fall-through.

## 5. Respostas ao GO
1. **Geração e RNG determinístico.** Manter (V). Os fluxos são separados e cada entrada tem número fixo de sorteios, ao contrário do TFS, que não sorteia com o corpo cheio. A identidade fica só para quem pode receber, e só D1 é invariante e solo-compatível (§4.1).
2. **Posse e distribuição na party.** Manter a ordem de slot (`LOCKED`). Ela não concentra o loot no fim. As alternativas de laboratório não mudam o total em ×1. Quando o Frontline cai, a ordem de slot coleta mais com 7 bênçãos e **retém menos** sem elas (§4.3, §4.3a). A diferença é pequena (em valor retido, n2 ×1 synA: `ll` +10,8%, `rr` −0,9% em relação a `V0`) e só ocorre em quedas; não justifica reabrir uma regra `LOCKED`, mas é informação para o PO.
3. **Elegibilidade e participantes caídos.** As regras A e D funcionam como aprovadas. A consequência principal de cair é a penalidade de queda: sem bênção, a Loot Pouch e o Gold Pouch do caído se perdem (§4.3a), e o resto do Gold concentra no Frontline o que está em risco. O Gold sem dono do slot esgotado também é maior que a parte igual por causa do resto (§4.4). **Pergunta ao PO** (RIP-0020).
4. **Filtro e prioridade.** A Loot Policy (modos e regras por item, categoria e raridade, alinhados ao quick loot do Canary) é a ferramenta do jogador e não precisa de mudança. Prioridade por valor seria regra nova (RIP-0021).
5. **Capacidade, peso e Loot Pouch por membro.** Com os pesos autorados a Capacity é o limite real, não os 20 espaços. O fall-through por candidato equivale ao orçamento pooled (+0 a +1 item por hora).
6. **Valiosos e overflow.** O overflow domina uma caçada de 1 h. Uma condição de parada opcional "Loot Capacity cheia" tem **duas leituras**: `DECISIONS.md` :46 diz "does not force exit by default", mas a SPEC :1434-1438 diz que uma condição de parada "would amend that invariant", e `DOMAIN_MODEL.md` :602-603 não tem o "by default". Por isso é decisão do PO, possivelmente emenda de regra `LOCKED`. Também exige trabalho técnico: nenhuma condição de parada existe no código, e espaço e Capacity só são decididos na liquidação (RIP-0021). Trocar por valor também é decisão de produto.
7. **Eficiência e economia.** Os números estão no §4.5. O efeito real depende de conteúdo que ainda não existe.
8. **Desempenho com caçadas e parties simultâneas.** O motor é barato. O custo provável está no banco do fall-through quando tudo está cheio. Proposta técnica: RIP-0019. Os testes de regressão para a fatia de ligação estão na RIP-0018.

**Pendência do PO no RIP-0017:** validar as recomendações de formação com outras criaturas, níveis, vocações e Magic Levels. Continua `REQUIRES_EXPERIMENT`: o GI só tem ratos, e o R&D-08 não muda isso.

## 6. Limites
- **Conteúdo.** Só ratos autorados. `synA`, ×4, as cargas iniciais, os parâmetros de combate e os valores são sintéticos. O nível fica fixo e o consumo de poções não é descontado da carga.
- **Mortes.** Todas as corridas ×4 terminam em wipe (2,8 a 21 min), o Knight cai em 8/10 corridas de n2 ×1 e 2/10 Knights solo morrem em ×1. Os números "colocados" ignoram a penalidade; o retido está em §4.3a.
- **Peso de não empilháveis (I, observação para o Diretor, F-08-14).** `move.ts` :514 soma o peso de um não empilhável uma vez só, mas uma queda dele com quantidade > 1 vira várias linhas (`equipment.ts` :201, :216). O esquema de loot aceita `max > 1` para qualquer item (`schema.ts` :190-197). O GI subconta esse peso, e o modelo replica. Não é alcançável com o conteúdo autorado.
- **Modelo.** O GI usa a carga real, que muda no tick (RE0), e o nível até o abate. O modelo em memória espelha `placeInPouch`, mas não foi comparado com o banco, adiado até a decisão C1. A penalidade de queda é aplicada ao fim da corrida, não no tick da queda. A paridade solo compara a **réplica** do caminho solo com `placeDrop`, não o `run.ts` executado.
- **Composições e níveis.** Quatro composições fixas, todas no nível 20 e no ML0, com 10 sementes cada.
- **Métricas.** O valor "trocável" é ordem de grandeza, nem teto nem piso. O custo de banco é estimativa de leitura estática.
- **Ambiente.** n1 usa o motor solo. O snapshot é do PR #143 aberto, não do main; as funções da fatia 4 ainda podem mudar na revisão do PR.

## 7. Recomendações e achados
`recommendations/RD-08_RECOMMENDATIONS.md` (R-08-1 a R-08-9), `FINDINGS_INDEX.md` (F-08-01 a F-08-15), RIP-0018 a RIP-0021.
