# R&D-05 — Cura e suporte (Healing and Support Intelligence)

**Autorização:** DIRECTOR GO na mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC` (2026-12-03 02:31 UTC). Escopo literal: "Self-healing and ally-healing priorities. Emergency healing thresholds. Overhealing prevention. Mana efficiency and resource reservation. Healing coordination between party members. Potion and spell interactions. Support cooldown management. Survival versus damage efficiency." Também: revalidar as RIP-0001 e RIP-0002 no motor da 3d-β; pesquisar a interação da RIP-0014 com cura e suporte **sem supor aprovação**; experimentos reproduzíveis, solo e party, com kits representativos. "No production modifications."

Nada foi escrito no GI. Motor: main **`ea111dbd`** (fatia 3d-β, PR #141), copiado só no disco local.

Rótulos: **V** = verificado (medido ou lido, com evidência); **I** = inferência; **H** = hipótese.

---

## 1. O que o GI faz hoje (leitura do código em `ea111dbd`, V)

- **Ordem por ator, por tick** (`actionSlots`, `hunt.ts:1696`; §12.3 / SD-10 do `PHASE_4_SPEC.md`): regeneração de mana → **Health Potion** → **Healing Spell** → **Mana Potion** → **Support Spell** → **Attack Spell**. Na party, os atores agem em ordem de slot (`slotStep`, `party-hunt.ts:591`); cada um vê o estado já mudado pelos anteriores.
- **Um slot por tipo e por personagem** (P4-M3 `@@id([characterId, kind])`, §12.2). Um ator tem **um** Healing Spell: ou SELF (`light-healing`, `wound-cleansing`) ou ALLY (`heal-friend`).
- **Healing Spell** (`castHealing`, `hunt.ts:1363`): limiar "at or below" por porcentagem exata (multiplicação cruzada). SELF cura só o próprio ator. ALLY cura o aliado ativo de menor porcentagem, **nunca o próprio** (como no Canary S7: `heal_friend.lua:65` `allowOnSelf(false)`), empate para o slot menor (`lowestHealthAlly`, `kit.ts:449`). Um sorteio. Paga mana e os dois cooldowns (o do feitiço e o do grupo `HEALING`, 1000 ms).
- **Poções:** a Health Potion é o passo de suprimento de sempre (limiar `useBelowPercent`; 40 é o padrão do conteúdo, §12.2). A Mana Potion bebe com mana ≤ limiar. As duas dividem **um** cooldown de 1000 ms (`POTION_COOLDOWN_MS`, `slots.ts:26`): nunca as duas no mesmo tick. A poção **não** divide cooldown com feitiço: Health Potion e Healing Spell podem disparar no mesmo tick.
- **Support Spell — Exeta Res** (`castSupport`, `hunt.ts:1412`; gatilho `supportSpellTriggers`, `kit.ts:491`): Knight nível 20+, mana e cooldowns (2000 ms) prontos, pelo menos um aliado vivo, e uma criatura na área 3 × 3 mirando **outro** membro e fora do taunt deste Knight. O taunt dura 6000 ms do conteúdo.
- **Attack Spell:** sem piso de mana (`castable` = cooldowns e mana ≥ custo). O piso é a RIP-0014.
- **Nenhuma regra explícita contra excesso de cura.** O único freio é o limiar do slot.
- **Exposição em jogo hoje: nenhuma.** Só Rookgaard tem Hunt, e só para personagem sem vocação; a party não tem partida (`PARTY_START_UNAVAILABLE`, T8 em HOLD).

## 2. Referências

- **vBot 4.8** (S8, OTClientV8 `aacfe3f`, MIT; lido como fonte formal):
  - `new_healer.lua` (cura de amigos): só ajuda os outros se a **própria** vida e mana estiverem acima de mínimos (padrão 80% e 50%, :56-57 dos *settings*, conferidos em :425-432). Escolhe o candidato de **menor %** (:439-449), ignora quem está a 100% (:388). Os gatilhos de cura de amigo têm padrão 80% (:54-55). Lista de prioridades configurável (feitiço forte, feitiço normal, área, poção, mana) (:38-44, :356-374). Não age durante o cooldown do grupo de cura (:423).
  - `HealBot.lua` (cura própria): lista de feitiços em ordem de prioridade, cada um com seu limiar, e só lança se a mana passa o custo (:552). Poções num laço separado (:621).
- **nExBot** (só conceitos; sem `LICENSE`, `19632d41`): prioridade "self > amigo crítico > amigo normal" (`friend_healer.lua:14`), limiares de amigo crítico 30% e baixo 50% (:52-53), urgência = (100 − HP%) − 2 × distância (:256-264), mínimos próprios para ajudar (:365-371), cooldown do grupo de cura compartilhado com o HealBot (`heal_engine.lua:16`, :412-414). Documentação: **feitiços antes de poções**, com níveis "emergência 20% / principal 50% / leve 70%" (`docs/HEALBOT.md`).
- **Canary S7** (`f6b81a85`, GPL-2.0; paráfrase): `heal_friend.lua` exige alvo e recusa o próprio lançador (:62, :65; `spells.cpp:1251`); cura e cura de amigo dividem o grupo de cooldown de cura (1000 ms). `wound_cleansing.lua` custa 60 de mana no nível 8 (:29-30). Um personagem real tem **vários** feitiços de cura ao mesmo tempo (ex.: `exura` para si e `exura sio` para os outros).

**Contraste (V):** os dois bots e o Canary têm **vários** feitiços de cura por personagem e um **limiar por feitiço**; o GI tem **um** Healing Spell por personagem. Os bots põem feitiço antes de poção; o GI põe a Health Potion antes (PO-Q7, `LOCKED`), e o jogador expressa "poção é emergência" pelo limiar.

## 3. Método — EXP-05-1

- **Cópia instrumentada do motor `ea111dbd`** (`experiments/EXP-05-1/make.py`). Com as flags desligadas é o motor base (controle abaixo). Flags:
  - `second`: um **segundo** Healing Spell (SELF, `light-healing` a 50%) no druida de `heal-friend`, com ordem `self`, `ally` ou `urgency` (H de produto: hoje o GI tem um slot).
  - `reserve`: piso de mana do Attack Spell (RIP-0014, como no EXP-04-2): `heal` (custo do Healing Spell do ator) ou `30` (30% da mana máxima).
  - `supportReserve`: não lançar Exeta Res se a mana depois não pagar o Healing Spell (checado antes do gatilho).
  - `assist`: as leituras (1) e (2) de `ASSIST_FRONTLINE` (RIP-0001).
  - `manaPotRule: 'healCost'`: a Mana Potion também bebe quando a mana não paga o Healing Spell e a vida está no limiar dele (H de produto).
  - `audit`: cura rolada × aplicada (excesso), alvo SELF/ALLY, cura dupla (mesmo alvo, mesmo tick), Mana Potion bloqueada pelo cooldown compartilhado.
- **Harness** (`harness.ts`, base do EXP-04-3): nível 20; vocações, feitiços e poções do conteúdo autorado; perfil do fixture (clava 30, armadura 4). Criaturas: rato autorado e ratos **sintéticos** ×2 a ×8 (dano máximo multiplicado). 600 ticks, 20 sementes por braço.
- **Magic Level.** O fixture começa em ML 0. A `heal-friend` cura `nível × 0,2 + ML × 10 + 3` a `… + ML × 14 + 5`: com ML 0 rola **7–9** de vida por 120 de mana; com ML 15, 157–219. Por isso rodamos tudo duas vezes:
  - **ML 0** (o fixture);
  - **ML ilustrativo** (druida e feiticeiro 15, paladino 8, knight 4). **Não é dado do GI**; é uma escolha do laboratório para um personagem de nível 20 plausível. Os pesos de dificuldade mudam: party ML 0 em ×3, ×4, ×5; party ML ilustrativo em ×5, ×6, ×8.
- **Kits:**
  - Solo: feiticeiro (`light-healing` + `energy-strike`), druida (`light-healing` + `ice-strike`), knight (`wound-cleansing`), paladino (`light-healing`).
  - Party: **KDS** = Knight (`wound-cleansing`, Exeta Res) + Druida (`heal-friend`, `ice-strike`) + Feiticeiro (`light-healing`, `energy-strike`); **KDsS** = o mesmo com o druida de `light-healing` (sem cura de aliado); **KDDS** = dois druidas de `heal-friend`; **KS** = Knight + Feiticeiro.
  - Limiares padrão: cura 50%, Mana Potion 30%, Health Potion 25%; 20 Mana Potions e 10 Health Potions.
- **Corridas:** 2.160 solo + 2.280 party por nível de ML, mais 640 + 640 do braço de Mana Potion: **10.160**. Todas geradas duas vezes (bundles antes e depois do último patch): sha idêntico em 8.880/8.880 linhas solo/party.
- **Controles** (`evidence/EXP-05-1/equiv.json`):
  - flags desligadas = motor base: solo 72/72, party 54/54, ML ilustrativo 34/34;
  - partição k = 1, 5, 30 com cada braço ligado: 54/54;
  - controle negativo: cada braço muda o resultado em pelo menos um cenário (4–6 de 6).

## 4. Revalidação das RIP-0001 e RIP-0002 (pedido do Diretor)

Detalhe nas próprias RIPs (seção "Revalidação no main `ea111dbd`").
- **RIP-0002 (V):** nada que ela cita mudou (`tactics.ts`, `PHASE_4_SPEC.md` com o mesmo blob). Precedente: `lowestHealthAlly` (já em `112a753f`; a 3d-β a tornou alcançável na party e corrigiu o comentário) faz percentual por multiplicação cruzada com empate pelo primeiro, a forma que o PO decidiu. **Correção:** a validação de 21:40 citava a fonte errada do HP máximo da criatura (era o do ator); a certa é `CreatureStats.maxHealth` (`hunt.ts:77`). Conclusão inalterada: viável.
- **RIP-0001 (V):** a 3d-β adiou `ASSIST_FRONTLINE` para R5 (opção A, notas §7) e registrou a leitura como **aberta**: (1) a escolha S2 do Slot 0 neste tick, ou (2) reavaliar na vez do seguidor. A decisão do PO ("same-tick") não está no main. **Correção:** a validação de 21:40 misturou (1) e (2). Medição: as duas leituras divergem em ≤ 0,0025% das escolhas (16 em 636.938; 6 em 726.367); o seguidor usa o alvo do Frontline em só 3–5% das chamadas. Recomendação técnica: (2), sem estado. Decisões do PO preservadas.

## 5. Resultados — solo (V, modelo; `solo-*-summary.tsv`, `mana-*-summary.tsv`)

### 5.1 Limiar da cura própria (emergência × eficiência)
ML ilustrativo, feiticeiro (druida igual a ±2%):

| Limiar | Rato: abates | ×2: ticks vivos (de 600) | ×2: abates | ×2: excesso de cura |
|---|---|---|---|---|
| 30% | 226,8 | 476 | 188,7 | 0% |
| 50% | 220,9 | 531 | 198,9 | 0% |
| 70% | 221,6 | 561 | 203,5 | 0% |
| 90% | 220,8 | 565 (2 de 20 sobrevivem) | 199,3 | 15,5% |

- Contra o rato, curar cedo custa 2–3% de abates (mana que ia ao ataque). Sob pressão (×2, ×3), 70% vive mais e mata mais que 30–50%.
- **Excesso de cura com cura pequena:** `light-healing` (33–42 de vida com ML 15) passa de 0% a ~15% só a 90%. `wound-cleansing` a 90%: 3–24%. Com ML 0, ≤ 4%.
- Knight ×2: 30% → 407 ticks; 50% → 446; 70% → 496; 90% → 507.

### 5.2 Poção × feitiço
- **Health Potion acima do limiar do feitiço** (`pot60`: poção a 60%, feitiço a 50%): a poção, que vem antes na ordem, dispara primeiro e o feitiço quase não roda. No rato: **+5,6% de abates** (a mana vai para o ataque). Sob pressão a poção acaba (10 cargas): feiticeiro ×2 com **−15% de abates** e morte em 375 ticks contra 531; knight ×2 com 71 contra 102 abates.
- **Mana Potion bloqueada pelo cooldown compartilhado:** ≤ 1,1 vez por corrida de 600 ticks. O choque Health × Mana Potion é raro (V).

### 5.3 A faixa morta da Mana Potion (achado principal do solo)
- Knight nível 20: **95 de mana máxima**; `wound-cleansing` custa **60**; a Mana Potion a 30% bebe só com mana ≤ 28. Entre **29 e 59** de mana o knight não cura **e** não bebe. A regeneração é 2 de mana a cada 6 s.
- Medido (ML ilustrativo, Mana Potion a 30%): knight ×2 morre em **20/20** e usa só **4,2 das 20** Mana Potions. Com 50%, 70% ou a regra `healCost`: **0/20 mortes**, abates +42% a +43% (144,5 com `healCost`, 145,8 com 50–70%). No ×3 todos morrem, mas vivem 238 → 387–399 ticks.
- A regra `healCost` só muda quem tem a faixa: feiticeiro, druida e paladino dão **o mesmo sha** que a base em 120/120 corridas; o knight muda em 40/40.
- **Subir o limiar não é a solução geral:** paladino ×3 com Mana Potion a 70% morre em **20/20** (a 30%, 2/20). A causa provável (I) é gastar as poções cedo; a 30% ele também usa as 20.
- **A faixa existe em mais casos que o medido** (V, fórmula `maxManaAt`, `kit.ts:48-55`; corrigido depois da Review HIGH): com limiar 30%, druida e feiticeiro no nível 8 e paladino nos níveis 8–9 com `light-healing` (35 de mana no nível 8 → faixa 11–19), o Knight nos níveis 13–40 e o druida de `heal-friend` nos níveis 18–20; com 50%, o Knight até o nível 24 (no nível 20 a faixa é 48–59, mas a 50% bebe cedo o bastante para 0/20 mortes). Tabela na RIP-0015, campo 4. Só o nível 20 foi medido. Até o nível 12 a mana máxima (35 + 5 por nível acima de 8) não chega a 60: o slot de `wound-cleansing` é aceito na configuração desde o nível 8 (SLT16 checa vocação, nível e ML) e nunca dispara.

### 5.4 Piso de mana no ataque com cura (interação com a RIP-0014; a RIP **não** está aprovada)
ML ilustrativo, feiticeiro e druida, cura a 50%:

| Braço | Rato: abates | ×2: mortes | ×2: abates | ×3: ticks vivos |
|---|---|---|---|---|
| sem piso | 220,9–222,5 | 20/20 | 198,9–200,6 | 375 |
| piso = custo da cura (`Rheal`) | 221,7–222,2 | 16–19/20 | 203,6–206,9 | 379 |
| piso 30% (`R30`) | 195,5–195,8 (**−11% a −12%**) | **0/20** | 207,1 (+3% a +4%) | 442–443 (+18%) |

- Com ML 0 o padrão é o do R&D-04 (R30 custa abates no rato e alonga a vida sob pressão).
- O piso no custo da cura (20 de mana) quase não muda nada: o feitiço de ataque também custa 20, e o que falta é mana para **várias** curas seguidas.

## 6. Resultados — party (V, modelo; `party-*-summary.tsv`)

### 6.1 Cura de aliado vale muito — se o Magic Level acompanha
ML ilustrativo, corridas com alguém caído (de 20) e wipes:

| Composição | ×5 | ×6 | ×8 |
|---|---|---|---|
| KDS (druida de `heal-friend`) | 0 caídos | 10, 0 wipes | 20, 15 wipes |
| KDsS (druida de `light-healing`) | 20, 0 wipes | 20, 4 wipes | 20, 19 wipes |

Com **ML 0** o sinal **inverte**: no ×5, KDS tem 17 wipes e KDsS 9. A `heal-friend` rola 7–9 por 120 de mana, e o druida perde a cura própria. **I:** qualquer conclusão sobre cura de aliado depende do Magic Level que o GI der aos companheiros; hoje o fixture e um companheiro novo (R3: nível 8, Skills de base) estão no ML mínimo.

### 6.2 Limiar da cura de aliado e excesso de cura
ML ilustrativo, `heal-friend` (157–219 de vida) num Knight de 365. A coluna de excesso soma **todas** as curas da party (inclusive as próprias), não só a `heal-friend`:

| Limiar da `heal-friend` | Excesso de cura | KDS ×5: corridas com caído | KDS ×6: wipes | KDDS ×8: wipes |
|---|---|---|---|---|
| 50% | 2,5–5,8% | 0 | 0 | 0 |
| 70% | 18–36% | 13 | 9 | 4 |
| 90% | 41–63% | 16 | 18 | 15 |

- Curar cedo demais **derruba a party**: a mana gasta em cura sobe (KDS ×5: 2.866 → 3.427; KDDS ×5: 3.601 → 5.324 por corrida) e boa parte é excesso. O mecanismo exato (mana do druida esgotada quando alguém cai abaixo de 50%, druida sem cura própria) é I; a fatia de dano do Knight cai de 82% para 57–71%, sinal de que o dano passa aos outros.
- Todos os curadores a 70% (`all70`): excesso 18–33%; no KDS, mais quedas que a 50% (×5: 0 → 7 corridas com caído). No KDsS (sem cura de aliado) quase igual com ML ilustrativo, e melhor com ML 0 (×3: 9 → 4).
- O D-4 da 3d-β usou `heal-friend` a 90% e `light-healing` a 90% (notas §10). Serve ao perfil de custo (mais lançamentos); **não** é configuração representativa de jogo. I.

### 6.3 Prioridade self × aliado (o segundo slot, H)
Com um segundo Healing Spell SELF no druida, as três ordens (`self`, `ally`, `urgency`) dão o **mesmo sha** em 117/120 (ML 0) e 113/120 (ML ilustrativo) trios de corridas. Só diferem no KDDS (×3; ×6 e ×8), e pouco.
- Por quê (V, leitura + medida): o grupo de cooldown de cura (1000 ms) permite **uma** cura por tick, e o druida quase nunca está abaixo de 50% junto com o Knight, que leva 60–86% do dano com ML ilustrativo (40–81% com ML 0).
- Ganho do segundo slot: pequeno e só no KDS sob pressão (×8: 15 → 12 wipes; ×6: 10 → 9 corridas com caído). No KDDS ×8, 11 → 12–13 corridas com caído (ruído). Com ML 0, nenhum ganho (KDDS ×5: 4 → 6 wipes).
- **Conclusão:** no GI de hoje a pergunta "self primeiro ou aliado primeiro" quase não importa. O limite de um slot custa pouco no conteúdo medido.

### 6.4 Coordenação entre curadores
- Métrica `curaDupla`: quantas vezes **duas curas quaisquer** (inclusive a cura própria do Knight somada à `heal-friend`) atingem o mesmo alvo no mesmo tick. No KDDS (dois druidas de `heal-friend`): 0,0–0,8 por corrida com ML ilustrativo; 6–13 com ML 0 (cura pequena). No KDS, com um só druida, 0,1–0,6 (Knight + druida).
- Mecanismo provável (I, sem contrafactual medido): os slots são avaliados em sequência, e o segundo curador já vê a vida subida pelo primeiro.
- **KEEP:** no conteúdo medido, com cura grande, a cura dupla é rara; nenhuma regra de "reserva de alvo" se justifica. Com cura pequena é frequente, mas cada cura vale pouco.

### 6.5 Exeta Res e a mana do Knight (suporte × cura)
- Knight nível 20 tem 95 de mana: com mana cheia ele cura (60) e lança o taunt (30) no mesmo tick, mas sobram 5; dois ciclos seguidos não cabem (depois de um taunt sobram no máximo 65).
- **Sem curador de aliado forte, o taunt ajuda muito:** ML 0, KS ×3: wipes 8 (com taunt) contra 19 (sem); KDsS ×5: 9 contra 14.
- **Com curador de aliado forte, o taunt custa:** ML ilustrativo, KDS sem taunt: **+5% a +14% de abates**; no ×8, wipes 15 → 10; no ×5, 2 corridas com caído contra 0.
- O taunt muda pouco a fatia de dano do Knight (KDS: 78–82% com, 75–79% sem nos ×5/×6).
- **Reservar a mana da cura antes do taunt** (`supportReserve`): resultado misto (KDS ×8 melhora, 15 → 10 wipes; KDS ×5 piora, 0 → 3 corridas com caído; KDsS ×6, 4 → 5 wipes; com ML 0, KS ×3 piora de 8 para 16 wipes). Não há regra simples que ganhe em todos.
- Cooldown do suporte: o gatilho do GI já evita re-taunt inútil (criatura sob o taunt deste Knight não conta). Medido: 0–35 taunts por 600 ticks, conforme a composição e a pressão.

### 6.6 Piso de mana no ataque, na party (interação com a RIP-0014)
ML ilustrativo, piso 30% (`res-30`):
- KDS: ×6, corridas com caído 10 → **2** (abates −6%); ×8, wipes 15 → **5** (abates **+3%**); ×5, nada muda (abates −7%).
- KDDS ×8: corridas com caído 11 → 3. KDsS ×6: wipes 4 → 0.
- Piso = custo da cura (`res-heal`; no druida de `heal-friend` são 120): efeito pequeno ou pior (KDS ×6: 0 → 3 wipes).
- Com ML 0 o piso **piora** a party KDS (×4: wipes 1 → 4–6; abates −10% a −13%): a mana guardada vira curas de 7–9.

## 7. Respostas às perguntas do GO

| Pergunta | Resposta do laboratório |
|---|---|
| Prioridade self × aliado | Quase irrelevante no GI de hoje: um slot de cura por ator e uma cura por tick; as ordens medidas dão o mesmo resultado (§6.3). KEEP. |
| Limiares de emergência | Um limiar por slot. Cura própria: 50–70% foi o melhor sob pressão; 30% morre antes; 90% gasta mais e gera excesso. Cura de aliado: **50%**; 70–90% derruba a party (§5.1, §6.2). A "emergência" é a Health Potion com limiar **abaixo** do feitiço (§5.2). |
| Prevenção de excesso de cura | O limiar já é a prevenção. Excesso medido: ≤ 6% a 50%; 18–63% a 70–90% com cura grande. Recomendação de orientação/UI, não de regra (§6.2). |
| Eficiência e reserva de mana | Faixa morta da Mana Potion (§5.3): achado novo, RIP-0015 (medida no Knight nível 20; pela fórmula também em druida e feiticeiro no nível 8, paladino nos níveis 8–9 e no druida de `heal-friend` 18–20). Piso de ataque (RIP-0014): forte ganho de sobrevivência com piso percentual quando a cura é grande; com cura pequena (ML 0) piora a party KDS e é misto nas outras (§5.4, §6.6). |
| Coordenação | Cura dupla (duas curas quaisquer no mesmo alvo e tick) 0–0,8 por corrida com cura grande; mecanismo provável, a avaliação sequencial dos slots (I) (§6.4). KEEP. |
| Poção × feitiço | A ordem `LOCKED` põe a poção antes; poção acima do limiar do feitiço queima as poções (§5.2). Bloqueio Health × Mana Potion raro. KEEP com orientação. |
| Cooldown do suporte | O gatilho já evita re-taunt inútil. O custo real é a mana do Knight (§6.5). KEEP. |
| Sobrevivência × dano | Taunt e piso de ataque trocam abates por sobrevivência conforme a composição; nenhum valor fixo ganha em todos (§6.5, §6.6). |

## 8. Limites
- Modelo de laboratório: só ratos (autorado e sintéticos ×2 a ×8), o mapa do fixture, nível 20, 600 ticks.
- **Magic Level ilustrativo** é escolha do laboratório; os resultados de party mudam de sinal entre ML 0 e ML ilustrativo (§6.1). Antes de qualquer decisão de produto sobre cura de aliado, o GI precisa de um perfil de ML representativo.
- Sem distância nem linha de visão na `heal-friend` (o GI não tem; notas da 3d-β §3.3).
- 20 sementes por braço: diferenças de 1–3 corridas em 20 estão no ruído.
- O ganho em jogo é HIPÓTESE até medido no GI. Nenhum resultado mede custo de CPU.
