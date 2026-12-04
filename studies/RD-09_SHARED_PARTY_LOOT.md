# R&D-09 — Loot compartilhado da party, capacidade compartilhada e bloqueios de progressão

**Fase:** R&D-09 (Inventário e containers), na direção revisada pelo PO.

**Decisões que governam a fase** (texto literal em `CLAUDE.md` do laboratório):
- **D-PO-1** — contrato de recompensas revisado. PO, 2026-12-04 01:10 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXNFwDRxvL28x94sdDftGLD9`.
- **D-PO-3** — regras finais de capacidade. PO, 2026-12-04 01:59 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`: preservar o loot coletado quando a capacidade diminui; o estado acima da capacidade é válido e fica retido; loot novo que não cabe é rejeitado; a capacidade individual de suprimentos é independente; a capacidade de loot compartilhada vem dos membros sobreviventes; respostas configuráveis a bloqueios. Fecha a OD-7 e parte da OD-6 (§5).
- **D-PO-2** — loot compartilhado da party e automação de progressão, com 10 regras. PO, 2026-12-04 01:14 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`. Inclui "RIP-0020 is superseded" e "RIP-0021 evolves into configurable progression-blocker automation".

**Base de leitura:**
- main do GI `ed317a8b`, sem commits novos entre 01:10 e 02:00 UTC;
- PR #143 aberto, head `e418e549`, lido pelo snapshot somente leitura do R&D-08 (s4.tgz sha256 `2c354618…ca98`);
- Canary `666a60f6`, só paráfrase (GPL-2.0).

Nada foi escrito no Global Idle. As três decisões ainda **não estão no `main` do GI**: as emendas versionadas são do Diretor. Por isso o §1 é um mapa de impacto, não uma revalidação de regra.

**Rótulos:** V = VERIFICADO; I = INFERÊNCIA; H = HIPÓTESE. "V (modelo)" quer dizer verificado no modelo do laboratório.

## 0. Resumo
> **Atualização 2026-12-04 12:14 UTC:** o contrato final do PO respondeu às decisões em aberto deste estudo (OD-*, inclusive a OD-6 que o item abaixo dá como aberta). Ver §6b e `RD-09_OPEN_PRODUCT_QUESTIONS.md` §0, com os detalhes que ficam como leitura (I). O resumo abaixo é o da entrega de 01:45.

1. **D1 continua correto e serve ao pool compartilhado.**
   - Mecânica: um sorteio de identidade por queda de abate recompensado.
   - A réplica do solo VERIFIED coincide com o pool de um membro em 40/40 corridas, no desfecho e nos sorteios.
   - A identidade sorteada não depende da política, da capacidade nem da forma de contar a contribuição. Foram 0 diferenças em 16.100 comparações de itens elegíveis à raridade (94.684 comparações no total).
   - O que muda: com elegibilidade coletiva, um bloqueio por Stamina que **termina** (o membro esgotado cai depois) desloca a posição do fluxo nas quedas seguintes. A "invariância à Stamina" da RIP-0018 deixa de valer como estava escrita.
2. **A elegibilidade coletiva é cara quando um sobrevivente esgota a Stamina.** O caso medido: o slot 0 esgota aos 20 min de uma caçada de 1 h.

   | | Contrato revisado (coletivo) | Contrato por membro |
   |---|---|---|
   | Gold da hora que a party recebe | 28,7–34,0% | 49,8–60,4% |
   | XP da hora que a party recebe | 28,6–32,8% | 66,4–82,2% |

   - Cada outro membro gasta de 37 a 40 min de Stamina durante o bloqueio.
   - Se o membro esgotado **cair**, o bloqueio acaba (8/10 corridas n2 ×1).
3. **Sem queda, o pool compartilhado coleta o mesmo que as bolsas por membro** (+0 a +1 item em média em 1 h). A regra 5, a queda remove a contribuição, é o que muda o resultado:
   - nas corridas ×4 `synA` (sintéticas), 3–29% menos valor;
   - quando o pool já estava cheio, fica um **excedente já coletado** de 170 a 988 oz em média acima da nova capacidade. **Decidido pelo PO (D-PO-3):** o excedente é preservado, o estado acima da capacidade é válido e o loot novo que não cabe é rejeitado. É o que o modelo já fazia (o tudo ou nada de uma pilha que cabe em parte continua parâmetro).
4. **Os suprimentos não ocupam a capacidade compartilhada (D-PO-3).** Quanto cada membro contribui continua aberto (OD-6, reduzida): a Capacity inteira, ou a Capacity menos o equipamento, ou menos uma reserva de suprimentos se a capacidade de suprimentos sair da Capacity do personagem. No modelo, a variante `full` (Capacity inteira) coleta de 20 a 34% mais itens que a `net` (Capacity − equipamento − suprimentos) em ×1. Qual das duas fica mais perto da regra é leitura do laboratório (I), não decisão.
5. **A regra coletiva de XP e de skill não cabe só na liquidação.** O motor dá XP e tentativas de skill **durante a corrida**, pelo portão de cada ator (`progression.ts` :461-466, :477, :557-562). Um portão coletivo exige que cada ator conheça a Stamina dos outros. É uma questão técnica para o Diretor (F-09-11), fora do que o modelo cobre.
6. **Mudanças nas RIPs:**
   - RIP-0020: **`REJECTED`** pelo PO ("superseded").
   - RIP-0021: vira **automação configurável de bloqueios de progressão**, sem padrão, ação nem regra de disparo inventados.
   - RIP-0018: reescrita.
   - RIP-0019: perde o motivo, e o laboratório **recomenda `REJECTED`**.
7. **15 decisões de gameplay em aberto** (§5), sem recomendação de regra. A OD-7 foi fechada pelo PO (D-PO-3), e a OD-6 ficou reduzida.

## 1. O que o contrato revisado contradiz no GI (mapa de impacto, só leitura)
Artefatos que ainda codificam as regras por membro, no main `ed317a8b` ou no PR #143 `e418e549`.

| Artefato | O que diz hoje | Regra do PO que o supera |
|---|---|---|
| `docs/DECISIONS.md` :929-936 (`LOCKED` 2026-09-28) | Gold dividido igualmente entre os vivos, resto ao slot mais baixo, cada parte no próprio Gold Pouch; loot à primeira Loot Pouch com espaço, em ordem de slot | 2, 3 |
| `docs/DECISIONS.md` :938-956 (regras A–D) | C: Loot Policy de cada destinatário e fall-through. D: o esgotado é excluído e os outros seguem; o Gold dele fica sem dono | 8 supera D; 2–4 superam C. A continua ("downed members are excluded from subsequent rewards"). B não é tocada |
| `docs/DECISIONS.md` :1360-1368 (*Zero stamina*) | "eligibility is per Character: one exhausted member does not exhaust the others"; Stamina zero também nega "Hunt skill progress" e "other Hunt reward value" | 8 (Gold, XP e loot). O progresso de skill fica aberto (OD-16) |
| `docs/DECISIONS.md` § *Personal Party XP* | 100% do Base XP por Character ativo | sem conflito: "Full Base XP per eligible survivor" |
| `packages/game-engine/src/progression.ts` :461-466, :477, :557-562; `party-hunt.ts` (portão por ator) | o motor decide XP, level-up e tentativas de skill **durante a corrida**, pelo portão de Stamina de **cada** ator | 8, quanto ao XP; skills: OD-16. Muda a trajetória do combate, não só a liquidação (F-09-11) |
| `docs/specs/phase-4/PHASE_4_SPEC.md` :2757 PXP4 e :2756 PTY13 | zero Stamina não recebe nada e nada é redistribuído; Gold e loot pelo contrato por membro | 8; 2–4 |
| `docs/specs/phase-4/PHASE_4_R4_DESIGN_PROPOSAL.md` §6.2 :383-386 | o resto do Gold fica sem dono se o slot mais baixo estiver sem Stamina | 3 (sem divisão, não há resto) |
| `docs/design/ECONOMY_CUSTODY_AND_REWARD_DESTINATIONS.md` :45-60; `ADR-019` :18-20 | Gold de criatura vai ao Gold Pouch do personagem; sem Full Bless a morte perde o Gold Pouch e a Loot Pouch | 2. A penalidade sobre o armazenamento compartilhado fica aberta (OD-12) |
| `docs/architecture/DOMAIN_MODEL.md` :346 | custódia por personagem (Loot Pouch e Gold Pouch) | 2, 4 |
| `docs/architecture/DOMAIN_MODEL.md` :601-605 (`LOCKED BY PRODUCT`) | Loot Capacity cheia não encerra a caçada | **Compatível na leitura do laboratório** (RIP-0021, campo 10): a regra 9 dá ao jogador uma resposta configurável; se é preciso emenda formal, o Diretor decide |
| `packages/domain/src/contexts/hunt/party-rewards.ts` (PR #143) | `goldShares` :37 (divisão e resto); `settlePartyRewards` :93 (Gold por membro); `lootCandidates` :151 e `placeDrop` :198 (candidatos por membro e fall-through) | 2–4, 8. `placeDrop` com um candidato só, o pool, continua sendo D1 |
| `packages/game-data/content/rookgaard.json` :761; `tunables.ts` :84 | `items.lootPouchSpaces` = 20 | 4, para a party (o solo fica para OD-14) |
| `items/move.ts` :459-540 (`placeInPouch`); `items/custody.ts` | espaço e Capacity por personagem | 4, 5, 7 |
| `hunt/run.ts` :2389-2397 | na queda sem 7 bênçãos, esvazia a Loot Pouch e perde o Gold Pouch do caído | aberto (OD-12) |
| `tests/unit/phase-4-r4-party-rewards.test.ts` :42-439 | PXP3 (divisão, resto, parte do esgotado sem dono), PXP4, PXP9, testes de fall-through | 2–4, 8 |

**O que não muda (V, leitura):**
- PTY6, SPEC :2756: a formação não muda com a caçada em andamento (`409 ACTIVITY_RUNNING`);
- a regra A e a regra B;
- os 100% de XP por personagem;
- a Stamina por personagem (:1323);
- a banda Premium por membro, que o PO não tocou (OD-4).

## 2. Referência externa (paráfrase, Canary `666a60f6`, GPL-2.0)
- **Elegibilidade coletiva tem precedente.** Em `src/creatures/players/grouping/party.cpp` :698-717, o estado da experiência compartilhada só é "OK" se o líder e **cada** membro estiverem aptos:
  - o critério de cada membro está em :621-649: nível na faixa, alcance, atividade nos últimos 2 min (:692-699);
  - um membro fora disso desliga o compartilhamento para todos;
  - é o mesmo formato "um inelegível bloqueia todos" da regra 8, mas só para XP.
- **Não há armazenamento de loot da party.**
  - Os membros de uma party podem abrir o corpo de um abate de outro membro (`player.cpp` :1379-1381 com `party.cpp` :735).
  - Mas a custódia é de quem pega o item.
  - O "party analyzer" (:895-960) só **contabiliza** loot e suprimentos por jogador.

  Não há precedente de custódia compartilhada no servidor de referência (V, leitura).

## 3. Experimento EXP-09-1
Código em `experiments/EXP-09-1/`. `lab.ts` reusa `harness.ts`, `settle.ts` e `shim/` do `EXP-08-1/`, inalterados; o bundle sai de `node ../EXP-08-1/build.mjs lab.ts lab.bundle.mjs`. Evidência em `evidence/EXP-09-1/`, com sha256 em `HASHES.txt`; o recorte determinístico `grid9-det.json` sai idêntico byte a byte em duas execuções.

**O que foi rodado:**
- o motor de party e solo do PR #143 com a grade do EXP-08-1: n = 1..4, nível 20, ×1 e ×4, `rat` e `synA`, 10 sementes, 1 h;
- a liquidação por membro do EXP-08-1 (V0 = contrato atual);
- um **modelo** do contrato revisado (`shared.ts`):
  - elegibilidade coletiva por abate, com os sobreviventes iguais à testemunha (`recipients`) do motor;
  - XP base cheio por sobrevivente, contabilizado na liquidação;
  - Gold num depósito só;
  - loot num pool sem slots, com D1 (o `placeDrop` real, com o pool como único candidato);
  - capacidade = soma das contribuições dos sobreviventes do abate (regra 5);
  - o que não cabe é perdido (regra 6).

**O que ficou aberto entra como parâmetro, nunca como regra:**
- **contribuição:** `net` (Capacity − carga própria) ou `full` (Capacity inteira);
- **excedente já coletado:** mantido; só bloqueia colocações novas. **Desde D-PO-3 isto é a regra**, não um parâmetro;
- **penalidade de morte sobre o pool:** não aplicada; o pool é medido em cada queda;
- **política do pool:** a do slot 0; todos iguais, salvo `pol0`;
- **tudo ou nada por queda:** uma pilha que cabe em parte é perdida inteira;
- **consumo de Stamina durante o bloqueio:** todos começam ativados, então o consumo é por tempo.

**Leitura de "dies":** o modelo lê "dies", na regra 5, como a **queda** (downed) da Fase 4. É uma leitura a confirmar (OD-1).

**Limite do motor:** o motor do experimento roda com Stamina ampla para todos (`EXP-08-1/harness.ts` :68). XP, level-up e tentativas de skill **durante a corrida** seguem o portão por ator do motor, não a regra coletiva. Por isso:
- a trajetória do combate dos braços coletivos (C*) é a do contrato antigo;
- os membros bloqueados continuam treinando skills;
- o modelo aplica a regra coletiva só ao Gold, ao XP contabilizado e ao loot.

### 3.1 Paridade, partição, conservação e D1
Evidência: `parity.tsv`, `partition.tsv`, `invariance.tsv`.

**Paridade solo.** O pool de um membro (`net`, sem slots) e a réplica do solo VERIFIED (20 espaços) dão desfecho e sorteios iguais em **40/40** corridas, com Stamina ampla e com Stamina esgotável.
- Motivo: com os pesos autorados nenhuma corrida teve skip por espaço (0); a Capacity sempre enche antes.
- Os skips por Capacity coincidem: 3731 / 208 / 7945 / 1977.
- Vale para estes conteúdos. Um item leve e numeroso separaria os dois (I).

**Partição** k ∈ {1, 5, 30}: **15/15** iguais.
- n4 ×1 com bloqueio (5);
- n4 ×4 com queda (5);
- n2 ×1 com o slot 0 esgotável (5): **4 delas têm bloqueio, queda do esgotado e desbloqueio na mesma corrida**.
- A métrica aproximada de Stamina gasta durante o bloqueio (§3.2) fica fora do hash, porque depende do span por construção.

**Conservação** (itens colocados = conteúdo do pool): 160/160 corridas, em todas as variantes.

**Identidade.** Foram comparadas só as quedas sorteadas nas duas variantes. Itens não elegíveis à raridade (queijo, lança) saem COMMON sem sorteio (`rarity.ts` :26-37) e não podem divergir. Por isso a tabela separa os elegíveis.

| Comparação | Comparações (elegíveis) | Diferenças |
|---|---|---|
| pool × contrato atual | 94.684 (16.100) | 0 |
| `full` × `net` | 16.100 elegíveis | 0 |
| `pol0` × `net` | 16.100 elegíveis | 0 |
| slot 0 esgotado × Stamina ampla | 6.735 elegíveis | **13**, todas em n2 ×1 `synA`, nas corridas em que o esgotado caiu e o bloqueio terminou (§3.2) |

### 3.2 Bloqueio por Stamina (`stamina.tsv`)
O slot 0 esgota aos 20 min de uma caçada de 1 h. Fração do total sem bloqueio:

| Party (×1) | Gold, por membro | Gold, coletivo | XP, por membro | XP, coletivo | Abates bloqueados |
|---|---|---|---|---|---|
| n2 | 0,604 | **0,340** | 0,664 | **0,328** | 66,4% |
| n3 | 0,590 | **0,318** | 0,772 | **0,317** | 68,3% |
| n4 | 0,498 | **0,287** | 0,822 | **0,286** | 71,4% |

- **O coletivo perde quase todo o resto da hora,** não só a parte do esgotado (V, modelo).
- **Nas corridas ×4 com o slot 0 esgotado não há bloqueio,** porque o Knight do slot 0 cai antes dos 20 min em todas elas e deixa de ser sobrevivente.
  - Com o **último** slot esgotado é diferente: em n4 ×4 o Sorcerer ainda vive aos 20 min em 7/10 corridas e bloqueia de 13 a 94 abates.
- **Itens:** com `rat`, o coletivo coleta 0,555–0,967 do total. Com `synA` o pool já estava cheio antes dos 20 min, e o bloqueio não muda os itens.
- **Stamina gasta durante o bloqueio,** em média por outro membro:
  - n2: 37,4 min;
  - n3 e n4: 40,0 min.

  É uma aproximação por span: o consumo do span vezes a fração de abates bloqueados dele.
- **A queda desbloqueia.** Em n2 ×1, o Knight esgotado caiu depois do bloqueio em 8/10 corridas (entre 3222 e 3557 s). O Sorcerer voltou a ser recompensado em 11 a 108 abates.
  - Pela regra 8 com a regra A, só os **sobreviventes** contam: um esgotado que cai deixa de bloquear, e um que sobrevive bloqueia até o fim (V, modelo).
  - Se é isso que o PO pretende fica em aberto (OD-15).
- **Por isso a posição do esgotado importa.** Esgotar o slot 0 e esgotar o último slot só dá o mesmo resultado quando o efeito é o mesmo:
  - nenhum bloqueio, porque o esgotado de cada variante já caiu antes dos 20 min (n4 ×4: 3/10);
  - ou bloqueio dos dois até o fim, porque nenhum dos dois cai depois (n2 ×1: 2/10; n3 e n4 ×1: 10/10).

### 3.3 Capacidade compartilhada (`capacity.tsv`)
**Corridas sem queda.** O pool coleta o mesmo que as bolsas por membro, de +0 a +1 item em média em 1 h.
- n2 ×1: 2 corridas sem queda; n3 e n4 ×1: 10 cada.
- Confirma o oráculo do EXP-08-1: o fall-through já era quase o orçamento conjunto.

**Contribuição `full` contra `net`.** D-PO-3 diz que os suprimentos não ocupam a capacidade compartilhada, mas não diz se a capacidade individual de suprimentos é separada da Capacity do personagem ou sai dela; nem se o equipamento desconta (OD-6, reduzida). Por isso as duas variantes continuam sendo parâmetros (I). As outras tabelas deste estudo usam `net`; com `full` a capacidade é maior e os bloqueios chegam mais tarde (I).

| Composição | Itens a mais com `full` | 1º loot perdido |
|---|---|---|
| n1 | +34% (`rat`), +30% (`synA`) | 17,1 → 21,6 min (`rat`) |
| n4 | +22% (`rat`), +22% (`synA`) | — |

As cargas próprias são SINTÉTICAS (150/120/80/80 oz), e a diferença escala com elas (I).

**×4, com quedas** (n4 `synA`): o pool coleta 22% menos itens que o contrato atual (134 contra 172) e 21% menos valor (738 contra 936).
- O pool perde a contribuição do caído.
- O contrato atual (V0) não aplica a penalidade de queda nas contagens, então a comparação é desfavorável ao pool.

### 3.4 Regra 5: a queda remove a contribuição (`shrink.tsv`)
**Efeito no valor coletado**, contra a mesma liquidação sem a regra 5:
- n2 ×1: nenhum efeito, porque o pool já estava cheio quando o Knight caiu. n3 e n4 ×1 não têm queda.
- ×4 `synA`: −29% (n2), −3% (n3) e −21% (n4).

**Excedente já coletado** (a carga fica acima da nova capacidade depois da queda):
- aparece em todas as 16 corridas ×1 com queda e em 47 das 60 corridas ×4 com queda;
- não aparece em n2 ×4 `rat`, cujo pool nunca encheu;
- vai de 170 a 988 oz em média por grupo, até a contribuição inteira do caído.

**Recusas com a carga acima da capacidade:** de 5 a 135 por corrida.
- São custo da regra 5 com o pool cheio, **não** da opção de manter o excedente. Como nada sai do pool, descartar o excedente até a nova capacidade recusaria as mesmas quedas.
- **D-PO-3 fecha a OD-7:** o conteúdo é preservado, o estado acima da capacidade fica retido (disponível = 0) e o loot novo é rejeitado. As recusas acima são o custo dessa regra no modelo.

**Valor no pool na 1ª queda / valor no fim:** de 0,15 a 1,00. Se a penalidade de morte (OD-12) levar uma parte do pool, esta fração mede o que está em risco.

## 4. Custódia compartilhada, posse, distribuição e liquidação
**O que as regras decidem** (V, pelo texto do PO):
- uma custódia de loot e uma de Gold por party durante a caçada (2);
- nenhuma distribuição individual durante a caçada (3);
- loot sem slots, limitado pela capacidade compartilhada (4);
- a morte remove a contribuição (5);
- loot novo que não cabe se perde (6);
- os suprimentos ficam com cada personagem, na capacidade individual (7);
- os sobreviventes são coletivamente elegíveis (8);
- o jogador configura a resposta a bloqueios (9);
- a automação não contorna a elegibilidade nem a capacidade (10);
- D-PO-3: a redução de capacidade preserva o loot coletado; o estado retido acima da capacidade é válido; o loot novo que não cabe é rejeitado; a capacidade individual de suprimentos é independente; a capacidade compartilhada vem dos sobreviventes; respostas configuráveis a bloqueios.

**O que o laboratório observa (I), sem decidir:**
- **A posse.** Na Personal Party, a posse já é de uma Game Account só (G4.3; PTY12, SPEC :2756: todo participante é da Game Account da Activity). Portanto:
  - o armazenamento compartilhado não cria posse entre contas;
  - ainda precisa de um dono de custódia: Activity, Game Account ou um personagem (OD-9);
  - e de um destino ao fim da caçada (OD-10).
- **A saída no meio da caçada não existe hoje.** PTY6 recusa editar a formação com a caçada em andamento, e o fim por grace vale para todos (PTY8). Então a "capacity change after departure" só tem objeto:
  - em multiplayer humano, que terá regras próprias ainda não escritas (`DECISIONS.md` *Human multiplayer*: "XP shared between human Game Accounts will have its own rule, later");
  - ou se uma regra futura permitir sair (OD-8).
- **Regra 10.** Proíbe contornar elegibilidade e capacidade. Ela **não** diz quais respostas existem, e o PO reservou "additional actions". A troca por valor e o overflow para outro lugar são perguntas da OD-13, não regras.
- **Determinismo.** Há duas situações distintas:
  - **pool, capacidade e Gold:** dependem só de quem estava vivo em cada abate, que já está na testemunha. Podem ser liquidados depois do span sem estado novo do motor; no modelo, a partição k ∈ {1, 5, 30} se mantém (15/15);
  - **XP e skills:** o motor os decide durante a corrida, pelo portão de cada ator. Um portão coletivo pede estado cruzado entre atores no motor e muda a trajetória do combate, o golden e a partição. É uma questão técnica para o Diretor (F-09-11; classe ESCALATE_PRINCIPAL: determinismo e arquitetura).
  - Parar a caçada num bloqueio é a outra questão técnica aberta (RIP-0021, campo 11).

## 5. Decisões de gameplay em aberto
O laboratório não recomenda regra. As opções citadas são exemplos de leitura, não propostas.

| ID | Pergunta | Por que importa (evidência) |
|---|---|---|
| OD-1 | "When a character dies" (regra 5) é a **queda** (downed) da party na Fase 4, ou só o fim por morte? | A Fase 4 não tem revive, então a queda é absorvente na caçada. O modelo usou a queda |
| OD-2 | Um abate bloqueado coletivamente **ativa ou sustenta** o consumo de Stamina dos outros? Hoje o consumo ativa com o 1º XP qualificado e continua enquanto a caçada está `ONLINE_ACTIVE` (`DECISIONS.md` :1330-1338) | No modelo, cada outro membro gasta de 37 a 40 min durante o bloqueio (§3.2) |
| OD-3 | Além da Stamina zero, que outras causas tornam um sobrevivente "inelegível"? O PO falou de "reward eligibility" em geral | Define o que dispara o bloqueio coletivo |
| OD-4 | A banda Premium de XP (1,5× de 42:00 a 39:00) continua **por membro** sob a elegibilidade coletiva? | O PO só disse "Full Base XP per eligible survivor" |
| OD-5 | De quem é a Loot Policy de um armazenamento compartilhado: uma da party, do Main…? A regra C (política de cada destinatário) perdeu o objeto | D1 é invariante a isso (0 diferenças); só muda o que entra |
| OD-6 | **Reduzida por D-PO-3** (os suprimentos são independentes da capacidade compartilhada). Falta decidir: a capacidade individual de suprimentos é separada da Capacity do personagem ou sai dela? E a contribuição de cada membro é a Capacity inteira dele ou a Capacity menos o equipamento que ele veste? O peso do equipamento conta em algum lugar? | `full` coleta de 20 a 34% mais itens que `net` em 1 h (×1; §3.3); a `net` também desconta o equipamento |
| OD-7 | **Fechada por D-PO-3** (PO, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`): o loot coletado é preservado quando a capacidade diminui; o estado acima da capacidade é válido e fica retido; o loot novo que não cabe é rejeitado | O modelo já seguia a regra: de 170 a 988 oz retidos em média por grupo (§3.4) |
| OD-8 | Existe **saída** de membro no meio da caçada (hoje PTY6 a recusa)? Se existir, ou em multiplayer, a contribuição de quem sai sai também? | A regra 5 fala só de morte |
| OD-9 | Quem é o **dono de custódia** do armazenamento compartilhado durante a caçada: Activity, Game Account ou um personagem? | Auditoria, purge (`ADR-024`) e congelamento por exclusão pendente |
| OD-10 | Para onde vai o armazenamento ao **fim da caçada** (Depot, Bank, Stash, um personagem) e quando? O PO deixou "post-hunt custody" em aberto | Define o "settlement" |
| OD-11 | Depois que os itens saem da caçada, seu **peso** conta contra a capacidade de quem? | Liga OD-6 e OD-10 |
| OD-12 | A **penalidade de morte** (hoje, sem 7 bênçãos, o caído perde a Loot Pouch e o Gold Pouch) se aplica ao armazenamento compartilhado? Em que parte? E ao Gold dedicado? | No modelo, de 15 a 100% do valor final já está no pool na 1ª queda (§3.4) |
| OD-13 | Quais **respostas configuráveis** a bloqueios existem (regra 9) além de "alert" e "stop"? Qual é o **padrão**? Quando cada bloqueio começa (por exemplo: a primeira queda que não cabe, ou um limiar de capacidade)? Quando a resposta age? Vale por party ou por bloqueio? O PO deixou "defaults or additional actions" em aberto | Ver RIP-0021 |
| OD-14 | O pool sem slots (regra 4), e a configuração de bloqueios (regra 9), valem também para o **solo**? | No conteúdo autorado, o pool não muda o solo em 1 h (40/40). Com itens leves e numerosos mudaria (I) |
| OD-15 | Um membro esgotado que **cai** deixa de bloquear (regras 8 e A juntas). Isso cria um incentivo a deixá-lo cair. É o comportamento pretendido? | 8/10 corridas n2 ×1 desbloquearam assim (§3.2) |
| OD-16 | O **progresso de skill** e os outros "Hunt reward value" que a Stamina zero nega hoje (`DECISIONS.md` :1360-1362) entram no bloqueio coletivo? O PO falou de "Gold, XP and loot" | O motor treina skills durante a corrida pelo portão de cada ator (`progression.ts` :477) |

## 6. Reavaliação dos achados e RIPs anteriores
| Item | Reavaliação |
|---|---|
| F-08-01 (D1 correto) | **Mantido.** D1 é o desenho certo para o pool: um sorteio por queda de abate recompensado, antes da política e da capacidade, igual ao solo |
| F-08-03 (D3 desloca o fluxo) | **Mantido.** Continua sendo o argumento contra sortear sempre |
| F-08-04 e F-08-05 (invariância de D1, conservação) | **Refeitos.** A invariância à política e à capacidade continua. A invariância à Stamina vale só enquanto o bloqueio não termina. A conservação passa a ser: itens colocados = pool; Gold depositado + sem dono = ΣG |
| F-08-06 e F-08-07 (overflow domina) | **Mantidos,** agora sobre o pool: a capacidade continua enchendo antes do fim de 1 h |
| F-08-10 (resto do Gold) | **Superado** pela regra 3: sem divisão, não há resto |
| F-08-12 (custo do fall-through) | **Superado:** com o pool, cada queda tem uma tentativa |
| RIP-0018 | Reescrita para o contrato novo (`RESEARCHED` → `EXPERIMENTALLY_VALIDATED`) |
| RIP-0019 | Perde o motivo. Volta a `RESEARCHED`; o laboratório recomenda `REJECTED` (só o Diretor marca) |
| RIP-0020 | **`REJECTED`** pelo PO: "RIP-0020 is superseded" |
| RIP-0021 | Vira automação configurável de bloqueios (`RESEARCHED` → `EXPERIMENTALLY_VALIDATED`). As perguntas 18.x antigas são substituídas por OD-2, OD-3, OD-13 e OD-14 e pela questão técnica de parar |

## 6a. Invariantes novos de D-PO-3 (para a especificação do Diretor)
Leitura do laboratório (I), a partir do texto do PO:
- **capacidade disponível** = max(0, capacidade dos sobreviventes − carga retida); nunca negativa;
- **a redução de capacidade não remove nada:** a perda da contribuição de um membro nunca tira item já coletado. Se a penalidade de morte tira algo do armazenamento é outra pergunta (OD-12);
- **estado acima da capacidade é válido:** a liquidação não falha por ele, e cada queda nova que não cabe é rejeitada (regra 6);
- **suprimentos fora da conta:** os suprimentos não ocupam a capacidade compartilhada, então consumir ou carregar suprimentos não muda a capacidade compartilhada disponível. Se alguma resposta configurada pode mover loot para outro lugar é a OD-13;
- **D1 e partição:** a capacidade depende só de quem sobrevive em cada abate, que já está na testemunha; o modelo mantém a partição (15/15) com a regra, e a identidade é sorteada antes da capacidade (0 diferenças).

O que **continua aberto** sobre posse e ciclo de vida: OD-6 (o que é a contribuição de cada membro), OD-9 (dono de custódia), OD-10 (destino ao fim), OD-11 (peso depois), OD-12 (penalidade de morte), OD-14 (solo).

## 6b. Contrato final do PO (2026-12-04 12:14 UTC)
O PO respondeu à direção de todas as perguntas; 12 detalhes ficam como leitura (I) (`RD-09_OPEN_PRODUCT_QUESTIONS.md` §0) (mensagem id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, que adota o comentário `7411129409` do PR #143 como registro; PF-1..PF-11 = itens (1)..(11); texto literal em `CLAUDE.md`). O mapeamento de cada OD, as leituras **(I)** a confirmar e as regras novas estão em `RD-09_OPEN_PRODUCT_QUESTIONS.md` §0. Efeito sobre este estudo:
- **§4 (custódia, posse, distribuição, liquidação):** o destino depois da caçada é o armazenamento compartilhado **da conta** (PF-1); quem sai não leva parte (PF-2); o ciclo de vida durante a caçada (dono, travas, purge, COOP) é do Architect/Validar.
- **§3.3–3.4 (capacidade):** a contribuição de cada vivo passa de `capacityFor` do nível fixo (o modelo do EXP-09-1) para `capacityFor` do **Base Level atual** (PF-3). Os números do EXP-09-1 usam nível fixo e subestimam a capacidade quando há subida de nível; o EXP-10-3 (R&D-10) mede o efeito e a ordem dos eventos.
- **§5 (decisões em aberto):** a direção de todas foi respondida; os 12 detalhes (I) estão no §0 do outro arquivo; a lista do §5 fica como registro.
- **§6a (invariantes):** somam-se a preservação do armazenamento coletivo no wipe total (PF-5), a morte pelas regras atuais das bolsas individuais com Full Bless (PF-4), a recusa de início sem Stamina (PF-7) e a configuração dos bloqueios fotografada no início (Diretor).
- **Filtros de loot (PF-9):** o EXP-09-1 já mostrou que D1 é invariante à política (0 diferenças de identidade); continua valendo para filtros, desde que um filtro não consuma sorteio (a semântica é do Architect).

## 7. Limites
- **Conteúdo:** só o rato é autorado. `synA`, ×4, as cargas, os parâmetros de combate e os valores são sintéticos.
- **Modelo:** o pool, a capacidade e a elegibilidade coletiva são um modelo do laboratório sobre as funções reais do PR #143, não código do GI.
- **Parâmetros:** as escolhas da §3 para o que está aberto são parâmetros.
- **Motor:** roda com Stamina ampla. XP, level-up e skills durante a corrida não seguem a regra coletiva (§3, "Limite do motor").
- **Stamina gasta durante o bloqueio:** é aproximada por span.
- **Base:** o snapshot é de um PR aberto, e as decisões do PO ainda não estão no `main`.
