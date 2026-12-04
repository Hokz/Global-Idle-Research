# R&D-09 — Perguntas de produto (OD-1..OD-16): todas fechadas (contrato final do PO de 12:14 e reconciliação final de 14:26, 2026-12-04)

**Atualizado:** 2026-12-04, depois da reconciliação final de 14:26 UTC (§0b: nenhuma pergunta aberta), da ratificação de 13:51 UTC (§0a, histórico) e do contrato final do PO de 12:14 UTC (§0). As seções §1–§3 são a lista de 02:11, mantida como registro.
**Pedido:** o GO do R&D-10 (PO, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`, 02:11:19 UTC) pede a lista completa das 15 perguntas abertas, com as referências de contrato, as dependências e as alternativas, sem reabrir decisões aprovadas. A ratificação do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`, 02:11:38 UTC) pede só as que continuam abertas depois dela.
**Base de leitura:** PR #143 head `e418e549` (snapshot local). O `main` do GI continua `ed317a8b`. As linhas citadas são desse snapshot.

As alternativas abaixo são as leituras disponíveis. **O laboratório não recomenda nenhuma.** Não são regras.

## 0b. Fechamento final (2026-12-04 14:26 UTC): nenhuma pergunta de produto aberta
**Fonte aceita:** mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr` (14:26:48), com os registros `7414220866` (PDR-6, 14:21:58) e `7414325253` (reconciliação final, 14:26:06) adotados por ela. Texto literal em `CLAUDE.md`. O registro diz: "Research reconciliation product questions closed as reported." **O §0a fica como histórico.**

| # do §0a | Pergunta | Fechada por (literal) | Resultado | Coincide com a leitura do laboratório? |
|---|---|---|---|---|
| 1 | OD-2, consumo durante o bloqueio | `7414325253`: "Existing individual stamina consumption/eligibility … rules retained" | Consumo individual de hoje mantido | Sim |
| 2 | OD-3, outras regras de elegibilidade | idem | Elegibilidade individual de hoje mantida; nenhuma causa nova | Sim |
| 3 | OD-4, Premium | `7414325253`: "Premium rules retained"; mensagem: "Premium remains per member" | Por membro | Sim |
| 4 | OD-6r, capacidade individual | `7414325253`: "equipment and supplies share each character's existing individual capacityFor budget; full living-member capacity contributes independently to shared party loot" | Equipamento e suprimentos no `capacityFor` do personagem; o pool soma o `capacityFor` cheio de cada vivo, independente da carga individual | Sim. Leitura (I): o registro não comenta a "consequência a pesar" do §0a (carga total maior na party que no solo); o laboratório a lê como aceita junto com a regra |
| 5 | OD-8, saída voluntária | `7414325253`: "Voluntary individual departure during active hunt deferred until after Phase 4; preserve future architectural compatibility without exposing feature" | Fora da Fase 4; compatibilidade futura sem expor a função | Sim |
| 6 | OD-10 (Gold) | `7414325253`: "Gold to BANK"; mensagem: "Gold transfers to BANK" | BANK | Sim |
| 7 | OD-11, peso do pendente | `7414325253`: "pending loot outside individual capacity" | O pendente não pesa contra ninguém | Sim |
| 8 | OD-13r(b), início dos bloqueios de suprimento | `7414220866` (PDR-6): "trigger only on a positive-to-zero resource transition … Starting at zero does not trigger … Remaining at zero does not retrigger; replenishment followed by exhaustion triggers again"; mensagem: "Do not wait for a failed supply-use attempt." | Transição positivo → zero, solo e party | **Não**: a leitura do laboratório ("quando a ação do slot não pode disparar") foi **corrigida**. O gatilho é a transição do recurso, não a tentativa de uso que falha |
| 9 | OD-13r(c), granularidade | `7414325253`: "blocker policy account snapshot" | Política da Game Account, fotografada no início | Sim |
| N1 | Novo início com loot pendente | `7414325253`: "Pending loot must be fully claimed before starting another hunt. This supersedes ADR-027 rev2 PDR-5 interpretation permitting start with pending loot." | Início recusado até o resgate completo; o Diretor interpreta como guarda da conta inteira, solo e party, atômico sob o protocolo de travas ("subject to exact contract review"); sem descarte ou expiração automática | **Não**: a leitura do laboratório (permitir, com o pendente separado) foi **substituída** |

**O que resta:** nenhuma pergunta de produto. Ficam com o Architect/Validar (técnico, não produto): fronteiras de parada e deduplicação dos alertas, ordem dos eventos no abate, protocolo de travas do guarda de início e da custódia pendente, ordem dos portões de início, forma da compatibilidade futura da saída. Se algum desses se mostrar escolha de jogo, volta ao PO.

**Testes afetados:** RIP-0018 §5d e campo 17; RIP-0021 §5d e campo 17. Nenhum experimento anterior é refeito por causa do fechamento: o EXP-09-1 já mediu a variante `full` (capacidade cheia) que a OD-6r escolheu; o R&D-12 cobre os gatilhos da PDR-6 e o guarda de início no modelo (EXP-12-1).

## 0a. Reconciliação depois da ratificação de 13:51 (RIP-0018 com emendas; decisões ADR-027 do PO)
**Fonte aceita:** mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM` (13:51:40), com o registro `7413300443` adotado por ela. As decisões ADR-027 do PO (PDR-1, PDR-2, PDR-3 e F2) vêm do comentário `7413057148` (13:33), adotadas pela mensagem ("including" não é exaustivo); as propostas do Diretor nesse comentário são contexto. Texto literal em `CLAUDE.md`.

**Fechadas pelas ratificações:**

| # | Leitura (I) | Fechada por | Resultado |
|---|---|---|---|
| 4 | OD-5, dono do filtro | ADR-027 F2: "independent Party Loot Policy scoped to Game Account" | Filtro da party = política da Game Account, independente da Loot Policy do personagem. Coincide com a parte da party da recomendação; a fotografia no início e o solo não estão na F2 (o solo continua com a Loot Policy do personagem, como hoje) |
| 9 (a) | OD-13r(a), início do bloqueio de capacidade | ADR-027 PDR-3: "trigger capacity blocker both when available capacity reaches zero and when a filter-accepted drop cannot fit; full solo Loot Pouch also counts" | Dois gatilhos. **Substitui** a recomendação (primeira queda rejeitada). Recusa do filtro não dispara |
| 7 (loot) | OD-10, destino do loot | Emenda 5 ("admitted = Depot-transferred + durable pending loot") e PDR-1 ("retain unclaimed loot when Depot is full; no overflow into Depot") | Loot vai ao Depot; o que não cabe fica pendente e durável. Coincide com a recomendação para o loot |
| 11 | PF-7 no solo | ADR-027 PDR-2: "refuse solo start at zero stamina under END; permit ALERT/CONTINUE. Existing party start refusal remains." | No solo, recusa só com a ação END (leitura (I) de nome: END = STOP_HUNT). **Substitui** a recomendação (recusar sempre) |
| 12 | OD-16(c), skill do esgotado | Registro `7413300443` (13:44, adotado às 13:51): "individual Skill subject to existing individual eligibility" | O esgotado não treina, pela elegibilidade individual existente (`DECISIONS.md` :1360-1361). Coincide com a recomendação |

**Continuam abertas (7 inteiras e 2 em parte), com a leitura do laboratório:**
1. **OD-2.** Durante um bloqueio coletivo, quem já ativou continua consumindo Stamina?
   *Leitura:* sim, como no contrato atual (`DECISIONS.md` :1330-1338). Pausar seria regra nova; o padrão END/STOP_HUNT já encerra a caçada.
2. **OD-3.** Quais "existing eligibility rules" contam, além da Stamina > 0?
   *Leitura:* nenhuma causa nova. A queda já exclui pela regra A; a conta congelada impede o avanço, não a elegibilidade.
3. **OD-4.** A banda Premium continua por membro?
   *Leitura:* sim, como na PXP4.
4. **OD-6r.** Qual capacidade limita os suprimentos individuais, e o equipamento pesa?
   *Leitura:* duas contas sobre o mesmo número. O compartilhado soma o `capacityFor` de cada vivo; suprimentos e equipamento pesam contra o `capacityFor` do próprio personagem, numa conta separada. Consequência a pesar: na party, a carga total fica maior que no solo.
5. **OD-8.** A saída voluntária no meio da caçada entra na Fase 4?
   *Leitura:* não; a PTY6 continua recusando. A consequência já está decidida (emenda 2: tira a capacidade, sem penalidade de morte) e vale quando a saída existir.
6. **OD-10 (Gold).** Para onde vai o Gold compartilhado depois da caçada?
   *Leitura:* para o Bank, o armazenamento de Gold que já é da conta (`DECISIONS.md` :666). O Diretor propõe "normal Gold transfer" ao Architect (comentário `7413057148` de 13:33, contexto); a confirmação é do PO.
7. **OD-11.** O loot transferido ou pendente pesa contra algum personagem?
   *Leitura:* não. O Depot e o loot pendente são da conta, sem Capacity de personagem.
8. **OD-13r(b).** Quando começam os bloqueios de suprimento (Health Potion, Mana Potion, munição)?
   *Leitura:* quando a ação do slot não pode disparar porque o suprimento acabou. Um limiar configurável fica para depois.
9. **OD-13r(c).** Qual é a granularidade da configuração dos bloqueios?
   *Leitura:* por Game Account, fotografada no início de cada caçada, no mesmo escopo que a F2 deu à Party Loot Policy.

**Surgiu das decisões ADR-027 (não é uma das 12).** O Diretor pediu ao Architect para "surface any genuine product ambiguity rather than assume approval"; o laboratório a registra para não se perder:
- **N1.** Uma nova caçada pode começar enquanto há loot pendente de uma anterior? O Diretor propõe ao Architect "allowing subsequent hunts with pending loot separated from active storage" (contexto). *Leitura:* sim, com o pendente fora do armazenamento ativo e sem contar na capacidade da nova caçada. Se o Architect confirmar que é escolha de jogo, vai ao PO.

## 0. Decisões finais do PO (2026-12-04 12:14 UTC) — o que fechou cada pergunta
**Fonte:** mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ` (12:14:32), que adota como "Authoritative record" o comentário `7411129409` do PR #143 (autor `Hokz`, 12:13:04, sem edição). Texto literal das duas em `CLAUDE.md`. Abaixo, **PF-1..PF-11** são os itens (1)..(11) desse registro (o prefixo evita confusão com o achado D1, "um sorteio de identidade por queda").

**As 11 perguntas do PO não são as 12 do laboratório.** O PO respondeu às 11 "impact questions" do lado do GI (`PO_RULE_CHANGE_IMPACT_READY`). O laboratório mapeou cada uma das suas 12 para esses itens. Três tipos de resultado:
- **Decidida:** uma frase do registro decide a pergunta.
- **Leitura (I):** o registro decide a direção, mas não o detalhe; o laboratório lê o detalhe pela regra anterior ("Prior PO rules remain binding") ou pela consequência, e **pede confirmação do PO**. Não é regra.
- **Técnica:** o Diretor mandou o ponto ao Architect/Validar ("do not invent product choices"); se lá se mostrar escolha de jogo, volta ao PO.

**Resumo:** a direção das 12 está respondida. Ficam **12 detalhes** como leitura (I) a confirmar (lista no fim desta seção) e os pontos técnicos com o Architect/Validar.

| OD | Fechada por | Resultado | Natureza |
|---|---|---|---|
| OD-2 (consumo de Stamina de quem já ativou, durante o bloqueio) | "Prior PO rules remain binding" e PF-11 | O contrato atual continua: quem já ativou consome enquanto a caçada está `ONLINE_ACTIVE` (`DECISIONS.md` :1330-1338). Alternativa (a) | **(I)**: o registro não nomeia o consumo |
| OD-3 (o que torna inelegível) | PF-6: "stamina >0 plus existing eligibility rules for all survivors" | Stamina > 0 e as regras de elegibilidade que já existem, para todos os sobreviventes | Decidida. **Quais** regras existentes contam é **(I)**: o registro não as lista (o congelamento da PXP11, exemplo da alternativa (b), para o avanço, não é regra de elegibilidade) |
| OD-4 (banda Premium) | "Prior PO rules remain binding" | A banda continua por membro (PXP4; `DECISIONS.md` :1347-1356). Alternativa (a) | **(I)**: o registro não nomeia a banda |
| OD-5 (política de loot do armazenamento) | PF-9: "player-configurable loot filters" | Há filtros de loot configurados pelo jogador | Decidida a existência. **De quem** é o filtro (party, Main, por personagem) é **(I)**, dentro de "filter semantics" do Architect/Validar |
| OD-6r (capacidade dos suprimentos; equipamento) | PF-3: "dynamic capacityFor(current Base Level), 100% per living member" | A contribuição compartilhada de cada vivo é `capacityFor` do **Base Level atual**, dinâmica. A ordem dos eventos é técnica ("dynamic capacity event ordering"; ver EXP-10-3) | A contribuição está decidida. **Qual capacidade limita os suprimentos individuais e se o equipamento pesa** continua sem frase: **(I)**. Uma saída que não decide jogo é tratar o valor como parâmetro tunable (`AGENTS.md` §3), mas a escolha da forma é do PO |
| OD-8 (saída no meio da caçada) | PF-2: "leaving removes capacity contribution, no collective loot allocation" | Se um membro sair, a contribuição sai como na morte, e quem sai não leva parte | A consequência está decidida. **Se a saída no meio da caçada entra na Fase 4** (hoje a PTY6 recusa editar a formação durante a caçada) é escopo: **(I)** |
| OD-9 (dono de custódia durante a caçada) | Direção do Diretor: "Architect/Validar must resolve custody lifecycle, locks, purge/COOP" | Saiu da lista do PO | Técnica (Architect/Validar) |
| OD-10 (destino no fim da caçada) | PF-1: "transfer shared Gold/loot to account shared storage after hunt" | Gold e loot compartilhados vão ao armazenamento compartilhado **da conta** depois da caçada | Decidida. **Qual** armazenamento (Bank, Depot, Stash ou um novo) pode ter peso de economia: **(I)**, com o ciclo de vida técnico no Architect/Validar |
| OD-11 (peso depois da caçada) | Consequência de PF-1 | O destino é um armazenamento da conta, não um personagem: o peso não conta contra ninguém. Alternativa (a) | **(I)**: consequência lida pelo laboratório |
| OD-13r (detalhes dos bloqueios) | PF-6, PF-7, PF-10, PF-11 e a direção do Diretor | (d) **Stamina de quem:** de todos os sobreviventes (PF-6). Também decidido: a caçada **não começa** se algum membro não tiver Stamina, com o membro identificado (PF-7); o solo usa os mesmos padrões (PF-10); a configuração é **fotografada no início** e o fim tem motivo explícito (Diretor) | (d) decidida. **(a) e (b), início dos bloqueios** (primeira rejeição × disponível 0 × limiar; suprimentos): **(I)**; a fronteira técnica de parada é do Architect/Validar. **(c), granularidade da configuração** (por Game Account, caçada, party ou personagem): **(I)**; "player-configurable" e a fotografia no início não a escolhem |
| OD-14 (solo) | PF-10: "preserve solo custody, apply same configurable blocker defaults to solo" | O solo mantém as bolsas de hoje e ganha os bloqueios com os mesmos padrões. Alternativa (b). O Diretor: é extensão intencional, não paridade byte a byte; o comportamento antigo fica onde a política nova não dispara, e as diferenças são versionadas e testadas | Decidida. **Se a recusa de início (PF-7) vale para o solo** não está dito (PF-7 não é padrão de bloqueio, então PF-10 não o leva): **(I)** |
| OD-16 (skill no bloqueio) | PF-8: "individual Skill progression" | O progresso de skill é individual, fora do bloqueio coletivo | Decidida. Que o esgotado não treina (alternativa (c), pela regra anterior: a Stamina zero nega "Hunt skill progress" ao próprio personagem, `DECISIONS.md` :1360-1361) é **(I)** |

**Regras novas do registro, sem pergunta do laboratório correspondente:**
- **PF-4, morte:** "existing individual pouch death rules including Full Bless". Pelas regras atuais (`MASTER_DEVELOPMENT_ROADMAP.md` §4 :121-131 no `main` `ed317a8b`): sem Full Bless, o morto perde a Gold Pouch inteira e, "later" (quando a Phase 3 existe, `ECONOMY_CUSTODY_AND_REWARD_DESTINATIONS.md` :52-54), a Loot Pouch comum inteira; com Full Bless, mantém as duas; equipamento, os cinco Hunt containers, suprimentos, Depot, Stash e a Reward Chest nunca são tocados. Junto com a regra de 02:11 ("Shared Gold and previously collected loot remain preserved"): a regra vale para as bolsas **individuais** do morto, e o armazenamento compartilhado não é tocado.
- **PF-5, wipe:** "preserve collective storage even on total wipe". Mesmo com todos os membros mortos, o armazenamento coletivo é preservado.
- **PF-7, início recusado:** a caçada não começa se algum membro não tiver Stamina, e o membro é identificado.
- **PF-11, continuação configurada:** com a Stamina esgotada, o jogador pode configurar a continuação, sem XP, Gold ou loot coletivos. É o mesmo que CONTINUE ou ALERT sobre a Stamina, nas ações já ratificadas; isto é só um rótulo da equivalência, não um detalhe a confirmar.

**Direção do Diretor no mesmo registro** (técnica, não é pergunta do PO): preservar o calendário de sorteios do RNG; manter "downed" como termo interno, com um glossário de morte; fotografar a configuração dos bloqueios no início; IDs de operação coletiva determinísticos e idempotentes; motivo explícito do fim por bloqueio; superar "Q1/Q3" incompatíveis (perguntas do lado do GI, não ODs do laboratório). O Architect/Validar resolve o ciclo de vida da custódia, as travas, purge/COOP, a ordem dos eventos da capacidade dinâmica, a semântica dos filtros, os clamps do RE3, o RNG e a fronteira de parada dos bloqueios.

**Os 12 detalhes a confirmar pelo PO (leituras (I)), numa lista:**
1. OD-2: quem já ativou continua consumindo Stamina durante o bloqueio coletivo.
2. OD-3: quais "existing eligibility rules" contam além da Stamina.
3. OD-4: a banda Premium continua por membro.
4. OD-5: de quem é o filtro de loot.
5. OD-6r: qual capacidade limita os suprimentos individuais e se o equipamento pesa.
6. OD-8: se a saída no meio da caçada entra na Fase 4.
7. OD-10: qual armazenamento da conta recebe Gold e loot.
8. OD-11: o peso transferido não conta contra nenhum personagem.
9. OD-13r(a)(b): quando começam os bloqueios de capacidade e de suprimentos.
10. OD-13r(c): a granularidade da configuração.
11. OD-14/PF-7: se a recusa de início vale para o solo.
12. OD-16(c): o esgotado não treina skill.

**Interpretação recomendada pelo laboratório** (pedida pelo Diretor às 12:54, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`; recomendação, não regra; a decisão é do PO):
1. OD-2: manter o contrato atual; quem já ativou continua consumindo durante o bloqueio. Pausar seria regra nova, e o padrão STOP_HUNT já encerra a caçada.
2. OD-3: nenhuma causa nova; só a Stamina zero torna inelegível. A queda já exclui pela regra A, e a conta congelada impede o avanço, não a elegibilidade.
3. OD-4: banda Premium por membro, como na PXP4; o XP base já é por sobrevivente.
4. OD-5: um filtro único do armazenamento compartilhado da party, configurado pelo jogador e fotografado no início; no solo, a Loot Policy do personagem, como hoje.
5. OD-6r: duas contas sobre o mesmo número. O armazenamento compartilhado soma o `capacityFor` de cada vivo; os suprimentos e o equipamento de cada personagem pesam contra o próprio `capacityFor`, numa conta separada. É a leitura literal de "100%" com "independent individual supplies capacity". Consequência: na party, a capacidade total de carga fica maior que no solo.
6. OD-8: a saída no meio da caçada fica fora da Fase 4 (a PTY6 continua recusando); a PF-2 vale quando a saída existir.
7. OD-10: Gold para o Bank e loot para o Depot, que já são compartilhados pela conta (`DECISIONS.md` :666); sem armazenamento novo.
8. OD-11: o peso transferido não conta contra nenhum personagem (Bank e Depot não têm Capacity).
9. OD-13r(a)(b): o bloqueio de capacidade começa na primeira queda rejeitada; os de suprimento, quando a ação do slot não pode disparar porque o suprimento acabou. Um limiar configurável fica para depois.
10. OD-13r(c): configuração por Game Account (só uma caçada por conta de cada vez), fotografada no início de cada caçada.
11. PF-7 no solo: aplicar também no solo, como diferença intencional e versionada; uma caçada solo com Stamina zero não rende nada.
12. OD-16(c): o esgotado não treina skill, pela regra atual.

**O que segue abaixo (§1–§3) é o registro histórico** da lista de 02:11, mantido como estava para rastreio.

## 1. O que já está decidido (não reabrir)

| OD | Fechada por | Texto literal do PO |
|---|---|---|
| OD-1 | Ratificação, 02:11:38 | "HP zero means death." No GI, "At zero health an actor is downed for the rest of the run, with no revive in Phase 4" (`PHASE_4_SPEC.md` :1382). Então, na leitura do laboratório (I), a morte da regra 5 é a queda (downed). O modelo do EXP-09-1 já usava essa leitura. |
| OD-6 (contribuição) | Ratificação, 02:11:38 | "Each living character contributes 100% of total carrying capacity." Na leitura do laboratório (I), é a variante `full` do EXP-09-1. Só resta o resíduo OD-6r (§2). |
| OD-7 | Regras finais de capacidade, 01:59 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`) | "Preserve collected loot after capacity reduction. Allow retained over-capacity states. Reject new loot that cannot fit." |
| OD-12 | Ratificação, 02:11:38 | "Death penalties apply exclusively to the deceased character. Shared Gold and previously collected loot remain preserved." |
| OD-13 (ações e padrões) | Ratificação, 02:11:38 | "Configurable progression-blocker actions: CONTINUE, ALERT, STOP_HUNT." Padrões: capacidade de loot ALERT; Stamina esgotada STOP_HUNT; morte de membro ALERT; Health Potions ALERT; Mana Potions ALERT; munição ALERT. "ALERT means notify and continue." Só resta o resíduo OD-13r (§2). |
| Ponto de avaliação da elegibilidade coletiva | GO do R&D-10, 02:11:19 | "Collective reward eligibility must be evaluated at the deterministic kill/reward processing point." Decide o **ponto** de F-09-11; a **forma** do portão no motor segue ESCALATE_PRINCIPAL (Validar, DECISION). |

**Contagem:** das 15 perguntas originais, 2 fecharam (OD-1, OD-12), 2 ficaram com um resíduo (OD-6r, OD-13r), a OD-15 virou **informação** ao PO (é consequência das regras A e 8 aprovadas; §3) e 10 continuam como estavam. **Restam 12 perguntas.** A versão anterior desta lista contava 13, com a OD-15 como pergunta e alternativas que reabriam regras aprovadas; corrigido depois da Review HIGH do R&D-10.

## 2. As 12 que estavam abertas às 02:11 (respondidas às 12:14, com detalhes a confirmar; ver §0)

### OD-2 — Durante um bloqueio coletivo, o consumo de Stamina de quem já ativou continua?
- **Contrato atual:**
  - `DECISIONS.md` :1330-1338: o consumo ativa com a primeira recompensa de XP qualificada e continua enquanto a caçada está `ONLINE_ACTIVE`, inclusive entre abates.
  - Rule B, :1339-1344: o caído fica neutro.
  - Pelo texto atual (:1333-1334), um abate bloqueado não dá "qualifying Hunt XP reward", então **já não ativa** o consumo de quem ainda não ativou. A pergunta é só sobre quem já ativou.
- **Por que ainda importa:** o novo padrão (Stamina esgotada → STOP_HUNT) encerra a caçada antes do bloqueio **se** a OD-13r(d) for "qualquer sobrevivente" e o campo 11 da RIP-0021 (Diretor) for "encerrar no tick". Fora disso, ou se o jogador trocar para CONTINUE ou ALERT, o consumo durante o bloqueio existe. No modelo, nesse caso, cada outro membro gasta de 37 a 40 min (`RD-09_SHARED_PARTY_LOOT.md` §3.2).
- **Dependências:** OD-3, OD-13r(d).
- **Alternativas:**
  - (a) manter o contrato atual: quem já ativou continua consumindo enquanto a caçada está `ONLINE_ACTIVE`, bloqueada ou não;
  - (b) pausar o consumo de todos enquanto o bloqueio coletivo dura. *Emendaria o contrato `APPROVED` de `DECISIONS.md` :1330-1338 (só o PO).*

### OD-3 — Além da Stamina zero, o que torna um sobrevivente inelegível?
- **Contrato atual:**
  - `DECISIONS.md` :1358-1366: a Stamina zero é a única causa explícita hoje ("eligibility is per Character", :1365, superado em parte pela elegibilidade coletiva);
  - `PHASE_4_SPEC.md` PTY13 (:2756) e PXP4 (:2757).
- **Dependências:**
  - é o que dispara o bloqueio coletivo;
  - liga com OD-13r(d) (qual bloqueio dispara STOP_HUNT) e OD-16.
- **Alternativas:**
  - (a) só a Stamina zero;
  - (b) a Stamina zero mais outras causas de estado já existentes no GI (por exemplo o congelamento de uma Game Account em exclusão pendente, que hoje já impede o avanço da caçada, PXP11);
  - (c) uma lista nova, definida pelo PO.

### OD-4 — A banda Premium de XP (1,5× de 42:00 a 39:00) continua por membro?
- **Contrato atual:**
  - `DECISIONS.md` :1347-1356 (banda);
  - PXP4: "Premium applies by each member's own band".
- **Por que importa:** o PO aprovou "Full Base XP per eligible survivor" e não falou da banda.
- **Dependências:** nenhuma das outras.
- **Alternativas:**
  - (a) por membro, como hoje (cada sobrevivente elegível recebe o XP base cheio vezes a sua banda);
  - (b) só o XP base, sem banda, sob a elegibilidade coletiva; *emendaria PXP4 e `DECISIONS.md` :1347-1356 (só o PO);*
  - (c) uma banda comum da party, por exemplo a do membro de menor Stamina. *Emendaria PXP4 e `DECISIONS.md` :1347-1356 (só o PO).*

### OD-5 — De quem é a Loot Policy de um armazenamento compartilhado?
- **Contrato atual:** a rule C, "Each prospective recipient uses that Character's own Loot Policy" (`DECISIONS.md` :947), perdeu o objeto, porque não há mais destinatário individual (regra 3 de 01:14).
- **Dependências:**
  - OD-9 (dono de custódia);
  - OD-14 (solo).
  - D1 é invariante à escolha: 0 diferenças de identidade no EXP-09-1.
- **Alternativas:**
  - (a) uma política da party, configurada pelo jogador;
  - (b) a política do Main;
  - (c) a política do primeiro sobrevivente na ordem de slot;
  - (d) a união ou a interseção das políticas dos sobreviventes.

### OD-6r — Qual capacidade limita os suprimentos individuais, e o equipamento pesa em algum lugar?
- **Contrato decidido:**
  - "Independent individual supplies capacity" (01:59);
  - "Each living character contributes 100% of total carrying capacity" (02:11:38).
- **Por que ainda importa:** se 100% da Capacity vai para o armazenamento compartilhado, a capacidade individual dos suprimentos precisa de outra fonte ou de outro valor. Na leitura do laboratório (I), o contrato de hoje conta o que o personagem carrega numa só Capacity por personagem (a Phase 3 trata pilha, espaço e capacidade como três limites separados; `DESIGN_INDEX.md` :54 só resume o escopo da Phase 3).
- **Dependências:** OD-11 (peso depois da caçada).
- **Alternativas:**
  - (a) uma capacidade de suprimentos própria, configurada como tunable, fora da Capacity;
  - (b) os suprimentos não pesam durante a caçada;
  - (c) os suprimentos e o equipamento pesam contra a Capacity, e os 100% contribuídos são a Capacity total, sem desconto. A carga individual e a compartilhada são então contas separadas sobre o mesmo número.

### OD-8 — Existe saída de membro no meio da caçada?
- **Contrato atual:**
  - PTY6 (`PHASE_4_SPEC.md` :2756) recusa a edição da formação durante a caçada (`409 ACTIVITY_RUNNING`);
  - a Stamina já prevê "the Character leaving the party" (`DECISIONS.md` :1338).
- **Por que importa:** a regra 5 só fala de morte. Em multiplayer futuro (um ator por Game Account), sair seria normal.
- **Dependências:** OD-9, OD-10.
- **Alternativas:**
  - (a) não existe na Fase 4, e a pergunta fica para o multiplayer;
  - (b) existe, e a contribuição de capacidade sai como na morte.
- **Fora das alternativas:** "quem sai leva uma parte do armazenamento" exigiria uma regra de divisão durante a caçada, que a regra 3 aprovada exclui (§3, Ex-OD-8(c)).

### OD-9 — Quem é o dono de custódia do armazenamento compartilhado durante a caçada?
- **Contrato atual:**
  - `ADR-019` (escopos de custódia de moeda);
  - `DOMAIN_MODEL.md` :346 (Loot Pouch e Gold Pouch por personagem);
  - `ADR-024` (purge da Game Account inteira; congelamento em exclusão pendente).
- **Dependências:**
  - define a auditoria e o purge;
  - liga com OD-5 e OD-10.
- **Alternativas:**
  - (a) a Activity (a caçada);
  - (b) a Game Account;
  - (c) o Main.

  Em todas, a Game Account é o limite do purge, porque todos os membros são dela (PTY12).

### OD-10 — Para onde vai o armazenamento ao fim da caçada, e quando?
- **Contrato atual:**
  - `GAME_SYSTEMS.md` e `ECONOMY.md` (Depot, Stash, Bank);
  - `DECISIONS.md` :666 (Depot, Stash e Bank compartilhados pela conta).
  - O PO deixou "post-hunt custody" aberto (contexto de 01:59).
- **Dependências:**
  - é o "settlement";
  - liga com OD-9 e OD-11;
  - o Gold dedicado e o loot podem ter destinos diferentes.
- **Alternativas:**
  - (a) o Gold vai ao Bank e o loot ao Depot, no fim da caçada;
  - (b) tudo vai ao Main (ou a um personagem escolhido);
  - (c) fica num armazenamento de caçada até o jogador recolher.

### OD-11 — Depois que os itens saem da caçada, o peso deles conta contra a capacidade de quem?
- **Contrato atual:** a Capacity é por personagem (Phase 3).
- **Dependências:**
  - só existe se OD-10 manda itens para um personagem;
  - liga com OD-6r.
- **Alternativas:**
  - (a) contra ninguém, quando o destino é Depot ou Bank;
  - (b) contra o personagem que recebe;
  - (c) o armazenamento continua contando até ser esvaziado.

### OD-13r — Os detalhes dos bloqueios que a ratificação não fixou
- **Contrato decidido:** ações CONTINUE, ALERT e STOP_HUNT, e os seis padrões (§1).
- **O que falta:**
  - (a) **Início do bloqueio de capacidade:**
    - a primeira queda rejeitada;
    - a capacidade disponível chegar a 0;
    - um limiar.
  - (b) **Início dos bloqueios de suprimento** (Health Potion, Mana Potion, munição):
    - zero unidades;
    - abaixo de um número configurável;
    - quando a ação do slot não pode disparar.
  - (c) **Escopo da configuração:**
    - por Game Account;
    - por caçada;
    - por party;
    - por personagem (os suprimentos são individuais).
  - (d) **De quem é a Stamina que dispara o STOP_HUNT padrão:** de qualquer sobrevivente ou só do Main.
- **Contrato atual que a ratificação emenda:** `DECISIONS.md` :1358-1363 diz que a Stamina zero "does not force a Hunt exit". O padrão STOP_HUNT é uma configuração que o jogador pode trocar. A leitura do laboratório é que a regra antiga vira o comportamento de CONTINUE e ALERT. Quem versiona a emenda é o Diretor (F-09-07).
- **Dependências:** OD-2, OD-3; RIP-0021. O **momento técnico** em que o STOP_HUNT encerra a caçada não é pergunta de produto: é do Diretor (campo 11 da RIP-0021).
- **Alternativas:** as listadas em cada item.

### OD-14 — O pool sem slots e a configuração de bloqueios valem para o solo?
- **Contrato atual:**
  - o solo tem Loot Pouch e Gold Pouch próprios (`DOMAIN_MODEL.md` :346);
  - PXP5: "a solo Hunt takes the solo path and equals today's rewards".
- **Por que importa:**
  - no conteúdo autorado, o pool não muda o solo em 1 h (paridade 40/40);
  - com itens leves e numerosos, mudaria (hipótese);
  - os bloqueios configuráveis fazem sentido também no solo.
- **Dependências:** OD-5, OD-13r(c).
- **Alternativas:**
  - (a) o solo é uma party de um: pool e bloqueios iguais;
  - (b) o solo mantém as bolsas de hoje e só ganha os bloqueios;
  - (c) o solo fica como está.

### OD-16 — O progresso de skill e os outros valores de recompensa da caçada entram no bloqueio coletivo?
- **Contrato atual:**
  - `DECISIONS.md` :1360-1362: a Stamina zero nega "Base XP, Hunt skill progress, gold, loot, any other Hunt reward value";
  - o motor treina skills durante a corrida pelo portão de cada ator (`progression.ts` :477).
- **Por que importa:** o PO falou de "Gold, XP and loot".
- **Dependências:**
  - OD-3;
  - o portão coletivo no motor: o **ponto** foi decidido (processamento do abate, GO de 02:11:19); a **forma** segue ESCALATE_PRINCIPAL.
- **Alternativas:**
  - (a) tudo que a Stamina zero nega hoje entra no bloqueio coletivo;
  - (b) só Gold, XP e loot; o progresso de skill fica por membro;
  - (c) o progresso de skill fica por membro, e cada membro só treina se ele mesmo for elegível.

## 3. Informação ao PO (não é pergunta)
### Ex-OD-15 — Um membro esgotado que cai deixa de bloquear
- **É consequência de regras aprovadas:** o caído sai da elegibilidade (regra A; D-PO-1, "Downed members are excluded from subsequent rewards; eligible survivors continue") e a elegibilidade é coletiva **dos sobreviventes** (regra 8).
- **O que acontece:**
  - com o padrão STOP_HUNT, a Stamina zero encerra a caçada antes, e o efeito não aparece (vale se a OD-13r(d) for "qualquer sobrevivente" e o campo 11 da RIP-0021 for "encerrar no tick");
  - com CONTINUE ou ALERT (escolha do jogador), o bloqueio coletivo dura até o esgotado cair, e a recompensa volta; no modelo, 8 de 10 corridas n2 ×1 desbloquearam assim (`RD-09_SHARED_PARTY_LOOT.md` §3.2).
- O laboratório só informa. Mudar isso exigiria reabrir a regra A, a regra 8 ou as ações ratificadas, o que só o PO pode decidir, se quiser.

### Ex-OD-8(c) — Quem sai da party levar parte do armazenamento
- Exigiria dividir o armazenamento durante a caçada, o que a regra 3 aprovada exclui. Por isso não está entre as alternativas da OD-8. Fica só registrado (corrigido na Review HIGH rodada 2 do R&D-10).
