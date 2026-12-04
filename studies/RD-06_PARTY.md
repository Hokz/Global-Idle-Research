# R&D-06 — Coordenação de party e validação combinada das RIP-0014/0015/0016

**Autorização:** PO, 2026-12-03 15:30 UTC (mensagem `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`):
> "RIP-0014: Configurable offensive mana reserve. Default 0%. RIP-0015: Drink Mana Potion to enable necessary healing, respecting inventory, eligibility and cooldown constraints. RIP-0016: Ally healing triggers when HP is equal to or below the configured threshold. Update the research implementation index and validate the combined behavior during R&D-06. Preserve deterministic execution and existing action ordering. Evaluate solo and party survival, damage efficiency and resource consumption. Continue R&D-06 as authorized. No production modifications."

**Escopo do roteiro (R&D-06):** coordenação de party — Canary `party.cpp`, nExBot `friend_healer.lua`/`follow.lua`, GI `party-hunt.ts`; PO-Q6 (sem Shared Experience); **T8 HOLD**: só leitura, nenhuma proposta que destrave T8. O posicionamento e a trilha já foram estudados no R&D-03; a cura entre membros no R&D-05.

**Motor:** main do GI `ea111dbd` (revalidado às 15:30 UTC: o main não mudou desde o R&D-05). Cópia local, só leitura; nada foi escrito no GI.

**Vocabulário:** "abates" = criaturas mortas; "mortes" = morte do personagem (solo); "wipe" = a party inteira caída; "corridas com caído" = ao menos um ator caído. V = verificado; I = inferência; H = hipótese.


## 1. O GI hoje (V, leitura de `ea111dbd`)
- **Ordem do tick na party** (`party-hunt.ts` `play`, :611-638): S1 nascimento → regeneração de blocos → S2 golpes dos atores (`attackStep`) → seleção de alvo das criaturas → S3 golpes das criaturas (`strikeStep`) → S4 quedas (`downStep`) → **S5 slots** (`slotStep`, :591-609) → S6.
  - A cura e as poções agem **depois** do dano do tick. Um ator que chega a 0 no S3 cai no S4, antes de qualquer cura.
  - No S5 os atores agem **em ordem de assento** (Slot 0 primeiro). Cada um roda os próprios slots na ordem `LOCKED` PO-Q7: Health Potion → Healing Spell → Mana Potion → Support → Attack (`hunt.ts` `actionSlots`, :1696-1718).
- **Cura de aliado:** `alliesOf` (:543-547) entrega os atores ativos, exceto quem lança, em ordem de assento. `lowestHealthAlly` (`kit.ts:449-465`) escolhe o menor percentual "at or below" o limiar, com desempate para o primeiro.
- **Ator caído:** fica fora de tudo até o fim da Hunt, sem revive na Fase 4 (`DECISIONS.md:677`). O `relink` (:506-524) passa a trilha adiante.
- **Experiência:** sem Shared Experience; cada Character ativo recebe 100% do Base XP (PO-Q6, `DECISIONS.md:678-680`).
- **Recursos por ator:** mana, cargas de Mana Potion e de Health Potion são de cada ator. Nenhum ator usa poção em outro.

## 2. Referências
- **Canary S7** (`f6b81a85`, GPL-2.0; paráfrase):
  - `party.cpp` :603-690: Shared Experience com faixa de nível (`getMinLevel` = ⌈maior nível / multiplicador⌉) e membro "ativo". O GI não usa (PO-Q6).
  - :759-762: o servidor manda aos membros a vida e a mana dos outros em **percentual arredondado para cima**. Os bots decidem por esse número. O GI compara o valor exato por multiplicação cruzada (`kit.ts:449`), o que é mais preciso.
- **vBot 4.8** (MIT, OTClientV8 `aacfe3f`), `new_healer.lua` :350-367: além de curar amigos por feitiço, **usa a própria Mana Potion ou Health Potion num amigo** dentro de um alcance (`itemRange`), com intervalo de 1000 ms entre itens.
- **nExBot** (`19632d4`, sem LICENSE, só conceitos), `core/bot_core/friend_healer.lua` :16 e :27 (paráfrase): prevê usar Mana Potion em amigos, pensado para o druida que sustenta magos.
- **Conclusão das referências:** a coordenação de party dos bots é sobretudo **quem cura quem** (R&D-05) e **poção em aliado**. Esta última não existe no GI e foi medida como hipótese (§6.3).

## 3. Método — EXP-06-1
- **Código:** `experiments/EXP-06-1/` (`make.py`, `harness.ts` igual ao do EXP-05-1, `run.mjs`, `equiv.mjs`, `analyze.mjs`, `build.mjs`). Cópia do motor do main `ea111dbd` com flags do laboratório, desligadas por padrão.
- **As três decisões do PO como o laboratório as implementou:**
  - **RIP-0014 B:** piso do Attack Spell em % da mana máxima, por ator (`reserveBy`) ou para todos (`reserve`). **Padrão 0% = sem piso.**
  - **RIP-0015 C:** a Mana Potion também bebe quando a mana não paga o Healing Spell e o Healing Spell dispararia. "Respecting inventory, eligibility and cooldown": cargas > 0, cooldown compartilhado livre, slot de cura habilitado e **mana máxima ≥ custo** (a cura é possível). Leitura (a) `C-a`: para `heal-friend`, olha o aliado que a cura escolheria. Leitura (b) `C-b`: só Healing Spell SELF.
  - **RIP-0016:** já é o código (≤). O laboratório só conta as curas com a vida **exatamente** no limiar.
- **Braços de controle e variantes:** `C-noElig` (C sem a elegibilidade, a regra do EXP-05-1), `R30` (só o piso de 30%), `C-a+R30` e, na party, o piso só no feiticeiro (`R30dps`) ou só no druida de `heal-friend` (`R30heal`).
- **Hipóteses extras:**
  - `C-g` (refinamento de C): bebe por C só se a regeneração levaria mais de N s (10, 20 ou 30) para pagar a cura;
  - `MPally`: Mana Potion no aliado, como no vBot/nExBot;
  - estoque de 60 Mana Potions no solo.
- **Cenários:**
  - **Solo:** knight, paladino, druida e feiticeiro; níveis 8, 13 e 20; rato e sintéticos ×2 e ×3; Mana Potion a 30% e 50%; cura a 50%.
  - **Party:** KDS, KSD (o druida depois do feiticeiro), KDsS, KDDS e KS; níveis 18 e 20; ×3 a ×5 com ML 0 e ×5 a ×8 com ML ilustrativo.
  - Em tudo: 20 sementes e 600 ticks, com ML 0 do fixture e o ML ilustrativo (druida e feiticeiro 15, paladino 8, knight 4), que é escolha do laboratório e não dado do GI.
- **Escala:** 21.120 corridas principais, 1.680 do modo `ally` (840 `MPally` + 840 de referência `C-a`), 18.480 de `C-g` e de estoque, e 3.240 de reprodução.
- **Controles (`evidence/EXP-06-1/equiv.json`):**
  - **Identidade:** com as flags desligadas, o laboratório é igual ao motor base. Solo 192/192 e party 144/144 nos níveis 8, 18 e 20, com os dois MLs.
  - **"Default 0%" = motor base:** 120/120.
  - **Partição** k ∈ {1, 5, 30}: mesmo sha em todos os braços.
  - **Controle negativo:** cada braço muda o resultado em algum cenário.
  - **Ordem das ações:** contada nos eventos de cada ator em cada tick. **0 violações** em todas as corridas.
  - **Reprodução:** o lote principal foi gerado com `lab61` (o `make.py` antes de `MPally` e `C-g`). Um build com `MPally` (`lab62`) dá o mesmo sha em 3.240/3.240 linhas do lote principal, e o `C-a` do modo `ally` = `C-a` da party em 960/960. O build final (`lab63`) reproduz 1.200/1.200 linhas solo e 420/420 de party do lote principal.


## 4. Solo — as três decisões juntas
Números do ML ilustrativo, salvo indicação; Mana Potion a 30%, cura a 50%, 20 Mana Potions. Tabelas completas em `evidence/EXP-06-1/solo-*-summary.tsv`.

### 4.1 Onde a regra C acerta: Knight nível 20 (faixa 29–59)
| Knight nível 20 | ×2: mortes | ×2: ticks vivos | ×2: abates | ×2: Mana Potions | excesso da Mana Potion | ×3: ticks vivos |
|---|---|---|---|---|---|---|
| hoje (`base`) | 20/20 | 458 | 106,4 | 4,7 de 20 | 12,5% | 227 |
| C (`C-a`, `C-b`, `C-g20`: iguais) | **0/20** | 600 | **143,4 (+35%)** | 20 | 45% | 383 (+68%) |
| com 60 Mana Potions, C | 0/20 | 600 | 143,9 | 31,1 | — | **600; 0/20 mortes** (hoje 20/20) |

- ML 0: ×2, 20 → 18 mortes e +41% de abates.
- **Custo:** cerca de 45% da poção se perde por transbordar (95 de mana máxima contra 75–125 restaurados). É o preço de beber com a mana em 29–59; ainda assim é a única forma de o Knight curar nessa faixa.
- Contra o rato o efeito é nulo (abates de 144 a 147) e gasta 2,5 a 4,5 Mana Potions a mais.
- Com Mana Potion a 50%, C não dispara no Knight nível 20 (a poção já cobre); igual ao motor.

### 4.2 Elegibilidade: Knight nível 8 a 12
- O Knight só tem 60 de mana no nível 13, mas o slot de `wound-cleansing` é aceito desde o nível 8 (R-05-10).
- Com a elegibilidade "mana máxima ≥ custo" (a leitura do laboratório para "eligibility"), C não dispara: **igual ao motor** (mesmo sha).
- Sem ela (`C-noElig`, a regra do EXP-05-1), o Knight nível 8 bebe as 20 poções com **100% de desperdício**, para uma cura que nunca pode lançar. **A elegibilidade é necessária** (V).
- Nível 13: C nunca disparou (0 bebidas). Depois de cada cura a mana vai a 0 e a regra normal bebe; a faixa 19–59 não é alcançada enquanto há poção.

### 4.3 Onde a regra C erra: vocações mágicas no nível 8 (medido)
Druida, feiticeiro e paladino no nível 8 têm 35 de mana máxima e faixa 11–19 com Mana Potion a 30% (a cura custa 20).

| Nível 8, ×2 | hoje: ticks vivos | C: ticks vivos | hoje: abates | C: abates | bebidas só por C |
|---|---|---|---|---|---|
| feiticeiro | 383 | 347 (−10%) | 86,2 | 75,2 (−13%) | 11,7 |
| druida | 388 | 348 (−10%) | 87,8 | 75,8 (−14%) | 11,7 |
| paladino | 477 | 400 (−16%) | 88,7 | 71,8 (−19%) | 16,3 |

- ×3: −8% a −12% de tempo vivo. Rato: −0,4% a −2% de abates. ML 0: mesma direção (−6% a −7% de tempo vivo no ×2).
- **Com 60 Mana Potions a perda vira morte:** feiticeiro ×2 vai de 0/20 para **20/20** mortes; druida de 1/20 para 20/20; paladino de 5/20 para 8/20. No ×3 o sinal inverte (C vive mais: 242 → 294 ticks).
- **Mecanismo (I, consistente com a medida):** com 35 de mana máxima, cada poção (75–125) enche a barra seja qual for a mana atual. Beber com 15 em vez de 10 rende menos mana por poção (o excesso sobe de 66% para 75–80%) e troca regeneração por poção. Quando as poções são o recurso que acaba, C as gasta antes; a regeneração dessas vocações (2 de mana a cada 3–4 s) pagaria a cura de 20 em 3 a 15 s.
- **Nível 9 (I, fórmula `kit.ts:48-55`, não medido):** druida e feiticeiro têm 65 de mana e limiar 19 a 30%, sem faixa; só o paladino (50 de mana, faixa 16–19) a mantém.
- **Conclusão:** a regra C como escrita ("drink to enable necessary healing") ajuda quem tem faixa larga e regeneração lenta (o Knight) e atrapalha quem tem faixa estreita e regeneração rápida.

### 4.4 Uma leitura de "necessária": esperar a regeneração (`C-g`, H)
`C-g` bebe por C só se a regeneração levaria **mais de N segundos** para pagar a cura.

| | Knight nível 20 ×2 / ×3 | feiticeiro nível 8 ×2 | paladino nível 8 ×2 (60 poções) |
|---|---|---|---|
| hoje | 20/20 mortes; 458 / 227 ticks | 383 ticks | 5/20 mortes |
| C | 0/20; 600 / 383 | 347 | 8/20 |
| `C-g10` | 0/20; 600 / 383 | 383 (= hoje) | **0/20** |
| `C-g20` | 0/20; 600 / 383 | 383 (= hoje) | 5/20 (= hoje) |
| `C-g30` | 0/20; 600 / 383 | 383 (= hoje) | 5/20 (= hoje) |

- `C-g20` mantém **todo** o ganho do Knight nível 20 e é **idêntico ao motor** nas vocações mágicas do nível 8 (não bebe por C). No nível 20 só o Knight muda.
- `C-g10` ainda bebe no paladino nível 8 (regeneração mais lenta): pior com 20 poções (453 contra 477 ticks), melhor com 60.
- Na party, `C-g20` ≈ C no nível 20 (wipes 58 e 85 contra 58 e 85) e um pouco melhor no nível 18 (corridas com caído 203 contra 217 com ML 0; 172 contra 177 com ML ilustrativo).
- Custo: O(1) por ator por tick (uma divisão inteira). Determinístico; partição igual (`equiv.json`).

### 4.5 Piso ofensivo (RIP-0014 B) no solo
- **Padrão 0%:** idêntico ao motor em 120/120 cenários. Quem não configura não muda nada (V).
- **Configurado a 30%** (druida e feiticeiro):
  - sob pressão, nível 20 ×2: 20/20 → **0/20** mortes, abates +4% a +5%;
  - nível 13 ×2: 20/20 → 7–10/20;
  - nível 8 ×2: +20% a +24% de tempo vivo e +12% a +16% de abates.
  - **Contra o rato:** −11% a −12% de abates, mas gasta **12,3 em vez de 20** Mana Potions (−38%).
- **Junto com C:** no nível 13 e no nível 20, C não dispara nas vocações mágicas e `C-a+R30` = `R30`. No nível 8, C tira parte do ganho do piso (feiticeiro ×2: 473 → 416 ticks); com `C-g20` isso não acontece (C não dispara).

### 4.6 "At or below" (RIP-0016)
- A regra não muda comportamento (já é o código).
- Curas com a vida **exatamente** no limiar, no lote principal: 13.078 de 894.478 (1,5%), todas de cura própria. **Nenhuma** de 91.655 curas de aliado.
- Motivo (V, aritmética): com o limiar de 50%, a igualdade exige vida máxima par. Knight, druida e feiticeiro têm vida máxima ímpar nos níveis 18 e 20 (Knight 335 e 365, feiticeiro 235 e 245).
- A igualdade de aliado acontece com outros limiares e níveis. Por isso o texto importa, mesmo raro.


## 5. Party — as três decisões juntas
Soma de KDS, KDsS, KDDS e KS; 3 criaturas × 20 sementes = 240 corridas por linha. "Wipes" = a party inteira caída; "c/ caído" = alguma queda. Tabelas por cenário em `evidence/EXP-06-1/party-*-summary.tsv` e `cgp-*-summary.tsv`.

| Braço | ML 0, nível 20: wipes / c/ caído / abates | ML ilustr., nível 20 | ML 0, nível 18 | ML ilustr., nível 18 |
|---|---|---|---|---|
| hoje (`base`) | 87 / 192 / 257,7 | 98 / 163 / 259,2 | 83 / 212 / 249,9 | 94 / 169 / 258,2 |
| C (`C-a`) | **58** / 188 / **274,1** | **85** / 161 / **274,0** | 84 / 217 / 249,6 | 95 / 177 / 257,4 |
| C só SELF (`C-b`) | 59 / 189 / 273,9 | 85 / 161 / 273,9 | 84 / 215 / 250,5 | 93 / 173 / 258,8 |
| `C-g20` | 58 / 188 / 273,9 | 85 / 162 / 274,1 | 82 / 203 / 251,1 | 95 / 172 / 259,3 |
| piso 30% (`R30`) | 76 / 198 / 240,3 | 89 / 148 / 251,7 | **68** / 207 / 235,9 | **79** / 145 / 250,2 |
| C + piso 30% | **52** / 184 / 258,2 | **69** / 146 / 266,6 | 79 / 205 / 235,9 | 82 / 150 / 252,4 |
| `C-g20` + piso 30% | 53 / 184 / 258,1 | **68** / **142** / 267,1 | 76 / 204 / 235,1 | 80 / 149 / 251,9 |

Mana Potions por corrida (ML ilustr., nível 20): hoje 42,7; C 52,2; piso 39,5; C + piso 46,7. Health Potions: 15,1 → 13,8 → 13,2 → 11,8.

### 5.1 Nível 20: C ajuda a party com Knight
- Wipes −13% a −33% e abates +6%, à custa de cerca de 6 a 10 Mana Potions a mais por corrida.
- **O ganho vem do Knight** (faixa 29–59). As outras vocações não têm faixa no nível 20.
- Exemplos:
  - ML 0: KS ×3, 12 → 2 wipes; KDDS ×5, 6 → 0; KDS ×5, 18 → 14.
  - ML ilustrativo: KDsS ×8, 20 → 16; KDDS ×8, 13 → 6 corridas com caído.
  - KS ×4/×5 morre sempre, mas com +20% a +26% de abates.
- **C + piso de 30%** é a melhor combinação medida: wipes 87 → 52 (ML 0) e 98 → 69 (ML ilustrativo); KDsS ×8, 20 → 4 wipes.

### 5.2 Nível 18: C não ajuda; o piso sim
- C fica neutro ou um pouco pior: corridas com caído +5 a +8 em 240.
- A leitura (a) da RIP-0015, pergunta 3 (o druida de `heal-friend` bebe para curar um aliado; faixa 101–119 no nível 18), é a que mais perde. Exemplos:
  - ML ilustrativo, KDS ×5: 0 caídos hoje, 8 com (a), 3 com (b);
  - KDS ×8: 12 wipes hoje, 15 com (a), 13 com (b).
- O piso de 30% reduz os wipes em 16–18% e custa 3–6% de abates.

### 5.3 A pergunta 3 da RIP-0015 (cura de aliado)
- No nível 20 (a) e (b) dão quase o mesmo resultado: a faixa do druida de `heal-friend` é só a mana 119. Somas com ML 0: (a) 58 wipes / 188 c/ caído / 274,1 abates; (b) 59 / 189 / 273,9.
- (a) **nunca supera (b) além do ruído**: onde vence, é por 1 corrida em 20 (ML 0 nível 20 KDS ×5: 14 × 15 wipes; KDDS ×3: 4 × 5 c/ caído; ML ilustrativo KDDS ×8: 14 × 15 no nível 18, 6 × 7 no nível 20).
- No nível 18 (b) é igual ou melhor: c/ caído 217 × 215 e 177 × 173; a diferença clara é KDS ×5 com ML ilustrativo, 8 (a) × 3 (b).
- (a) também exige que o slot da Mana Potion conheça os aliados.
- **A recomendação (b) — C só para Healing Spell SELF — se apoia na simplicidade e em não perder.** Isso inverte a recomendação fraca do R&D-05, que não tinha medida.

### 5.4 Piso por papel (RIP-0014 B configurável por ator)
- Piso só no feiticeiro (`R30dps`) ou só no druida de `heal-friend` (`R30heal`): **nenhum vence em todos os cenários**.
- Com ML ilustrativo, nível 20, KDS ×6, corridas com caído:

  | Configuração | Corridas com caído |
  |---|---|
  | hoje (`base`) | 11 |
  | C sem piso (`C-a`) | 13 |
  | piso em todos (`R30` / `C-a+R30`) | 3–4 |
  | C + piso só no feiticeiro (`C-a+R30dps`) | 13 |
  | C + piso só no druida (`C-a+R30heal`) | 8 |

  A referência dos braços por papel é `C-a` (13): o piso só no feiticeiro não muda nada; só no druida, reduz para 8; em todos, para 3–4.

- Configurar o piso por ator, como a decisão B permite, é o que deixa o jogador ajustar. Nenhum padrão por papel se justifica.

## 6. Coordenação de party
### 6.1 Ordem de assento (KDS × KSD; configuração, não regra)
O mesmo trio, só com o druida de `heal-friend` atrás do feiticeiro:

| | ML 0, nível 18 | ML 0, nível 20 | ML ilustr., nível 18 | ML ilustr., nível 20 |
|---|---|---|---|---|
| KDS: wipes / abates | 22 / 253,3 | 22 / 273,9 | 12 / 289,0 | 11 / 296,6 |
| KSD: wipes / abates | **8** / 270,1 | **7** / 284,8 | 9 / 288,0 | **4** / 298,6 |

- A ordem de assento muda a ordem de ação no S5 **e** a posição na trilha (quem segue quem, R&D-03). O experimento não separa as duas causas: **mecanismo I**.
- A ordem das ações dentro do ator (PO-Q7) não muda.
- É dado para a UI ou para o R5 (quem escolhe a ordem de assento e o que ela significa), não para uma regra.

### 6.2 Quedas, revive e experiência
- Ator caído fica fora até o fim da Hunt (`DECISIONS.md:677`). Nas corridas, a cura de aliado só age em atores ativos (`alliesOf`). Coerente.
- Experiência: PO-Q6, sem Shared Experience. Não há o que medir na simulação de combate. KEEP.

### 6.3 Mana Potion no aliado (vBot/nExBot; hipótese `MPally`)
O ator usa a própria Mana Potion no aliado de menor mana % no limiar do seu slot, só quando a regra própria não dispara. Comparado com C nos mesmos cenários (KDS, KDsS, KDDS; 180 corridas por linha):

| | ML 0, nível 18 | ML 0, nível 20 | ML ilustr., nível 18 | ML ilustr., nível 20 |
|---|---|---|---|---|
| C: wipes / c/ caído / abates | 34 / 157 / 277,0 | 16 / 129 / 300,7 | 35 / 117 / 292,0 | 25 / 101 / 307,1 |
| C + `MPally` | 24 / 108 / 269,9 | 12 / 94 / 294,9 | **47** / 103 / 271,8 | 27 / 67 / 301,6 |

- Menos corridas com caído, mas abates −2% a −7%. Com ML ilustrativo, nível 18, os wipes **sobem** (KDsS ×8 com 20 % menos abates).
- Em média 33,2 poções dadas por corrida (29,4 a 38,9 por cenário).
- Também toca a custódia: a poção sai do inventário de um ator e age em outro. As poções vinculadas ao Character (ADR-021, `LOCKED`) "nunca são negociadas nem transferidas"; usar no aliado seria uma regra nova.
- **Não proposto:** resultado misto e decisão de produto nova, fora das decisões de 15:30.

## 7. Respostas ao pedido do PO
### 7.1 Sobrevivência, eficiência de dano e consumo (party, soma de 240 corridas; ML ilustrativo, nível 20)
| Braço | wipes | dano por corrida | abates por 1000 de mana | Mana Potions | Health Potions | mana gasta |
|---|---|---|---|---|---|---|
| hoje | 98 | 9.962 | 46,7 | 42,7 | 15,1 | 5.551 |
| C | 85 | 10.415 | 45,8 | 52,2 | 13,8 | 5.982 |
| `C-g20` | 85 | 10.417 | 45,8 | 52,2 | 13,8 | 5.985 |
| piso 30% | 89 | 8.942 | 48,3 | 39,5 | 13,2 | 5.207 |
| C + piso 30% | 69 | 9.366 | 48,7 | 46,7 | 11,8 | 5.475 |
| `C-g20` + piso 30% | **68** | 9.382 | **48,8** | 46,7 | **11,7** | 5.473 |

Abates por 1000 de mana nos outros cenários (hoje → C → piso → C + piso): ML 0, nível 20: 40,9 → 42,5 → 40,1 → 42,9; ML 0, nível 18: 38,8 → 39,3 → 39,2 → 39,4; ML ilustrativo, nível 18: 43,8 → 43,7 → 46,5 → 46,6.

| Pergunta do PO | Resposta medida | Marca |
|---|---|---|
| Sobrevivência solo | C salva o Knight nível 20 (×2: 20/20 → 0/20 mortes); prejudica vocações mágicas no nível 8 (medido; paladino também no 9, I) (−10% a −16% de tempo vivo; com 60 poções, feiticeiro 0/20 → 20/20 mortes). `C-g20` mantém o primeiro e evita o segundo. O piso de 30% salva as vocações mágicas sob pressão no nível 20 (20/20 → 0/20). | V (EXP-06-1) |
| Sobrevivência party | Nível 20: C −13% a −33% de wipes; C + piso, −30% a −40%. Nível 18: C neutro ou pior; o piso −16% a −18%. | V |
| Eficiência de dano, party | Nível 20: C aumenta o dano total (+4% a +6%) e mantém abates por mana (−2% a +4%). Níveis 18 e 20: o piso reduz o dano em −5% a −10%; abates por mana sobem com ML ilustrativo (+3% a +6%) e ficam iguais com ML 0 (−2% a +1%). | V |
| Eficiência de dano, solo (feiticeiro e druida, ML ilustrativo) | Piso 30%: abates por 1000 de mana +10% a +12% (nível 8, rato), +29% a +30% (nível 20, rato), +2% a +11% (×2); dano −8% a −21% contra o rato. C no nível 8 ×2: abates por mana +12% a +13%, mas porque o personagem vive menos (abates −13% a −14%); no nível 20, C = motor. | V |
| Consumo | C gasta mais Mana Potions (+6 a +10 por corrida na party nível 20; o Knight solo nível 20 gasta as 20 com 45% de excesso). O piso poupa Mana Potions (−5% a −10% na party; −38% no solo contra o rato) e Health Potions (−3% a −13% na party). Sem elegibilidade, C desperdiça 100% (Knight nível 8). | V |
| Determinismo | Flags desligadas = motor (336/336 sha); padrão 0% = motor (120/120); partição k ∈ {1, 5, 30} igual (200/200); reprodução 3.240/3.240. Nenhum braço usa sorteio novo além do sorteio da própria poção. | V |
| Ordem de ações | 0 violações da ordem Health Potion → Healing Spell → Mana Potion → Support → Attack, por ator e tick, em todas as corridas. A regra C bebe no lugar já existente da Mana Potion; o piso só age no Attack. | V |
| "At or below" | Sem mudança de comportamento; igualdade em 1,5% das curas próprias e 0 de aliado nesses limiares. | V |

### 7.2 Tópicos de party do roadmap
| Tópico | Resultado | Classe |
|---|---|---|
| Ordem de ação entre atores (assento) | Muda wipes em até 3× (KDS × KSD); mecanismo não separado (ordem no S5 × posição na trilha). | REQUIRES_EXPERIMENT (I) |
| Cura de aliado com mana (pergunta 3) | (a) nunca supera (b) além do ruído (no máximo 1 corrida em 20); no nível 18 (b) é igual ou melhor (KDS ×5: 3 × 8); (b) é mais simples. | IMPROVE (recomendação ao PO) |
| Piso por ator × por papel | Configurável por ator, sem padrão por papel. | KEEP da decisão B |
| Mana Potion no aliado | Resultado misto; toca custódia e ADR-021. | Não proposto (PRODUCT_DECISION se o PO quiser) |
| Experiência compartilhada, revive | PO-Q6 e `DECISIONS.md:677`. | KEEP |

## 8. Limites
- **Só ratos** (rato, ×2..×8): a pressão vem do número, não de criaturas novas. Dano mágico, campos e status não entram.
- **ML ilustrativo** (druida e feiticeiro 15, paladino 8, Knight 4) é do laboratório, não do GI. Os sinais repetem com ML 0, mas as magnitudes mudam.
- **Estoque de poções** é entrada (20 ou 60), não economia. Com estoque grande, C troca de sinal em vários cenários (4.3).
- **600 ticks por corrida, 20 sementes:** diferenças de 1–5 em 240 corridas não separam de ruído; o texto só tira conclusão de diferenças maiores ou repetidas em ML 0 e ML ilustrativo.
- **Elegibilidade e "necessária" são leituras do laboratório** (mana máxima ≥ custo; `C-g` com N segundos). O PO não definiu esses termos.
- **Sem medida de CPU.** O custo das regras é O(1) ou O(tamanho da party) por ator e tick, por leitura do código.
- **Ordem de assento:** o mecanismo (S5 × trilha) não foi separado; a afirmação é só sobre o resultado.
- Snapshot do motor: `ea111dbd`, com as mudanças só no laboratório (`experiments/EXP-06-1/make.py`). Nada foi escrito no GI.
