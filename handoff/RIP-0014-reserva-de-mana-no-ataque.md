# RIP-0014 — Reservar mana para a cura antes de lançar o Attack Spell

| Campo | Valor |
|---|---|
| Status | `APPROVED` — técnica do **Diretor** (2026-12-03 19:22 UTC) e produto do **PO** (15:30 UTC). Não é `SCHEDULED`: sem fatia, issue ou assignment no GI |
| Prioridade | P2 — **grupo 3** do protocolo §6 (depende de decisão de produto, sem fatia próxima). Sem exposição em jogo hoje; precisa estar decidida antes do primeiro conteúdo de Hunt com vocação (solo) e antes da fatia 5 (party) |
| Natureza | O comportamento do motor é VERIFICADO (leitura). O efeito foi medido no modelo (perfil do fixture, ratos sintéticos); em jogo é HIPÓTESE. O valor do piso é decisão do PO |
| Revalidada em | `ea111dbd` (main do GI, 2026-12-03 ~00:40 UTC) |

## 1. Identificador
RIP-0014

## 2. Achados de origem
- F-04-06, F-04-07.
- R-04-4.

## 3. Fontes e commits exatos
- **GI no main `ea111dbd`** (a fatia 3d-β entrou às 00:11 UTC; `castable` e `castAttack` não mudaram desde o snapshot `112a753f`):
  - `packages/game-engine/src/hunt.ts` :1350-1352 (`castable`): o feitiço lança se os cooldowns estão prontos e se `mana ≥ custo`. Não há piso;
  - `hunt.ts` :1465 (`castAttack`): o Attack Spell lança quando `castable` e o alvo da política está no alcance;
  - `hunt.ts` :1696 (`actionSlots`): por ator, regeneração, Health Potion, Healing Spell, Mana Potion, Support Spell e Attack Spell;
  - `docs/specs/phase-4/PHASE_4_SPEC.md` §12.3 (:1713-1726 no snapshot): "a slot fires when … its rule holds — the resource is at or below its threshold; for the Attack Spell, a target is in range";
  - `PHASE_4_SPEC.md` §12.2 (:1700): `thresholdPercent Int // CHECK 1..99`, lido como vida (ou mana, na Mana Potion). O Attack Spell não o lê;
  - `docs/DECISIONS.md` :1215-1224 (*Tactical action slots*, direção `LOCKED`): "a configured slot acts by its own rule or threshold"; :1227-1230 e :1235-1237 (PO-Q7 e a sincronização final: a ordem dos slots);
  - `packages/domain/src/contexts/content/regions.ts` :26-35 (`regionAdmits`): Rookgaard só admite Character sem vocação; `packages/domain/src/contexts/hunt/enter.ts` :92 (`assertRegionAdmits` no início da Hunt), o mesmo caminho do `hunt.start` do creator (`apps/api/src/game/world.controller.ts` :195);
  - `PHASE_4_R4_SLICE3DB_IMPLEMENTATION_NOTES.md` :49 (3d-β, D12/F2): a party aceita Healing Spell SELF e ALLY.
- **Referências (paráfrase):**
  - vBot 4.8 (S8, dentro do OTClientV8 `aacfe3f`, MIT) `vBot/AttackBot.lua` :1137-1139, :1199-1205, :1214-1232: cada entrada de ataque tem uma mana % mínima; usa a primeira entrada habilitada que a cumpre. `vBot/HealBot.lua` :546-583 é um laço separado;
  - nExBot S1 `19632d41` (só conceito) `core/bot_core/attack_system.lua` :312-315 (feitiço único; :224-228 é o de área): `minMana`, uma mana **absoluta** mínima para o feitiço de ataque;
  - Canary S7 `f6b81a85`: o laboratório não achou regra de reserva de mana no servidor (`src/creatures/combat/spells.cpp`, leitura das checagens de lançamento; :830-854 é a aplicação de cooldown). INFERÊNCIA a partir da ausência: é escolha do jogador.
- **Revalidação:** entre `112a753f` e `ea111dbd` mudaram `hunt.ts`, `kit.ts`, `party-hunt.ts` e `party-targeting.ts` (3d-β, cura e suporte em party). Os resultados do EXP-04-2 são iguais no motor do main (128/128, `evidence/EXP-04-3/revalidate.json`).

## 4. O problema no GI atual
- **VERIFICADO (leitura):** o Attack Spell lança sempre que a mana paga o custo. Ele não reserva nada para o Healing Spell, que vem antes na ordem mas só dispara com vida ≤ limiar.
- **VERIFICADO no modelo (EXP-04-2, solo, feiticeiro e druida, nível 20, rato autorado, 600 ticks):**
  - as 20 Mana Potions acabam por volta do tick 260–275;
  - o ator passa ~250 dos 600 ticks com vida ≤ 50% e mana menor que o custo do Light Healing (20);
  - bebe 2,8 Health Potions e chega a 25% de vida.
- **Sob mais pressão (rato sintético ×2, nível 20):** o feiticeiro morre em 10 de 10 sementes com o GI de hoje.
- **Party com cura (EXP-04-3, motor do main):** com o rato ×3, a party feiticeiro + druida tem alguém caído em 10 de 10 corridas; feiticeiro, druida, monge e feiticeiro, em 6 de 10.
- **Exposição hoje: nenhuma em jogo** (VERIFICADO no snapshot):
  - o único mapa de Hunt, os esgotos, fica em Rookgaard, que só admite Character sem vocação, e o personagem sem vocação não tem feitiço de ataque;
  - nenhuma região com vocação tem Hunt no conteúdo;
  - a party não tem partida (T8 HOLD, `PARTY_START_UNAVAILABLE`).
- **INFERÊNCIA:** o comportamento aparece no primeiro conteúdo de Hunt com vocação e na primeira party jogável (fatia 5).

## 5. Solução proposta
- **Regra (para o PO):** o Attack Spell só lança se a mana **depois** do lançamento ficar ≥ um piso. O piso é por ator (por slot).
- **Formas medidas:**
  - `Rheal`: o piso é o custo do Healing Spell configurado;
  - `R30` e `R50`: 30% e 50% da mana máxima;
  - `R0`: o GI de hoje.
- **Implementação (para o Diretor), se aprovada:**
  - uma condição a mais em `castAttack`, logo depois de `castable`. O patch do laboratório tem ~6 linhas (`experiments/EXP-04-2/make.py`);
  - o piso vem da configuração do slot. O `thresholdPercent` do slot hoje é `CHECK 1..99` e significa "vida ≤". Reusá-lo como "mana depois ≥" muda a semântica do campo. Um campo novo, ou o valor 0 permitido para "sem piso", é escolha técnica depois da decisão do PO.

## 6. Alternativas consideradas
- **Não fazer nada (R0):** mais dano. Em pressão alta, o ator fica sem mana para curar.
- **O que já existe no GI: desligar o slot de Attack Spell (`enabled`) ou mudar os limiares de cura e de Mana Potion.** Não basta: desligar é tudo ou nada (sem ataque mágico nenhum), e mudar os limiares não guarda mana, porque o ataque gasta o que houver e as poções de mana acabam do mesmo jeito.
- **`Rheal`:** é a menor reserva útil. Efeito pequeno: ±2% de mortes e quase as mesmas quedas; corta o tempo em perigo só no rato autorado.
- **Piso em % fixo (R30, R50):** medido abaixo. Troca dano por segurança.
- **Regra do vBot, "mana atual ≥ X%":** difere de "mana depois ≥ X%" em um custo de feitiço. Não foi medida à parte.
- **Mudar a ordem dos slots:** rejeitada. A ordem "survival first" (PO-Q7) já põe a cura antes do ataque. O problema é a mana, não a ordem (F-04-08, KEEP).
- **Janela de vida do alvo (vBot) contra excesso de dano:** é outra pergunta (R-04-6, REQUIRES_EXPERIMENT).

## 7. Evidência experimental
- **EXP-05-1** (R&D-05, com cura e suporte), `evidence/EXP-05-1/`: ver a seção "Interação com cura e suporte — R&D-05" abaixo (braços `thr*-R*` no solo e `res-heal`/`res-30` na party).
- **EXP-04-2** (solo e party sem cura), `evidence/EXP-04-2/` (sha256 em `HASHES.txt`): `metrics.jsonl` (840 corridas), `solo-summary.tsv`, `metrics-summary.tsv`, `equiv.json`:
  - flags desligadas = motor base em 48/48;
  - reserva ligada diverge em 48/48 (controle negativo);
  - partição k=1 = k=50 em 48/48.
- **EXP-04-3** (party com cura, motor do main `ea111dbd`), `evidence/EXP-04-3/`: `metrics.jsonl` (300 corridas de 600 ticks), `metrics-summary.tsv`, `equiv.json` (sem cura = harness do EXP-04-2 em 48/48; partição k=1 = k=50 em 48/48, das quais 12 exercitam cura e reserva juntas), `revalidate.json`.
- **Sintético:** os ratos ×2 e ×3 (dano máximo ×2 e ×3). O perfil é o do fixture (clava 30, armadura 4) com vida e mana da vocação; nível mágico inicial.

## 8. Benefícios esperados (medidos no modelo)
**Solo, feiticeiro, nível 20** (o druida dá as mesmas mortes dentro de ±2%):

| Rato | Política | Mortes | Morreu | Ticks em perigo sem mana | Health Potions |
|---|---|---|---|---|---|
| autorado | R0 → R30 → R50 | 199,8 → 188,9 (−5%) → 146,5 (−27%) | 0/10 em todas | 250 → 20 → 0 | 2,8 → 0,1 → 0 |
| ×2 | R0 → R30 → R50 | 145,9 → 153,8 → 147,4 | **10/10** → 10/10 → **0/10** | 176 → 198 → 132 | 10 → 10 → 8,1 |

- Monge: o Swift Jab custa 3 de mana; no ×2 nível 20, R0 morre em 3/10, R30 e R50 em 0/10 (−4% e −10% de mortes).
- No ×3, todos morrem em todas as políticas.

**Party com cura própria (Light Healing SELF), nível 20, 600 ticks:**

| Party / rato | R0 → R30 → R50: mortes | Corridas com alguém caído |
|---|---|---|
| feiticeiro + druida / autorado | 335,9 → 284,3 (−15%) → 255,9 (−24%) | 0 em todas |
| feiticeiro + druida / ×3 | 290,6 → 296,0 (+2%) → 245,9 (−15%) | **10/10** → 8/10 → **0/10** |
| 4 membros / autorado | 422,5 → 356,6 (−16%) → 316,2 (−25%) | 0 em todas |
| 4 membros / ×3 | 394,6 → 366,8 (−7%) → 315,3 (−20%) | **6/10** → 1/10 → **0/10** |

- **Sem cura na party**, a reserva só custa dano (−26% a −33%).
- **Custo não medido:** mortes por hora mudam XP, loot e supply. O balanceamento é do PO.

## 9. Complexidade computacional
Uma comparação inteira a mais por tentativa de Attack Spell. Nenhuma busca, nenhum sorteio.

## 10. Compatibilidade com regras LOCKED
- **Direção `LOCKED` "Tactical action slots"** (`DECISIONS.md` :1215-1224): "a configured slot acts by its own rule or threshold". Um piso de mana é uma regra do próprio slot; pela leitura do laboratório, cabe na letra.
- **Mas muda a regra do Attack Spell** do §12.3 (SD-10) da especificação aprovada pelo PO: hoje "a target is in range". (O PO-Q7 fixa a **ordem** dos slots, que não muda.) ⇒ **PRODUCT_DECISION_REQUIRED.**
- A ordem dos slots não muda. As fórmulas `LOCKED` não mudam.

## 11. Determinismo e RNG
- Nenhum sorteio novo. Quando o piso segura o feitiço, o sorteio do dano não acontece, como hoje quando falta mana.
- Partição verificada: k=1 = k=50 com a reserva ligada (solo e party, com e sem cura).
- **Não exata:** muda o resultado de qualquer corrida com Attack Spell.

## 12. Risco de regressão solo e party
- **Solo:** muda os goldens com Attack Spell (os casos do R2 com kit). O piso padrão "sem piso" deixaria tudo igual; é escolha técnica.
- **Party:** muda os casos com kit (3d-α e 3d-β).
- Nenhuma corrida armazenada usa Attack Spell hoje (INFERÊNCIA: só Rookgaard tem Hunt, sem vocação).

## 13. Licença
- O conceito é parafraseado do vBot (mana % mínima por entrada; MIT) e do nExBot (mana absoluta mínima; só conceito).
- Nada copiado. O patch do laboratório é próprio.

## 14. Sistemas afetados e dependências
- `hunt.ts` (`castAttack`), a configuração do slot (`CharacterActionSlot`, domínio do plano da Hunt, API e painel de slots).
- **Sem dependência** de outra RIP.
- Relação com o R5: o R5 traz os valores das políticas de tática; a semântica do slot pode entrar ali.

## 15. Fase ou fatia recomendada
- **Decisão:** antes do primeiro conteúdo de Hunt com vocação, ou antes da fatia 5, o que vier primeiro.
- **Implementação, se aprovada:** na fatia que o Diretor indicar. O laboratório sugere o R5, que já mexe nos valores de tática.

## 16. Critérios de aceite
- Com o piso configurado, o Attack Spell não lança se a mana depois ficar abaixo do piso, e lança quando fica igual ou acima.
- Sem piso configurado, o resultado é byte a byte igual ao de hoje.
- Partição k=1 = k=n com o piso ligado.

## 17. Testes exigidos
- **Positivo:** com mana logo acima do piso mais o custo, o feitiço lança; logo abaixo, não lança e não sorteia.
- **Negativo:** sem piso, os goldens do R2 e da 3d-α/3d-β não mudam.
- **Party:** um ator com piso não lança, e o seu Healing Spell lança no tick seguinte com a mana guardada.
- **Partição:** k=1 contra k=n.

## 18. Decisões de PO necessárias
1. **O Attack Spell deve guardar mana?**
   - A: não (o GI de hoje);
   - B: sim, com piso configurável por slot pelo jogador;
   - C: sim, com um piso fixo do jogo.
   - **Recomendação do laboratório: B**, como no vBot e no nExBot. O jogador escolhe a troca entre dano e segurança.
2. **Se B ou C, o padrão:**
   - sem piso (o comportamento de hoje);
   - o custo do Healing Spell (`Rheal`, efeito pequeno);
   - 30% (R30: −4% a −6% de mortes no solo e −5% a −16% na party com cura; bem menos tempo em perigo).
   - **Recomendação: sem piso por padrão**, para não mudar o comportamento de quem não configura.

### Decisão do PO — 2026-12-03 15:30 UTC (mensagem `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`)
> "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS"
>
> "RIP-0014: Configurable offensive mana reserve. Default 0%."

E, para as três RIPs: "Update the research implementation index and validate the combined behavior during R&D-06. Preserve deterministic execution and existing action ordering. Evaluate solo and party survival, damage efficiency and resource consumption. Continue R&D-06 as authorized. No production modifications."
- **Leitura do laboratório (transcrição, não decisão):** pergunta 1 → **B** (piso configurável pelo jogador); pergunta 2 → **sem piso por padrão** (0%). O texto do PO diz "offensive mana reserve" e "Default 0%": o piso é percentual da mana máxima, como o R30 medido; o piso pelo custo da cura (`Rheal`) não foi escolhido como forma.
- **Status:** `PENDING_DIRECTOR_APPROVAL` (mantido). `APPROVED` exige também a aprovação técnica do Diretor (protocolo §4); a mensagem não a traz.

### Decisão do Diretor — 2026-12-03 19:22 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`)
> "Director accepts the reported R&D-06 research results and independent HIGH READY verdict."
>
> "RIP-0014 and RIP-0016 receive technical approval. RIP-0015 remains conditional on the pending PO decisions. Maximum mana must be greater than or equal to the healing spell cost."

- **Leitura do laboratório (transcrição):** Com a decisão de produto do PO de 15:30 (B, padrão 0%) e a aprovação técnica do Diretor, as duas condições do protocolo §4 estão cumpridas: **`APPROVED`**. Não é `SCHEDULED` (nenhuma fatia, issue ou assignment no GI).

## 19. Complexidade de implementação
- **S** no motor (uma condição).
- **S–M** no resto, se o piso for configurável: campo do slot, validação, API e painel.
- **Necessidade:** o tempo sem mana para curar foi medido (~40% dos ticks no solo com rato autorado) e as quedas no modelo; a exposição em jogo é futura.

## 20. Resultado da revisão independente
R&D-04 Review HIGH, rodada 1 (2026-12-03 ~00:58 UTC): **CHANGES_REQUIRED** para a entrega; nesta RIP, MINOR 6, 9, 10 (grupo 3), 11, 12 e NITs (fontes, campo 10, campo 13, campo 18). Corrigidos na revisão 2. Re-verificação HIGH (rodada 2, 2026-12-03 ~01:09 UTC): **READY**, sem BLOCKER nem MAJOR; 3 MINOR residuais e NITs corrigidos às 01:12 UTC. NECESSARY_CODE: PASS.

### Decisão do Diretor (2026-12-03 02:31 UTC, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`, transcrição literal)
> RIP-0014 awaits PO approval. Research its interaction with healing and support without assuming approval.

Leitura do laboratório: a RIP aguarda a decisão de produto do PO (campo 18). O texto não diz que o Diretor validou a parte técnica, que é a condição do protocolo §4 para `PENDING_PO_APPROVAL`; na dúvida, o status fica `PENDING_DIRECTOR_APPROVAL`. O R&D-05 estuda a interação com cura e suporte sem supor aprovação.

**R&D-06 (validação combinada):** Review HIGH independente (somente leitura), rodada 1 às ~16:32 UTC: CHANGES_REQUIRED (MAJOR-1: "(a) nunca vence" era falso no limite do ruído; 7 MINOR: nível 9 extrapolado, faixa de dano do piso, rótulos do §5.4, campos 5/9/16 da RIP-0015, citação literal do nExBot, eficiência de dano no solo, roteamento eligibility × necessary; NITs). Corrigido. Rodada 2 às ~16:34 UTC: **READY**; 1 MINOR e 3 NITs residuais corrigidos às 16:35. NECESSARY_CODE: PASS.

## Interação com cura e suporte — R&D-05 (2026-12-03 03:03 UTC; status inalterado)
Pedida pelo Diretor às 02:31 UTC sem supor aprovação. EXP-05-1 no motor do main `ea111dbd` (`evidence/EXP-05-1/`, `studies/RD-05_HEALING.md` §5.4 e §6.6). Pisos: `heal` = custo do Healing Spell do próprio ator; `30` = 30% da mana máxima. "Abates" = criaturas mortas (o que o R&D-04 chamou de "mortes").
- **Magic Level decide o sinal.** O fixture começa em ML 0; o laboratório também rodou um ML ilustrativo (druida e feiticeiro 15, paladino 8, knight 4), que **não é dado do GI**.
- **Solo, ML ilustrativo, cura a 50%** (feiticeiro e druida): ×2, sem piso 20/20 mortes do personagem; piso 30% **0/20**, abates +3% a +4%; no rato, −11% a −12% de abates. ×3: todos morrem, mas vivem 18% mais. Piso `heal`: quase nada (×2, 16–19/20 mortes).
- **Party com Knight, druida de `heal-friend` (ALLY) e feiticeiro (KDS), ML ilustrativo:** piso 30% leva ×6 de 10 para **2** corridas com alguém caído (abates −6%) e ×8 de 15 para **5** wipes (abates +3%). No ×5 nada muda e custa 7% de abates. Com dois druidas de `heal-friend` (KDDS) ×8: 11 → 3 corridas com caído. Sem cura de aliado (KDsS) ×6: 4 → 0 wipes.
- **Piso `heal` na party:** no druida de `heal-friend` o piso é 120 de mana; efeito pequeno ou pior (KDS ×6: 0 → 3 wipes).
- **Com ML 0 o piso piora a party KDS** (nas outras composições o resultado é misto: KDDS ×3 com `res-30`, 9 → 2 corridas com caído; KDDS ×5, 4 → 6 wipes): KDS ×4, wipes 1 → 4 (30%) e 6 (`heal`), abates −10% a −13%. A mana guardada vira `heal-friend` de 7–9 de vida.
- **Suporte:** o piso não se aplica ao Support Spell (Exeta Res). Um piso análogo antes do taunt (`supportReserve`) deu resultado misto (R&D-05 §6.5) e não é proposto.
- **Leitura do laboratório para o campo 18 (não é decisão):** a evidência nova reforça a opção **B** (piso configurável, sem piso por padrão): o melhor piso depende da cura disponível e da composição, e nenhum valor fixo ganhou em todos os cenários.

## Validação combinada — R&D-06 (EXP-06-1, 2026-12-03; status inalterado)
Pedido do PO às 15:30 ("validate the combined behavior during R&D-06"). Piso = % da mana máxima, por ator (`reserveBy`) ou para todos (`reserve`); detalhe em `studies/RD-06_PARTY.md` §4.5, §5.4, §7; `evidence/EXP-06-1/`.
- **Padrão 0% = motor de hoje** em 120/120 cenários (solo e party; V). Quem não configura não muda nada.
- **Piso 30%, solo (ML ilustrativo):** ×2 nível 20 20/20 → 0/20 mortes (abates +4% a +5%); nível 8 +20% a +24% de tempo vivo; rato −11% a −12% de abates e −38% de Mana Potions.
- **Piso 30%, party:** nível 18 wipes −16% a −18%, abates −3% a −6%; dano −5% a −10% (níveis 18 e 20); Mana Potions −5% a −10%.
- **Junto da RIP-0015 C:** no nível 20 as duas somam (wipes 87 → 52 com ML 0; 98 → 69 com ML ilustrativo).
- **Por papel:** piso só no feiticeiro ou só no druida de `heal-friend` não vence em todos os cenários; configuração por ator (decisão B) sem padrão por papel (R-06-4).
- **Determinismo e ordem:** partição k ∈ {1, 5, 30} igual; 0 violações da ordem PO-Q7 (V). Critério de teste proposto em R-06-10.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 00:46 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-04-06 |
| 2026-12-03 00:46 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-04-2 e EXP-04-3 |
| 2026-12-03 01:06 | `EXPERIMENTALLY_VALIDATED` (mantido; revisão 2) | Laboratório | Correções da Review HIGH |
| 2026-12-03 01:12 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `R&D-04_REVIEW_READY`; Review HIGH READY na rodada 2 |
| 2026-12-03 02:31 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Diretor (transcrito pelo laboratório) | "RIP-0014 awaits PO approval. Research its interaction with healing and support without assuming approval."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC` |
| 2026-12-03 03:03 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | R&D-05: interação com cura e suporte medida (EXP-05-1); nenhuma mudança de status |
| 2026-12-03 03:21 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Seção R&D-05 revisada pela Review HIGH (READY na rodada 2); entrega `R&D-05_REVIEW_READY` |
| 2026-12-03 15:30 | `PENDING_DIRECTOR_APPROVAL` (mantido; decisão de produto registrada) | PO (transcrito pelo laboratório) | "RIP-0014: Configurable offensive mana reserve. Default 0%."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP` |
| 2026-12-03 16:23 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | R&D-06: validação combinada (EXP-06-1)|
| 2026-12-03 16:35 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Review HIGH READY (rodada 2); entrega `R&D-06_REVIEW_READY` |
| 2026-12-03 19:22 | `APPROVED` (técnica do Diretor + produto do PO 15:30) | Diretor (via mensagem do PO, transcrito pelo laboratório) | "RIP-0014 and RIP-0016 receive technical approval. RIP-0015 remains conditional on the pending PO decisions. Maximum mana must be greater than or equal to the healing spell cost."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58` |
