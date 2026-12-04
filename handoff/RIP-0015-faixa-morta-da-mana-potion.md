# RIP-0015 — Fechar a faixa morta da Mana Potion (limiar abaixo do custo da cura)

| Campo | Valor |
|---|---|
| Status | **`APPROVED`** — produto do **PO** (15:30 e 21:10 UTC) e técnica do **Diretor** (transmitida pelo PO às 21:10 UTC, mensagem `cmsg_01XWsa6mSSiWGGnMLan9sMnXNx5WpzB6asLV5EEi73PvtH`). Não é `SCHEDULED`: falta assignment com fase/fatia |
| Prioridade | P2 — grupo 3 do protocolo §6 (decisão de produto antes do primeiro conteúdo de Hunt com vocação) |
| Natureza | VERIFICADO (a faixa, pela leitura do código e pela medição no modelo); o ganho em jogo é HIPÓTESE |
| Revalidada em | `ea111dbd` (main do GI, 2026-12-03 03:02 UTC) |

## 1. Identificador
RIP-0015

## 2. Achados de origem
F-05-03, F-05-04; R-05-1.

## 3. Fontes e commits exatos
- **GI main `ea111dbd`** (lido na cópia local; `drinkManaPotion` e `castable` não mudam entre `112a753f` e `ea111dbd` além de linhas deslocadas; `castHealing`, `castSupport` e `actionSlots` mudaram na 3d-β — pool SELF `[caster]`, ALLY na party — sem mudar a ordem nem a condição de mana):
  - `hunt.ts`: `drinkManaPotion` :1431 (bebe só com `mana × 100 ≤ limiar × máxima`), `castHealing` :1363 (`castable` exige mana ≥ custo, :1350), `actionSlots` :1696 (ordem Health Potion → Healing Spell → Mana Potion → Support → Attack).
  - `PHASE_4_SPEC.md` §12.3 :1716-1722 ("its rule holds — the resource is at or below its threshold"), §12.2 :1700 (`thresholdPercent` CHECK 1..99), SLT13 e SLT16 (:2752).
  - `DECISIONS.md` § *Tactical action slots* (:1215-1224, direção `LOCKED`: "a configured slot acts by its own rule or threshold").
  - Conteúdo (`rookgaard.json`, igual em `ea111dbd`): `spell.wound-cleansing` mana 60, nível 8; `vocation.knight` ganha 5 de mana por nível; `item.mana-potion` 75–125.
- **Canary S7** `f6b81a85` (GPL-2.0; paráfrase): `wound_cleansing.lua` :29-30 (nível 8, mana 60). O GI importou fielmente.
- **vBot 4.8** (MIT, OTClientV8 `aacfe3f`): `HealBot.lua` :552 só lança um feitiço se a mana passa o custo dele; a poção de mana é um item da lista com seu próprio gatilho. Não existe regra "beber para poder curar"; o jogador configura o gatilho.
- **nExBot** (só conceitos): feitiços antes de poções; poções como reserva.

## 4. O problema no GI atual
- A Mana Potion bebe só pelo próprio limiar (% da mana máxima). O Healing Spell só lança com mana ≥ custo.
- Se `limiar × mana máxima < custo do Healing Spell`, existe uma **faixa de mana** em que o ator não cura e também não bebe. Ele só sai dela pela regeneração (Knight: 2 de mana a cada 6 s) ou se apanhar até morrer.
- **Knight nível 20:** 95 de mana; `wound-cleansing` 60; Mana Potion a 30% bebe com ≤ 28 → faixa **29–59**. No nível 40: 195 de mana, 30% = 58 → faixa 59; a partir do nível 41 some.
- **Onde a faixa existe no conteúdo atual** (V, fórmula; corrigido depois da Review HIGH, que apontou a generalização errada):
  | Limiar da Mana Potion | `light-healing` (20): druida, feiticeiro | `light-healing`: paladino | `wound-cleansing` (60): Knight | `heal-friend` (120): druida |
  |---|---|---|---|---|
  | 30% | nível 8 (faixa 11–19) | níveis 8–9 | níveis 13–40 (8–12: a cura não cabe na mana máxima) | níveis 18–20 |
  | 40% | nível 8 | nível 8 | níveis 13–30 | — |
  | 50% | nível 8 | nível 8 | níveis 13–24 | — |

  Condição exata (V, `maxManaAt` em `kit.ts:48-55`, ganhos do `rookgaard.json`: Knight 5, paladino 15, druida e feiticeiro 30): existe faixa quando `⌊limiar × mana máxima / 100⌋ ≤ custo − 2`. Os primeiros níveis com vocação (8–9) e o Knight até o nível 40 são os casos.
- Só o Knight nível 20 foi **medido**; os outros casos são V pela fórmula, com efeito em jogo não medido (H).
- O jogador escolhe o limiar (só a Health Potion tem padrão, 40). Nada no GI avisa da faixa.
- **Momento:** nenhuma exposição hoje (só Rookgaard, sem vocação, tem Hunt; party sem partida). Passa a valer no primeiro conteúdo de Hunt com vocação.

## 5. Solução proposta
Decisão do PO (campo 18). A opção técnica recomendada é a **C**:
- a Mana Potion dispara pela regra de hoje **ou** quando, ao mesmo tempo:
  - o Healing Spell do ator está habilitado e é elegível (mana máxima ≥ custo; leitura do laboratório, R-06-1 do R&D-06);
  - a mana não paga o Healing Spell;
  - o Healing Spell dispararia se a mana pagasse: SELF → a vida do próprio ator está no limiar (a mesma comparação exata do slot); ALLY → só na leitura (a) da pergunta 3: `lowestHealthAlly` acha um aliado no limiar; na leitura (b), recomendada pelo R&D-06, C não vale para ALLY;
  - se a pergunta 4 for (ii): a regeneração levaria mais de N s para pagar a cura;
- o resto não muda: cooldown compartilhado com a Health Potion, cargas, um sorteio para a restauração, posição na ordem.

## 6. Alternativas consideradas
- **A — manter** e documentar. Simples, mas deixa a armadilha para quem configura 30% num Knight.
- **B — avisar na configuração** quando `limiar × mana máxima < custo da cura`. Não muda regra. Limite: a mana máxima muda com o nível; o aviso precisa ser recalculado. Não protege quem ignora o aviso.
- **C — regra "beber para poder curar"** (acima). Fecha a faixa só onde ela existe.
- **Subir o limiar padrão ou mínimo:** rejeitado. Paladino ×3 com 70% morre em 20/20 (com 30%, 2/20): gasta as poções cedo.
- **Fundir Mana Potion e Healing Spell num slot só:** rejeitado; muda a direção `LOCKED` dos slots.

## 7. Evidência experimental
EXP-05-1, braço `mana` (`evidence/EXP-05-1/mana-mlreal.jsonl`, `mana-ml0.jsonl`, resumos `*-summary.tsv`; sha256 em `HASHES.txt`). Nível 20, cura a 50%, 20 sementes, 600 ticks, ratos sintéticos ×2 e ×3. Controles em `equiv.json` (flags desligadas = motor base; partição 54/54; a regra C muda o resultado em 6/6 cenários de party).

| Knight (ML ilustrativo 4) | ×2: mortes | ×2: abates | ×2: Mana Potions usadas | ×3: ticks vivos |
|---|---|---|---|---|
| Mana Potion 30% (hoje) | 20/20 | 101,8 | 4,2 de 20 | 238 |
| 50% | **0/20** | 145,8 | 20 | 399 |
| 70% | **0/20** | 145,8 | 20 | 399 |
| 30% + regra C | **0/20** | 144,5 | 20 | 387 |

- Com ML 0 a regra C também melhora o Knight (×2: 391 → 547 ticks vivos), mas não evita a morte.
- **A regra C só muda quem tem a faixa:** no nível 20, feiticeiro, druida e paladino (sem faixa nesse nível; tabela do campo 4) dão o mesmo sha da base em 120/120 corridas.
- **Paladino ×3:** 30% → 2/20 mortes; 70% → 20/20. Mostra por que subir o limiar não generaliza.
- Sintético: ratos ×2 e ×3; perfil do fixture; Magic Level ilustrativo (não é dado do GI).

## 8. Benefícios esperados
- Medido no modelo: Knight ×2, de 20/20 para 0/20 mortes, +42% de abates; no nível 20, nenhuma mudança nas outras vocações (sem faixa nesse nível).
- Estimado (I): qualquer ator na tabela do campo 4 — no conteúdo atual, druida e feiticeiro no nível 8, paladino nos níveis 8–9, o Knight até o nível 40 e o druida de `heal-friend` nos níveis 18–20 (limiar 30%). Efeito fora do Knight nível 20 não medido.

## 9. Complexidade computacional
O(1) por ator por tick com SELF (duas comparações inteiras; mais uma divisão inteira com `C-g`); O(tamanho da party) com a leitura (a), pela busca de `lowestHealthAlly`. Nenhuma memória.

## 10. Compatibilidade com regras LOCKED
- `DECISIONS.md` § *Tactical action slots* (direção `LOCKED`): "a configured slot acts by its own rule or threshold". A regra C faz a Mana Potion olhar o Healing Spell do mesmo ator. É uma regra do próprio slot, mas que lê outro slot: **o PO decide** se isso cabe em "its own rule". Por isso é pergunta de produto, não técnica.
- A ordem PO-Q7 (Health Potion → Healing Spell → Mana Potion → Support → Attack) não muda.
- O cooldown compartilhado das poções (§12.3, IMPORT) não muda.

## 11. Determinismo e RNG
- A restauração continua com **um** sorteio, na mesma posição da ordem. A regra só muda **quando** a poção dispara.
- Não cria estado entre ticks; a liquidação em k partes não muda (partição 54/54 com a regra ligada).
- Mudança **não exata**: corridas com a faixa passam a ter mais sorteios na stream de combate.

## 12. Risco de regressão solo e party
- Solo: o caminho do kit (R2) é compartilhado. Só muda o resultado de quem está na faixa (tabela do campo 4: hoje o Knight dos níveis 13–40 com limiar baixo, druida e feiticeiro no nível 8, paladino nos níveis 8–9 e o druida de `heal-friend` nos níveis 18–20). Mudança não exata: precisa do processo da RIP-0009 para corridas em voo e goldens.
- Party: o mesmo caminho por ator.
- Exposição hoje: nenhuma (nenhuma Hunt com vocação).

## 13. Licença
Canary (GPL-2.0) só lido e parafraseado. vBot (MIT) lido como fonte formal. nExBot só conceito. Nada copiado. O código da flag do laboratório é do laboratório.

## 14. Sistemas afetados e dependências
- `hunt.ts` (`drinkManaPotion`); `PHASE_4_SPEC.md` §12.3 e SLT13; o painel de slots (opção B).
- Sem dependência de outra RIP. Relacionada com a RIP-0014 (as duas tratam de mana para a cura; são independentes).

## 15. Fase ou fatia recomendada
- **Decisão:** antes do primeiro conteúdo de Hunt com vocação (o primeiro ponto em que a faixa vira jogo).
- **Implementação:** junto da próxima mudança nos slots (R5, valores táticos), se o PO escolher C; B pode ir em qualquer fatia de UI.
- É recomendação, não agendamento.

## 16. Critérios de aceite
- O §12.3 diz a regra escolhida para a Mana Potion.
- Com C: Knight nível 20, Mana Potion a 30%, mana 40, vida no limiar do Healing Spell → bebe; vida acima do limiar → não bebe; mana ≥ 60 → não bebe.
- Com B: o painel avisa quando `limiar × mana máxima < custo da cura` no nível atual.
- Com C, "eligibility" = slot de cura habilitado e mana máxima ≥ custo da cura (**fixada pelo Diretor em 2026-12-03 19:22 UTC**: "Maximum mana must be greater than or equal to the healing spell cost."; R&D-06: sem isso o Knight nível 8 bebe 20/20 poções para nada).
- Com C: padrão = motor de antes quando nenhum ator está na faixa; partição de ticks não muda o resultado; a ordem PO-Q7 por ator e tick não muda (controles do EXP-06-1).
- Com C, o comportamento só muda quando a mana está na faixa do campo 4 (por construção). Medido no nível 20: feiticeiro, druida e paladino sem faixa dão o mesmo sha que a base.

## 17. Testes exigidos
- **SLT13** (Mana Potion) estendido pela regra escolhida.
- Positivo (C): Knight na faixa e no limiar da cura bebe; como a Mana Potion vem depois do Healing Spell na ordem, a cura dispara no tick seguinte.
- Negativos (C): vida acima do limiar; mana que paga a cura; Healing Spell desabilitado; sem cargas; poção em cooldown (Health Potion no mesmo tick).
- Com a pergunta 3 em (a): druida de `heal-friend` na faixa com aliado no limiar bebe; sem aliado no limiar não bebe.
- Equivalência: perfis sem a faixa dão o mesmo resultado de antes (sha).
- Negativo de elegibilidade: Knight nível 8 (35 de mana máxima, `wound-cleansing` 60) não bebe por C.
- Se a pergunta 4 for (ii): ator cuja regeneração paga a cura em ≤ N s não bebe por C; acima de N s bebe.
- Ordem e partição: as ações de cada ator no tick seguem PO-Q7; k ∈ {1, 5, 30} dá o mesmo resultado.

## 18. Decisões de PO necessárias
1. **A Mana Potion deve evitar a faixa morta?**
   - A: não; o jogador configura (o GI de hoje).
   - B: não muda a regra; a configuração avisa quando o limiar fica abaixo do custo da cura.
   - C: sim; a Mana Potion também bebe quando a mana não paga o Healing Spell e a vida está no limiar dele.
   - **Recomendação do laboratório: C** (fecha a faixa só onde ela existe; no nível 20, medido sem efeito nas outras vocações, que não têm faixa nesse nível). B é o mínimo se o PO preferir não mudar regra.
2. **Se C:** a regra C conta como "its own rule" da direção `LOCKED` dos slots? (O laboratório lê que sim, porque a regra continua do slot da Mana Potion; é leitura, não decisão.)
3. **Se C, com Healing Spell de aliado (`heal-friend`):** a poção olha (a) a vida do aliado que a cura escolheria (`lowestHealthAlly`) ou (b) a regra C vale só para Healing Spell SELF? **Recomendação (R&D-06, medida): (b)** — (a) nunca supera (b) além do ruído (no máximo 1 corrida em 20; no nível 18, (b) é igual ou melhor: KDS ×5 ML ilustrativo 3 × 8) e exige que o slot da Mana Potion conheça os aliados (nível 18: corridas com caído 217 × 215 com ML 0 e 177 × 173 com ML ilustrativo; nível 20: quase iguais, 58 × 59 wipes com ML 0; EXP-06-1). O R&D-05 recomendava (a) sem medida. Texto histórico do R&D-05 (antes da medida do R&D-06): O EXP-05-1 implementou só a leitura SELF (`make.py`, vida do próprio ator); para o druida de `heal-friend` a flag do laboratório também olha a vida do próprio druida, o que não é nem (a) nem (b) — só afeta o controle negativo de party do KDS, nenhum número medido. (a) não foi medida (H).
4. **(Nova, R&D-06) O que é "necessary healing":**
   - (i) C sempre que a mana não paga o Healing Spell e ele dispararia;
   - (ii) `C-g`: C só se a regeneração do ator levaria **mais de N segundos** para pagar a cura (N tunável; medido 10, 20, 30). A estimativa do laboratório é `ceil(déficit / regeneração) × intervalo` e ignora a fase do timer de regeneração (limite superior); a implementação deve fixar essa definição.
   - **Recomendação do laboratório: (ii) com N = 20 s** (o menor valor medido que não afeta o nível 8; 10, 20 e 30 dão o mesmo no Knight em sobrevivência sob pressão; contra o rato, as Mana Potions caem com N: 5,3 → 4,0 → 3,4). Mantém todo o ganho do Knight nível 20 e é igual ao motor nas vocações mágicas do nível 8 (medido), onde (i) perde de −10% a −16% de tempo vivo e, com 60 poções, leva o feiticeiro de 0/20 a 20/20 mortes (EXP-06-1; estudo §4.3–4.4). Se o PO preferir (i), é a leitura literal mais simples.

### Decisão do PO — 2026-12-03 15:30 UTC (mensagem `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`)
> "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS"
>
> "RIP-0015: Drink Mana Potion to enable necessary healing, respecting inventory, eligibility and cooldown constraints."

E, para as três RIPs: "Update the research implementation index and validate the combined behavior during R&D-06. Preserve deterministic execution and existing action ordering. Evaluate solo and party survival, damage efficiency and resource consumption. Continue R&D-06 as authorized. No production modifications."
- **Leitura do laboratório (transcrição, não decisão):** pergunta 1 → **C** (a Mana Potion também bebe para permitir a cura necessária), respeitando cargas no inventário, elegibilidade e cooldown (o compartilhado com a Health Potion não muda). A pergunta 2 ("its own rule") não foi respondida literalmente; ao aprovar C, o PO aceita a regra no slot da Mana Potion. A pergunta 3 (Healing Spell de aliado: (a) olhar o aliado que a cura escolheria ou (b) só SELF) **continua aberta**: "necessary healing" comporta as duas. O R&D-06 mede (a) e devolve a pergunta fechada.
- **Status:** `PENDING_DIRECTOR_APPROVAL` (mantido). `APPROVED` exige também a aprovação técnica do Diretor (protocolo §4); a mensagem não a traz.

### Validação combinada — R&D-06 (EXP-06-1, 2026-12-03)
Pedido do PO: "validate the combined behavior during R&D-06 … Evaluate solo and party survival, damage efficiency and resource consumption." Resultado (detalhe em `studies/RD-06_PARTY.md` §4–§7; `evidence/EXP-06-1/`):
- **Determinismo e ordem (V):** flags desligadas = motor (336/336 sha); partição k ∈ {1, 5, 30} igual; 0 violações da ordem PO-Q7.
- **Elegibilidade (V):** necessária; sem ela, Knight nível 8 bebe 20/20 poções com 100% de excesso.
- **Solo (V, modelo):** Knight nível 20 ×2: 20/20 → 0/20 mortes, abates +35%, ~45% de excesso da poção. Vocações mágicas no nível 8 (medido; paladino também no 9, I): −10% a −16% de tempo vivo; com 60 poções, feiticeiro 0/20 → 20/20 mortes. `C-g20` mantém o primeiro e evita o segundo.
- **Party (V, modelo):** nível 20, wipes −13% a −33% e abates +6%; nível 18 neutro ou pior; junto do piso de 30% (RIP-0014), wipes −30% a −40% no nível 20.
- **Consumo:** +6 a +10 Mana Potions por corrida na party nível 20.
- **Perguntas:** 3 → recomendação (b), medida; 4 nova (campo 18).
- Status sem mudança: `PENDING_DIRECTOR_APPROVAL`.

### Decisão do Diretor — 2026-12-03 19:22 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`)
> "Director accepts the reported R&D-06 research results and independent HIGH READY verdict."
>
> "RIP-0014 and RIP-0016 receive technical approval. RIP-0015 remains conditional on the pending PO decisions. Maximum mana must be greater than or equal to the healing spell cost."

- **Leitura do laboratório (transcrição):** "Conditional on the pending PO decisions": as perguntas 3 e 4 do campo 18 seguem com o PO. A elegibilidade "mana máxima ≥ custo do Healing Spell" (R-06-1) é agora **regra técnica do Diretor**, não só leitura do laboratório. Status: **`PENDING_DIRECTOR_APPROVAL` (mantido)** — a aprovação técnica é condicional e o protocolo não tem status "condicional"; na dúvida, fica o anterior.

### Decisão do PO e do Diretor — 2026-12-03 21:10 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXNx5WpzB6asLV5EEi73PvtH`)
> "PO DECISIONS — RIP-0015 APPROVED."
>
> "1. Mana Potion inteligente aplica-se exclusivamente à cura do próprio personagem (SELF_HEAL), não à cura de aliados."
>
> "2. Consumir Mana Potion quando a regeneração natural demorar mais de 20 segundos para disponibilizar a mana necessária à cura. O limite de 20 segundos é o padrão e deve ser ajustável pelo jogador."
>
> "A mana máxima deve ser igual ou superior ao custo da cura."
>
> "RIP-0014, RIP-0015 e RIP-0016 possuem aprovação técnica do Director."
>
> "Registro oficial: https://github.com/Hokz/Global-Idle/pull/141#issuecomment-7389580613"

- **Transcrição:** pergunta 3 → **(b)**, só Healing Spell SELF. Pergunta 4 → **(ii) `C-g`** com **N = 20 s por padrão, ajustável pelo jogador** (o laboratório recomendou N tunável; "ajustável pelo jogador" é decisão do PO). Elegibilidade "mana máxima ≥ custo da cura" reafirmada. Pergunta 2 ("its own rule"): não respondida explicitamente; a aprovação da regra C pelo PO a cobre na leitura do laboratório (a regra continua no slot da Mana Potion).
- **Fonte aceita:** a mensagem do PO nesta sessão (por id). O comentário no GitHub é citado só como referência; o laboratório não o usa como fonte.
- **Status:** `PENDING_DIRECTOR_APPROVAL` → **`APPROVED`** (técnica do Diretor + produto do PO, protocolo §4). Não `SCHEDULED`.

## 19. Complexidade de implementação
S. Necessidade: corrige uma armadilha medida (morte com 16 de 20 poções no bolso) sem nova estrutura.

## 20. Resultado da revisão independente
Review HIGH independente (somente leitura), rodada 1 às ~03:15 UTC: CHANGES_REQUIRED (MAJOR-1 generalização da faixa a partir do nível 20 e regra C indefinida para ALLY; MAJOR-2 alcance da S5 na RIP-0001; 9 MINOR; NITs). Corrigido. Rodada 2 às ~03:19 UTC: **READY**; 2 MINOR residuais (níveis 8–9 por vocação; "no nível 20") e 2 NITs corrigidos às 03:20. NECESSARY_CODE: PASS.

**R&D-06 (validação combinada):** Review HIGH independente (somente leitura), rodada 1 às ~16:32 UTC: CHANGES_REQUIRED (MAJOR-1: "(a) nunca vence" era falso no limite do ruído; 7 MINOR: nível 9 extrapolado, faixa de dano do piso, rótulos do §5.4, campos 5/9/16 da RIP-0015, citação literal do nExBot, eficiência de dano no solo, roteamento eligibility × necessary; NITs). Corrigido. Rodada 2 às ~16:34 UTC: **READY**; 1 MINOR e 3 NITs residuais corrigidos às 16:35. NECESSARY_CODE: PASS.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 ~02:48 | `DISCOVERED` | Laboratório | F-05-03 (Knight ×2 com 20/20 mortes e 4,2 Mana Potions usadas) |
| 2026-12-03 03:02 | `RESEARCHED`, `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-05-1 braço `mana` (1.280 corridas), `evidence/EXP-05-1/` |
| 2026-12-03 03:21 | `REVIEWED`, `PENDING_DIRECTOR_APPROVAL` | Laboratório | Review HIGH READY (rodada 2); entrega `R&D-05_REVIEW_READY` |
| 2026-12-03 15:30 | `PENDING_DIRECTOR_APPROVAL` (mantido; decisão de produto registrada) | PO (transcrito pelo laboratório) | "RIP-0015: Drink Mana Potion to enable necessary healing, respecting inventory, eligibility and cooldown constraints."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP` |
| 2026-12-03 16:23 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | R&D-06: validação combinada (EXP-06-1)|
| 2026-12-03 16:35 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Review HIGH READY (rodada 2); entrega `R&D-06_REVIEW_READY` |
| 2026-12-03 19:22 | `PENDING_DIRECTOR_APPROVAL` (mantido; técnica condicional às perguntas 3 e 4; elegibilidade fixada pelo Diretor) | Diretor (via mensagem do PO, transcrito pelo laboratório) | "RIP-0014 and RIP-0016 receive technical approval. RIP-0015 remains conditional on the pending PO decisions. Maximum mana must be greater than or equal to the healing spell cost."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58` |
| 2026-12-03 21:10 | **`APPROVED`** | PO (produto: perguntas 3 → b, 4 → C-g N = 20 s ajustável pelo jogador) e Diretor (técnica, transmitida pelo PO), transcrito pelo laboratório | mensagem `cmsg_01XWsa6mSSiWGGnMLan9sMnXNx5WpzB6asLV5EEi73PvtH` |
