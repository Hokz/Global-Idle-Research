# RESEARCH_IMPLEMENTATION_INDEX — Research Implementation Proposals (RIP)

**Fonte da verdade do status das RIPs.**
- Regras: `HANDOFF_PROTOCOL.md`. Procedimento: `handoff/SKILL.md`. Modelo: `handoff/RIP_TEMPLATE.md`.
- **Nenhuma RIP autoriza mudança no Global Idle.**
- `APPROVED`, `SCHEDULED`, `IMPLEMENTED`, `VERIFIED`, `DEFERRED` e `REJECTED` só com a autorização (de fonte aceita) e a evidência que o protocolo (§4) exige.

**Baseline do GI:** pesquisa no snapshot `112a753f`. Revalidação em `main` = `d4c82a46` (2026-12-02 ~21:00 UTC).
- Entre os dois, só documentação mudou: `AGENTS.md`, `docs/DECISIONS.md`, `docs/DESIGN_INDEX.md`, `docs/MASTER_DEVELOPMENT_ROADMAP.md`, `docs/OPEN_QUESTIONS.md`, `docs/PROJECT_STATE.json` e uma tabela de ponteiros em `PHASE_4_R4_DESIGN_PROPOSAL.md`. Nenhum arquivo de código citado mudou.
- **O main avançou para `ea111dbd` (2026-12-03 00:11 UTC, PR #141, fatia 3d-β):** mudaram `hunt.ts`, `kit.ts`, `party-hunt.ts`, `party-targeting.ts`, testes de party e documentação. A party passa a aceitar Healing Spell (SELF e ALLY) e Exeta Res; `ASSIST_FRONTLINE` foi adiado ao R5 (opção A, notas da 3d-β §7). O movimento não mudou: o EXP-04-3 dá o mesmo sha do snapshot nos cenários do R&D-04. RIP-0012 e RIP-0014 estão revalidadas em `ea111dbd`. As RIP-0001 (`ASSIST_FRONTLINE`) e RIP-0002 (menor vida) tocavam arquivos que mudaram: **revalidadas em `ea111dbd` no R&D-05** (2026-12-03 ~02:42–02:46 UTC; nenhuma semântica citada mudou; a RIP-0001 registra a leitura aberta da 3d-β §7 e mede as duas leituras). As demais citam arquivos que não mudaram ou só linhas que se deslocaram.
- `PROJECT_STATE.json` (lido em `d4c82a46`; o arquivo não mudou em `ea111dbd` e ainda diz que a 3d-β é a próxima fatia, embora ela já esteja no main): R4 em andamento até a 3d-α; **3d-β é a próxima fatia elegível** (só com GO do Diretor), depois 4 e 5. T8 em HOLD.
- **Portão antes da fatia 5 (Validar D-4, notas do 3d-α :591-597; `OPEN_QUESTIONS.md` :734):** perfilar a variante de troca de alvo de 1000 ms com `--cpu-prof`, aplicar as otimizações sem semântica da C10 ("an occupancy snapshot per beat, or a memo of a unit's failed plan within one beat") e medir de novo. RIP-0003, RIP-0005 e RIP-0010 eram candidatas. **O EXP-02-2 (21:41 UTC; revisão 2 às 22:18) responde, no cenário do laboratório, que **não reproduz o D13** (pico no offset 0, não no 90):** só a RIP-0003 reduz o tempo em todas as janelas; a 0005 (i) tem teto ≤ 11%; a 0010 por beat não foi medida. A escolha depende do perfil do GI no offset 90 ([resultado](studies/EXP-02-2_RESULT.md)).

**Os shas de evidência:** `ba21c2ef…` (R&D-02) é o sha256 do `JSON.stringify` compacto do recorte determinístico; o arquivo em disco tem outro sha (`evidence/RD-02/EXP-02-1_hashes.txt`). `76dd22ae…` (R&D-01) é o sha256 do próprio arquivo.

## Índice (em ordem de entrega, protocolo §6)

Entregues em `HANDOFF_PROTOCOL_READY` (2026-12-02 21:14 UTC). **Decisões do Diretor e do PO em 2026-12-02 21:27 UTC** (mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`), registradas em cada RIP:

| RIP | Status agora | Decisão |
|---|---|---|
| RIP-0001 | `PENDING_DIRECTOR_APPROVAL` | **PO:** alvo do Frontline no mesmo tick; Frontline caído → `FIRST_IN_REACH`. **Diretor:** implementação em R5, pendente de validação técnica. Validação do laboratório entregue: viável e determinística. **Revalidada em `ea111dbd` (R&D-05):** a 3d-β adiou a política ao R5 e deixa aberta a leitura de "same-tick" — (1) escolha do slot 0 no S2 ou (2) reavaliar a política do Frontline na vez do seguidor; divergem em 16 de 636.938 (ML 0) e 6 de 726.367 (ML ilustrativo) escolhas. Recomendação técnica ao **Diretor**: (2). Corrigida a validação de 21:40, que misturava as duas. |
| RIP-0002 | `PENDING_DIRECTOR_APPROVAL` | **PO:** HP **percentual** restante (contra a recomendação fraca do laboratório). Validação do laboratório entregue: viável com comparação inteira. **Revalidada em `ea111dbd` (R&D-05):** nada citado mudou; `lowestHealthAlly` (`kit.ts:449`) é precedente da comparação percentual inteira; fonte do HP máximo da criatura corrigida para `CreatureStats.maxHealth` (`hunt.ts:77`). |
| RIP-0003 | `PENDING_DIRECTOR_APPROVAL` | **Diretor:** manter o heap experimental no laboratório. **EXP-02-2:** única que reduz todas as janelas (`heap-module`: −11% a −46%; exata na party e no solo). O `hcache` não ajuda no offset 90. Necessidade condicionada ao perfil do GI no offset 90. |
| RIP-0005 | `PENDING_DIRECTOR_APPROVAL` (i); (ii) `DEFERRED` | **Diretor:** "Defer cross-beat caching." **EXP-02-2:** a (i) tem teto ≤ 11% do `stepToward`; recomendação: não fazer no D-4. |
| RIP-0006 | `DEFERRED` | **PO:** "DEFERRED. Preserve current line-of-sight behavior." Mantido em 2026-12-03 00:17: "RIP-0006: remains DEFERRED." (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a`) |
| RIP-0007 | `APPROVED` (escopo ajustado) | **Diretor:** registrar o teto de 4096 expansões separado das dimensões máximas de mapa. |
| RIP-0008 | `APPROVED` | **Diretor:** correção de documentação aceita. |
| RIP-0009 | `APPROVED` | **Diretor:** modelo de movimento versionado para mudanças não exatas. |
| RIP-0004, RIP-0010 | `PENDING_DIRECTOR_APPROVAL` | Sem decisão. **EXP-02-2:** o `Set` por chamada é exato mas 0–22% mais lento; o índice por beat da RIP-0010 não foi medido (sem conclusão). |
| RIP-0011 | `PENDING_DIRECTOR_APPROVAL` (entrega R&D-03, 2026-12-02 22:24 UTC) | Aguarda o Diretor. O EXP-04-1 confirma que continua necessária: no beco, a forma decidida da RIP-0012 não muda nada. **Diretor** (02:31): "RIP-0011 remains required." Status mantido. |
| RIP-0012 | `PENDING_DIRECTOR_APPROVAL` — decisões de produto do PO registradas | **PO** (2026-12-03 00:17, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a`): opção C (ENGAGE_IF_IDLE + HOLD_WHEN_ENGAGED); raio 4 Chebyshev; destino = criatura alcançável mais próxima pela ordem determinística do planejador; alvo de ataque independente; trilha e reagrupar fora de combate. Falta a aprovação técnica do **Diretor** (custo no D-4). Validação de custo, reagrupar e corredor feita no R&D-04 (EXP-04-1): sem trava nova; reagrupar em mediana 0–4 ticks; custo 1,1–1,9× o P0 com o heap na corrida inteira (ruído de até ~30%), mas o pico do offset 0 fica em 2,7–3,7×. **Diretor** (2026-12-03 02:31): "retain option C, radius 4. Prefer bounded deterministic planning with the exact heap candidate. Final implementation requires actual GI D-4 profiling and passing performance results." Status mantido até o perfil D-4 do GI. |
| RIP-0013 | `DEFERRED` | **PO** (2026-12-03 00:17, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a`): "RIP-0013: DEFERRED." |
| RIP-0014 | **`APPROVED`** (2026-12-03 19:22 UTC; não `SCHEDULED`) | **PO** (2026-12-03 15:30 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`): "Configurable offensive mana reserve. Default 0%." (opção B, sem piso por padrão). **Validado no R&D-06 (EXP-06-1):** padrão 0% = motor (120/120); piso 30% salva vocações mágicas sob pressão e soma com a RIP-0015 na party nível 20 (wipes −30% a −40%); configuração por ator, sem padrão por papel. **Diretor** (19:22, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`): "RIP-0014 and RIP-0016 receive technical approval." |
| RIP-0015 | **`APPROVED`** (2026-12-03 21:10 UTC; não `SCHEDULED`) | **PO** (15:30, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`): opção C. **PO** (21:10, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXNx5WpzB6asLV5EEi73PvtH`): "RIP-0015 APPROVED"; pergunta 3 → só SELF_HEAL; pergunta 4 → beber quando a regeneração levaria mais de 20 s, padrão 20 s **ajustável pelo jogador**; mana máxima ≥ custo da cura. **Diretor:** elegibilidade (19:22) e aprovação técnica (transmitida pelo PO às 21:10: "RIP-0014, RIP-0015 e RIP-0016 possuem aprovação técnica do Director"). |
| RIP-0016 | **`APPROVED`** (2026-12-03 19:22 UTC; não `SCHEDULED`; falta o PR de docs) | **PO** (2026-12-03 15:30 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`): "Ally healing triggers when HP is equal to or below the configured threshold." Falta o **Diretor** alinhar o texto (PR só de docs). R&D-06: nenhum comportamento muda; igualdade exata em 1,5% das curas próprias e 0 de aliado nos limiares medidos. **Diretor** (19:22): aprovação técnica. |
| RIP-0017 | **`APPROVED`** (2026-12-03 23:38 UTC; não `SCHEDULED`) | **Diretor** (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy`): "technical approval for deterministic regression coverage in R4/R5". **PO**: "approves optional party formation recommendations in the UI" — sem imposição, seleção manual preservada, sem rearranjo automático, sem bônus/penalidade de formação; **validar** com outras criaturas, níveis, vocações e ML (pendência de pesquisa, REQUIRES_EXPERIMENT até haver conteúdo). |

`APPROVED` não é `SCHEDULED`: nenhuma delas tem issue ou assignment no GI.

Tabela original da entrega:

| # | RIP | Título | Origem | Prio | Grupo §6 | Fatia recomendada | Quem decide / o que falta |
|---|---|---|---|---|---|---|---|
| 1 | [RIP-0001](handoff/RIP-0001-assist-frontline-definicao.md) | Definir o "alvo atual do Frontline" em `ASSIST_FRONTLINE` | F-01-03, R-01-1 | P1 | 1 | **Decisão antes do GO da 3d-β** (C11); implementação em R5 ou na 3d-β | **Diretor** (validação técnica), depois **PO**: (a) mesmo tick ou (b) tick anterior — recomendada (a); Slot 1 caído: `FIRST_IN_REACH` ou alvo do líder temporário — recomendado `FIRST_IN_REACH` |
| 2 | [RIP-0002](handoff/RIP-0002-lowest-health-absoluto-ou-percentual.md) | `LOWEST_HEALTH_IN_REACH`: HP absoluto ou percentual | F-01-04, R-01-2 | P1 | 1 | Decisão junto da RIP-0001; implementação em R5 | **Diretor**, depois **PO**: absoluto ou percentual — recomendação fraca: absoluto (texto literal de §11.5/TAC12) |
| 3 | [RIP-0009](handoff/RIP-0009-processo-mudancas-de-movimento.md) | Estender ao movimento a regra de modelo versionado | F-02-15, R-02-8 | P1 | 1 | Documentação antes da fatia 5 | **Diretor**: aceitar a regra e indicar o documento dono |
| 4 | [RIP-0003](handoff/RIP-0003-heap-mesma-ordem.md) | Heap com a mesma ordem total no `stepToward` | F-02-05, F-02-06, F-02-17; R-02-2 | P2 | 1 (D-4) | Antes da fatia 5, se o perfil do GI no offset 90 apontar o `stepToward` | **Diretor.** Aberto: **ESCALATE_PRINCIPAL** (onde mora o rascunho) → Validar em modo DECISION |
| 5 | [RIP-0005](handoff/RIP-0005-memoria-de-falha.md) | Memória de falha do planejador: (i) a da C10, dentro do beat; (ii) entre beats | F-02-08, R-02-4 | P2 | 1 (D-4) | (i) não recomendada pelo EXP-02-2; (ii) adiada | **Diretor** |
| 6 | [RIP-0010](handoff/RIP-0010-indice-de-ocupacao-por-beat.md) | Índice de ocupação construído uma vez por beat | F-02-16, R-02-9 | P3 | 1 (D-4) | Sem conclusão: a versão por beat não foi medida | **Diretor** |
| 7 | [RIP-0008](handoff/RIP-0008-corrigir-nota-ocupacao-source-map-3-5.md) | Corrigir a nota de ocupação do source map 3.5 | F-02-01 (corrige F-00-04) | P3 | 2 | Próxima correção de documentação | **Diretor** (documento de fase VERIFIED) |
| 8 | [RIP-0007](handoff/RIP-0007-registrar-limite-de-mapa.md) | Registrar o limite de tamanho de mapa (teto de 4096) | F-02-09, R-02-6 | P3 | 2 | Documentação; antes do primeiro mapa grande | **Diretor**: qual é o documento dono |
| 9 | [RIP-0004](handoff/RIP-0004-guarda-estatica.md) | Guarda estática exata | F-02-07, R-02-3 | P3 | 2 | Junto da RIP-0003 | **Diretor**; caso raro nos mapas reais |
| 10 | [RIP-0006](handoff/RIP-0006-linha-de-visao-simetrica.md) | Linha de visão simétrica antes de alcance > 1 | F-01-09, F-02-11, F-02-12; R-01-5, R-02-5 | P3 | 4 | **Nenhuma fatia no roadmap**; só se o PO aprovar posicionamento à distância | **Diretor**: o laboratório recomenda `DEFERRED` |

## R&D-03 — novas RIPs (`PENDING_DIRECTOR_APPROVAL` desde a entrega `R&D-03_REVIEW_READY`, 2026-12-02 22:24 UTC)

| # | RIP | Título | Origem | Prio | Grupo §6 | Fatia recomendada | Quem decide / o que falta |
|---|---|---|---|---|---|---|---|
| 11 | [RIP-0011](handoff/RIP-0011-guarda-trava-de-assento.md) | Guardar contra a trava de assento (líder cercado pelos seguidores) | F-03-02, R-03-2 | P1 | 1 | (i) estender o m11 antes do primeiro mapa *party-capable* ou da fatia 5; (ii) alternativa não medida | **Diretor** (técnica); nenhuma decisão de PO |
| 12 | [RIP-0012](handoff/RIP-0012-seguidor-ocioso-engaja.md) | Movimento dos seguidores em combate: o ocioso engaja | F-03-01, F-03-03, F-03-04, F-03-09; R-03-1, R-03-3 | P1 | 1 | Decisão antes da fatia 5, com o exemplo D7; implementação só com desenho de custo que passe no D-4 | ~~PO~~ decidido 2026-12-03 00:17: C, R = 4, criatura mais próxima; falta o **Diretor** (custo) |
| 13 | [RIP-0013](handoff/RIP-0013-alcance-a-distancia.md) | Alcance à distância com linha de visão | F-03-05, R-03-4 | P2 | 3 | Nenhuma fatia no roadmap | `DEFERRED` pelo PO (2026-12-03 00:17) |

**Não viraram RIP (R&D-03):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-03-06 (retirada não mensurável) | REQUIRES_EXPERIMENT | Sem benefício medível no conteúdo atual (0 caídos) | Laboratório, quando houver criatura que ameace |
| F-03-08 / R-03-6 (votação de intenções, dança, `rePosition`) | KEEP | Recomendação de não adotar | — |

**Executada (autorizada em 21:27, concluída em 21:41 UTC):** EXP-02-2, perfil `--cpu-prof` da variante de 1000 ms no snapshot local do GI (somente leitura), para indicar qual das RIP-0003, RIP-0005 e RIP-0010 ataca o custo real do D-4. Resultado em `studies/EXP-02-2_RESULT.md` (revisão 2: condicionado ao perfil do GI no offset 90).

## R&D-04 — nova RIP e atualização (entrega `R&D-04_REVIEW_READY`, 2026-12-03 01:12 UTC)

| # | RIP | Título | Origem | Prio | Grupo §6 | Fatia recomendada | Quem decide / o que falta |
|---|---|---|---|---|---|---|---|
| 14 | [RIP-0014](handoff/RIP-0014-reserva-de-mana-no-ataque.md) | Reservar mana para a cura antes de lançar o Attack Spell | F-04-06, F-04-07; R-04-4 | P2 | 3 | Decisão antes do primeiro conteúdo de Hunt com vocação ou da fatia 5; implementação sugerida no R5 | **PO** (semântica do slot, §12.3 / SD-10), depois **Diretor** |
| 12 | [RIP-0012](handoff/RIP-0012-seguidor-ocioso-engaja.md) (atualizada) | Campos 3, 7, 8, 9 e 16 com o EXP-04-1 | F-04-01..05; R-04-1..3 | P1 | 1 | — | **Diretor**: desenho de custo (heap + teto de 128 nós na busca do ocioso; falta o custo do líder) e o critério de reagrupar (N ≈ 12 ticks ou engajar, com party ≤ 3; teto de 8 tiles com party 4) |

**Não viraram RIP (R&D-04):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-04-08 / R-04-5 (ordem dos slots) | KEEP | A ordem "survival first" fica | — |
| F-04-09 / R-04-6 (excesso de dano) | REQUIRES_EXPERIMENT | Só um tipo de criatura; sem como avaliar uma regra | Laboratório, com mais criaturas |
| F-04-10 / R-04-7 (alcance dos strikes) | KEEP | Coberto pela leitura 1 do R2 e pela RIP-0006 (`DEFERRED`) | — |
| F-04-11 (revalidação 3d-β) | KEEP | Registro | — |

## R&D-05 — novas RIPs e atualizações (entrega `R&D-05_REVIEW_READY`, 2026-12-03 03:21 UTC)

| # | RIP | Título | Origem | Prio | Grupo §6 | Fatia recomendada | Quem decide / o que falta |
|---|---|---|---|---|---|---|---|
| 15 | [RIP-0015](handoff/RIP-0015-faixa-morta-da-mana-potion.md) | Fechar a faixa morta da Mana Potion (limiar abaixo do custo da cura) | F-05-03, F-05-04; R-05-1 | P2 | 3 | Decisão antes do primeiro conteúdo de Hunt com vocação; implementação com a próxima mudança nos slots (R5) | **PO** (A/B/C e se C cabe em "its own rule"), depois **Diretor** |
| 16 | [RIP-0016](handoff/RIP-0016-cura-de-aliado-at-or-below.md) | Registrar "at or below" no texto da regra de cura de aliado | F-05-09; R-05-9 | P3 | 2 | Qualquer PR de documentação do Diretor | **PO** (texto `LOCKED`), depois **Diretor** |
| 14 | [RIP-0014](handoff/RIP-0014-reserva-de-mana-no-ataque.md) (atualizada) | Interação com cura e suporte (campos 7 e 8) | F-05-12; R-05-5 | P2 | 3 | — | **PO** (sem mudança) |
| 1 | [RIP-0001](handoff/RIP-0001-assist-frontline-definicao.md) (revalidada) | Leitura de "same-tick" na 3d-β e medição | F-05-14; R-05-11 | P1 | 1 | R5 | **Diretor**: leitura (1) ou (2); recomendada (2) |
| 2 | [RIP-0002](handoff/RIP-0002-lowest-health-absoluto-ou-percentual.md) (revalidada) | Precedente `lowestHealthAlly`; fonte do HP máximo | F-05-14; R-05-11 | P1 | 1 | R5 | **Diretor** (técnica) |

**Não viraram RIP (R&D-05):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-05-01, F-05-02 / R-05-3 (um Healing Spell por ator) | KEEP | A ordem self × aliado quase não importa com uma cura por tick | — (reabrir com conteúdo mais duro) |
| F-05-05 / R-05-4 (Magic Level) | REQUIRES_EXPERIMENT | O sinal da cura de aliado inverte com o ML; falta um perfil de ML do GI | **Diretor** (R5/R6 fixa o perfil); laboratório refaz o EXP-05-1 |
| F-05-06, F-05-07 / R-05-2 (limiares) | KEEP (orientação) | O limiar do slot já é a prevenção de excesso | **Diretor/UX** |
| F-05-08 / R-05-8 (poção × feitiço) | KEEP (orientação) | A ordem PO-Q7 fica | **Diretor/UX** |
| F-05-10 / R-05-7 (coordenação) | KEEP | Cura dupla rara | — |
| F-05-11 / R-05-6 (Exeta Res) | KEEP | Reservar mana antes do taunt dá resultado misto | — |
| F-05-13 / R-05-10 (`wound-cleansing` antes do nível 13) | KEEP (UX) | Igual ao Canary; aviso de UI | **Diretor/UX** |

## R&D-06 — atualizações (validação combinada das RIP-0014/0015/0016; entrega `R&D-06_REVIEW_READY`, 2026-12-03 16:35 UTC)
Nenhuma RIP nova. Estudo `studies/RD-06_PARTY.md`; recomendações `recommendations/RD-06_RECOMMENDATIONS.md`; evidência `evidence/EXP-06-1/`.

| # | RIP | Mudança | Origem | Prio | Grupo §6 | Quem decide / o que falta |
|---|---|---|---|---|---|---|
| 15 | [RIP-0015](handoff/RIP-0015-faixa-morta-da-mana-potion.md) (atualizada) | Campos 16, 17 e 18 (pergunta 3 → (b); pergunta 4 nova); seção "Validação combinada — R&D-06" | F-06-01..07; R-06-1..3, R-06-10 | P2 | 3 | **PO**: perguntas 3 e 4. **Diretor**: aprovação técnica (elegibilidade, critérios de teste) |
| 14 | [RIP-0014](handoff/RIP-0014-reserva-de-mana-no-ataque.md) (atualizada) | Seção "Validação combinada — R&D-06" | F-06-01, F-06-06, F-06-08; R-06-4, R-06-5, R-06-10 | P2 | 3 | **Diretor**: aprovação técnica |
| 16 | [RIP-0016](handoff/RIP-0016-cura-de-aliado-at-or-below.md) (atualizada) | Seção "Validação combinada — R&D-06" (frequência da igualdade) | F-06-09; R-06-6 | P3 | 2 | **Diretor**: PR só de docs |

**Não viraram RIP (R&D-06):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-06-10 / R-06-7 (ordem de assento) | REQUIRES_EXPERIMENT | Efeito grande (wipes até 3× menores), mas o mecanismo (ordem no S5 × posição na trilha) não foi separado | **Diretor/R5**; laboratório mede quando autorizado |
| F-06-11 / R-06-8 (Mana Potion no aliado) | KEEP (não propor) | Resultado misto; toca custódia e ADR-021 (`LOCKED`) | — (o PO pode abrir o tema) |
| F-06-12 / R-06-9 (Shared Experience, revive) | KEEP | Decididos (PO-Q6; `DECISIONS.md:677`) | — |

## R&D-07 — IA de monstro e efeito da ordem da party (entrega `R&D-07_REVIEW_READY`, 2026-12-03 20:32 UTC)
**Uma RIP nova: RIP-0017** (R-07-3 + R-07-9). Os contratos da IA de monstro e da ordem da party estão decididos (PO-Q5 `LOCKED`; `OPEN_QUESTIONS.md` :225-229; SPEC §9.6) e ficam; a RIP só fixa a ordem em testes e leva ao PO a pergunta da orientação de assento. F-06-10 / R-06-7 está respondido em parte (F-07-02).

| Ordem | RIP | O que é | Achados | Prioridade | Grupo | Quem decide |
|---|---|---|---|---|---|---|
| 17 | [RIP-0017](handoff/RIP-0017-ordem-da-party-em-r4-r5.md) (nova) | Testes que fixam desempate e trilha em ordem de slot (R4/R5); pergunta 18.1 ao PO (orientação de assento; recomendação: não agora) | F-07-01..03; R-07-3, R-07-9 | P3 | 3 | **Diretor**: técnica (testes). **PO**: pergunta 18.1 |

**Não viraram RIP (R&D-07):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-07-07, F-07-10 / R-07-1 (contratos) | KEEP | Só confirmam o que existe | — |
| F-07-02 / R-07-2 (trilha × desempate) | KEEP (informação ao PO) | Separar os canais reduziria wipes no laboratório, mas muda contrato decidido | — (o PO pode reabrir a ordem da party) |
| F-07-04, F-07-05 / R-07-4, R-07-5 (cura e agendamento) | KEEP | Sem efeito relevante; contratos ficam | — |
| F-07-06 / R-07-7 (processamento) | REQUIRES_EXPERIMENT | Mecanismo não isolado | Laboratório, quando autorizado |
| F-07-08, F-07-09, F-07-11 / R-07-6 (taunt e perfis) | REQUIRES_EXPERIMENT | Balanço de conteúdo; só ratos hoje | Laboratório, quando houver criaturas reais |
| F-07-10 / R-07-8 (seleção de ataque, fuga, distância) | KEEP (não propor) | Regra nova de criatura | — (decisão de produto) |
| F-07-12 (nível da Exeta Res) | Registro | Correção do próprio experimento; o GI está certo | — |

## R&D-08 — Loot Intelligence (entrega `R&D-08_REVIEW_READY`, 2026-12-04 00:20 UTC)
**Quatro RIPs novas: RIP-0018 a RIP-0021.** Os contratos de loot (D1, ordem de slot com fall-through, tudo-ou-nada, Capacity por candidato) ficam: o EXP-08-1 os confirma (R-08-1 a R-08-3, R-08-9). As RIPs só fixam testes, propõem uma otimização técnica e levam duas perguntas ao PO.

| Ordem | RIP | Status | O que é | Achados | Prioridade | Grupo | Quem decide |
|---|---|---|---|---|---|---|---|
| 18 | [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) (nova) | `PENDING_DIRECTOR_APPROVAL` | Estender PTY9, PXP6 e PXP3 na fatia de ligação: invariância D1, Stamina esgotável, conservação | F-08-01, F-08-03..05; R-08-4 | P3 | 3 | **Diretor** (técnica) |
| 19 | [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) (nova) | `PENDING_DIRECTOR_APPROVAL` | Loot Capacity cheia: pergunta 18.1/18.2 ao PO para o Design Stress Test (recomendação: condição de parada opcional, possível emenda `LOCKED`; forma determinística aberta ao Diretor) | F-08-06, F-08-07; R-08-7 | P2 | 3 | **PO** (produto; Design Stress Test) |
| 20 | [RIP-0020](handoff/RIP-0020-resto-do-gold-ao-slot-recompensado.md) (nova) | `PENDING_DIRECTOR_APPROVAL` | Resto do Gold quando o slot mais baixo está sem Stamina: pergunta 18.1 ao PO (recomendação: slot mais baixo recompensado) | F-08-10; R-08-6 | P3 | 3 | **PO** (muda a leitura de uma regra `LOCKED`) |
| 21 | [RIP-0019](handoff/RIP-0019-estado-das-bolsas-por-liquidacao.md) (nova) | `PENDING_DIRECTOR_APPROVAL` | Ler o estado das Loot Pouches uma vez por liquidação (só depois de medir no banco) | F-08-12; R-08-5 | P3 | 3 | **Diretor** e Validar (segurança das guardas) |

**Não viraram RIP (R&D-08):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-08-01..03 / R-08-1 (D1) | KEEP | Confirmam D1 contra D2 e D3; o teste vai na RIP-0018 | — |
| F-08-08, F-08-15 / R-08-2 (ordem de slot, penalidade de queda) | KEEP (informação ao PO) | Alternativas mudam pouco; com queda, a ordem de slot coloca mais e, sem bênção, retém menos | — (o PO pode reabrir) |
| F-08-14 (peso de não empilhável com quantidade > 1) | KEEP (observação ao Diretor) | Inalcançável com o conteúdo autorado | Diretor |
| F-08-09 / R-08-3 (pooled, pilhas) | KEEP | O fall-through já é o orçamento pooled (+0 a +1 item/h) | — |
| F-08-11 (caído com espaço) | KEEP | É a regra A `APPROVED` | — |
| F-08-13 / R-08-9 (referências, Loot Policy) | KEEP | O GI já é mais determinístico; a ideia útil está na RIP-0021 | — |
| R-08-8 (economia com conteúdo real; validação da RIP-0017) | REQUIRES_EXPERIMENT | Só há ratos | Laboratório, quando houver conteúdo |

## R&D-09 — Loot compartilhado da party e bloqueios de progressão (entrega `R&D-09_REVIEW_READY`, 2026-12-04 01:45 UTC; contrato revisado do PO de 01:10 e 01:14 UTC)
**Nenhuma RIP nova.** As decisões do PO (ids `cmsg_01XWsa6mSSiWGGnMLan9sMnXNFwDRxvL28x94sdDftGLD9` e `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`) mudam a semântica das quatro RIPs do R&D-08. Os status abaixo **substituem** os da seção R&D-08. Estudo: `studies/RD-09_SHARED_PARTY_LOOT.md` (decisões de gameplay em aberto no §5; a OD-7 foi fechada pelas regras finais de capacidade do PO, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`).

| Ordem | RIP | Status | O que é agora | Achados | Prioridade | Quem decide |
|---|---|---|---|---|---|---|
| 18 | [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) | `PENDING_DIRECTOR_APPROVAL` (atualizada pelas regras finais de capacidade) | Testes de regressão do contrato revisado: D1 no pool, bloqueio coletivo, paridade solo, partição com pool que encolhe, conservação | F-09-01, F-09-03, F-09-05 | P2 | **Diretor** (técnica; depois das emendas versionadas) |
| 19 | [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) | `PENDING_DIRECTOR_APPROVAL` (atualizada pelas regras finais de capacidade) | Automação configurável de bloqueios de progressão (capacidade e Stamina): custos medidos, perguntas OD-2/OD-3/OD-13/OD-14 ao PO sem recomendação, forma determinística de encerrar ao Diretor | F-09-02, F-09-08 | P2 | **PO** (respostas e padrões) e **Diretor** (forma técnica) |
| — | [RIP-0019](handoff/RIP-0019-estado-das-bolsas-por-liquidacao.md) | `PENDING_DIRECTOR_APPROVAL` (laboratório recomenda `REJECTED`) | Sem fall-through entre bolsas, o motivo some | F-08-12 | — | **Diretor** |
| — | [RIP-0020](handoff/RIP-0020-resto-do-gold-ao-slot-recompensado.md) | **`REJECTED`** pelo PO (01:14 UTC: "RIP-0020 is superseded.") | Histórico | F-08-10 | — | decidido |

**Não viraram RIP (R&D-09):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-09-07 (mapa de impacto) | REQUIRES_DECISION | São as emendas versionadas do contrato, que cabem ao Diretor (leitura do laboratório: as decisões do PO ainda não estão no `main`, e o Diretor é dono dos documentos institucionais, `AGENTS.md` §11); o laboratório entrega o mapa (estudo §1), não uma proposta de mudança | **Diretor** |
| F-09-11 (portão coletivo durante a corrida) | REQUIRES_DECISION (ESCALATE_PRINCIPAL) | Questão de arquitetura e determinismo do motor; a forma é do Diretor ou do Architect, não do laboratório | **Diretor** (Validar em DECISION) **02:11:** o ponto de avaliação foi decidido pelo Diretor; a forma no motor continua ESCALATE_PRINCIPAL. |
| F-09-06 (contribuição de capacidade, reduzida), F-09-09 (custódia, destino, penalidade, política, Premium, saída, solo, inelegibilidade, skill) | PRODUCT_DECISION_REQUIRED | Perguntas de gameplay que o PO reservou; sem regra aprovada não há proposta de implementação | **PO** (OD-1, OD-3..OD-6, OD-8..OD-12, OD-14..OD-16; a OD-7 foi fechada pelo PO às 01:59) **Superado em parte em 02:11:** OD-1 e OD-12 fechadas, OD-6 e OD-13 reduzidas, OD-15 virou informação; ver a seção "Decisões de 2026-12-04 02:11". |
| F-09-01, F-09-04, F-09-05, F-09-10 | KEEP | Confirmam D1 e informam; os testes vão na RIP-0018 | — |

## Decisões de 2026-12-04 02:11 UTC (R&D-09 aceito; os status abaixo substituem os da seção R&D-09)
Fontes aceitas: GO do R&D-10 com as decisões do Diretor (mensagem do PO, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`) e ratificação do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`). Texto literal em `CLAUDE.md` (contratos aprovados).

| RIP | Status | Texto literal | O que falta |
|---|---|---|---|
| [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) | **`APPROVED`** | "RIP-0018: APPROVED under revised collective reward contracts." | Agendamento (Diretor ou PO); fatia espera o GO de implementação revisado. Itens 2, 3 e 7 dependem de OD-6r, OD-14 e OD-16 (a OD-15 virou informação). O §5a foi escrito depois do `APPROVED` e precisa da ciência do Diretor |
| [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) | **`PENDING_PO_APPROVAL`** | "RIP-0021: approved product direction, pending detailed PO configuration decisions." Ações e padrões ratificados pelo PO (RIP §5a) | PO: OD-13r, OD-2, OD-3, OD-14. Diretor: forma de encerrar num tick (campo 11) |
| [RIP-0019](handoff/RIP-0019-estado-das-bolsas-por-liquidacao.md) | **`REJECTED`** | "RIP-0019: REJECTED for current implementation; reconsider only with measured evidence." | Retomada só com custo de banco medido |
| [RIP-0020](handoff/RIP-0020-resto-do-gold-ao-slot-recompensado.md) | `REJECTED` (mantido) | "RIP-0020: SUPERSEDED." | — |

**F-09-11** (portão coletivo durante a corrida): o **ponto** de avaliação foi decidido pelo Diretor, "Collective reward eligibility must be evaluated at the deterministic kill/reward processing point." A **forma** no motor (estado cruzado entre atores, que muda a trajetória, os goldens e a partição) continua sendo determinismo e arquitetura: Architect ou Validar em DECISION (ESCALATE_PRINCIPAL), não a cadeia Go da fatia.
**Perguntas do PO:** das 15, restam 12 (OD-2, OD-3, OD-4, OD-5, OD-6r, OD-8, OD-9, OD-10, OD-11, OD-13r, OD-14, OD-16); a OD-15 virou informação ao PO (consequência das regras A e 8 aprovadas; corrigido na Review HIGH do R&D-10, que achou alternativas que reabriam regras aprovadas), com contrato, dependências e alternativas em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md`.

## Decisões de 2026-12-04 12:14 UTC (contrato final de recompensas da party; substituem as pendências das seções anteriores)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, que adota como "Authoritative record" o comentário `7411129409` do PR #143 (autor `Hokz`, 12:13:04, sem edição). Texto literal em `CLAUDE.md`; mapeamento em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0.

| RIP | Status | O que muda | O que falta |
|---|---|---|---|
| [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) | **`APPROVED`** (mantido) | §5b: testes conciliados com as regras finais (filtros sem mudar o calendário de sorteios, skill individual, solo com e sem bloqueio, partição com capacidade dinâmica pelo caso construído do EXP-10-3, wipe, transferência idempotente para a conta, saída, Full Bless) | Ciência do Diretor nos §5a e §5b (escritos depois do `APPROVED`); emendas versionadas; decisões técnicas do Architect/Validar; confirmação do PO das leituras (I) OD-16(c), PF-7 no solo, OD-10 e OD-8 |
| [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) | **`APPROVED`** (12:54, Diretor; não `SCHEDULED`) | §5b: OD-13r(d) e OD-14 fechadas, OD-3 na direção; recusa de início sem Stamina; continuação configurada; filtros; mesmos padrões no solo; configuração fotografada e motivo explícito do fim | Frase explícita de aprovação (o laboratório não presume); campo 11 com o Architect/Validar; confirmação das leituras (I) OD-13r(a)(b)(c), PF-7 no solo e OD-2 |

**Perguntas do PO:** a direção das 12 foi respondida. Ficam **12 detalhes** como leitura (I) do laboratório, a confirmar pelo PO (lista em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0): OD-2, OD-3 (quais regras), OD-4, OD-5 (de quem é o filtro), OD-6r (capacidade dos suprimentos), OD-8 (saída na Fase 4), OD-10 (qual armazenamento da conta), OD-11, OD-13r(a)(b), OD-13r(c), PF-7 no solo e OD-16(c). **Técnicas (Diretor → Architect/Validar):** ciclo de vida da custódia (ex-OD-9), travas, purge/COOP, ordem dos eventos da capacidade dinâmica (F-10-13), semântica dos filtros, clamps do RE3, RNG e fronteira de parada dos bloqueios.

## Decisões de 2026-12-04 13:09 UTC (R&D-10 aceito; GO do R&D-11)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`, com o registro `7412325552` do PR #143 adotado por ela (texto literal em `CLAUDE.md`).

| RIP | Status | Texto literal | O que falta |
|---|---|---|---|
| [RIP-0022](handoff/RIP-0022-medir-trava-e-laco-no-portao-d4.md) | **`APPROVED`** (não `SCHEDULED`) | "RIP-0022: APPROVED. Mandatory measurement scope at D-4 before Slice 5 activation." | Executar no portão D-4 (quem executa, a definir pelo Diretor); pool e timeout reais; limiares pelo contrato D-4 e o Diretor; (b), (c) e (e) adiadas |
| [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) | `APPROVED` (mantido) | "RIP-0021: APPROVED." | Agendamento; campo 11 com o Architect/Validar; leituras (I) com o PO |
| [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) | `APPROVED` (mantido) | "RIP-0018: APPROVED, including dynamic capacity partition-invariance regression." | Ciência do Diretor no resto dos §5a/§5b ("require actual text"); agendamento |
| [RIP-0019](handoff/RIP-0019-estado-das-bolsas-por-liquidacao.md) | `REJECTED` (mantido) | "RIP-0019: remains rejected for current implementation pending measured bottleneck." | Só com gargalo medido (leitura (I): a medida 1 da RIP-0022 daria essa evidência) |

## Decisões de 2026-12-04 13:51 UTC (RIP-0018 §5a/§5b ratificados com emendas; decisões ADR-027 do PO)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM`, com o registro `7413300443` adotado por ela; as decisões ADR-027 do PO (PDR-1, PDR-2, PDR-3 e F2) vêm do comentário `7413057148` (13:33), adotadas pela mensagem; as propostas do Diretor nele são contexto (texto literal em `CLAUDE.md`).

| RIP | Status | Texto literal | O que muda | O que falta |
|---|---|---|---|---|
| [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) | `APPROVED` (mantido); §5a/§5b **APPROVED WITH AMENDMENTS** | "DIRECTOR RATIFICATION — RIP-0018 §§5a AND 5b. APPROVED WITH AMENDMENTS." | §5c: 8 emendas obrigatórias; prevalecem sobre §5, §5a e §5b; partição e solo preservados; 2 negativos novos | OD-8 e OD-10 (Gold) (PO); emendas versionadas do Diretor; Architect/Validar (custódia pendente, fronteiras de parada, alertas); agendamento: "No production implementation authorization; existing HOLD remains" |
| [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) | `APPROVED` (mantido) | "Incorporate the latest ADR-027 PO decisions [...]" | §5c: PDR-3 (dois gatilhos de capacidade, Loot Pouch solo), PDR-2 (recusa no solo só com END), F2, PDR-1 | OD-13r(b), OD-13r(c), OD-2, OD-3 (PO); campo 11 (Architect/Validar); agendamento |

**Perguntas do PO:** das 12 leituras (I), ficam **7 abertas e 2 em parte** (lista em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0a): OD-5 (F2), PF-7 no solo (PDR-2) e OD-16(c) (registro `7413300443` (13:44, adotado às 13:51): "individual Skill subject to existing individual eligibility") fechadas; OD-13r(a) fechada (PDR-3) e OD-13r(b) aberta; OD-10 fechada para o loot (Depot), aberta para o Gold. Mais a N1 (nova caçada com loot pendente; Architect → PO).

## Decisões de 2026-12-04 14:26 UTC (§5c aceito; PDR-6; reconciliação final do PO; GO do R&D-12)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`, com os registros `7414220866` (PDR-6) e `7414325253` (reconciliação final) adotados por ela (texto literal em `CLAUDE.md`).

| RIP | Status | Texto literal | O que muda | O que falta |
|---|---|---|---|---|
| [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) | `APPROVED` (mantido); §5c aceito | "RIP-0018 §5c accepted. Maintain APPROVED status and implementation HOLD." | §5d: capacidade coletiva cheia e independente da carga individual; pendente fora da capacidade individual; saída adiada (teste de não exposição); Gold ao BANK uma vez; guarda de início com loot pendente (PO: "fully claimed before starting another hunt"; conta inteira, atômico e concorrência pela interpretação do Diretor, "subject to exact contract review"); 4 negativos novos | Nenhuma pergunta de PO. Architect/Validar (travas do guarda e da custódia, ordem dos eventos, fronteiras de parada, alertas); emendas versionadas do Diretor no ADR-027; agendamento: "No implementation GO" |
| [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) | `APPROVED` (mantido) | "Correct supply blocker semantics: positive-to-zero transition only. Initial zero does not trigger. Do not wait for a failed supply-use attempt." | §5d: PDR-6 (gatilho de suprimento por transição positivo → zero; 5 testes e 1 negativo); política como snapshot da conta; OD-2 e OD-3 mantidas como hoje; recusa de início com loot pendente | Nenhuma pergunta de PO. Campo 11 e ordem dos portões de início (Architect/Validar); matriz da fatia 5 ("Incorporate into ADR-027 and slice5 acceptance matrix", ação do GI); agendamento |

**Perguntas do PO: nenhuma aberta.** As 7 abertas, as 2 em parte e a N1 do §0a foram fechadas ("Research reconciliation product questions closed as reported"); tabela em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0b. Duas leituras do laboratório foram corrigidas: OD-13r(b) (o gatilho é a transição, não a tentativa de uso que falha) e N1 (o início é recusado com loot pendente).

## Decisões de 2026-12-04 15:39 UTC (R&D-12 aceito; GO do R&D-13)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`, com o registro `7416169895` do PR #144 adotado por ela (texto literal em `CLAUDE.md`).

| RIP | Status | Texto literal | O que muda | O que falta |
|---|---|---|---|---|
| [RIP-0018](handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md) | `APPROVED` (mantido) | "RIP-0018/0021 remain APPROVED; no PO question reopened." | Campo 17: delta de aceite da fatia 5 (negativos independentes de conservação, custódia e guarda; ZERO na queda); a guarda segue o protocolo I9/READ COMMITTED do ADR-027 | Incorporação no ciclo de correção do PR #144 (ação do GI); agendamento: "No implementation GO" |
| [RIP-0021](handoff/RIP-0021-loot-capacity-cheia.md) | `APPROVED` (mantido) | idem | Campo 17: END sem recompensa posterior e com paridade de prefixo; deduplicação e rearme dos alertas; goldens com slots fixos; munição e reposição no meio do avanço obrigatórias | idem; campo 11 com o Architect/Validar |
| [RIP-0022](handoff/RIP-0022-medir-trava-e-laco-no-portao-d4.md) | `APPROVED` (mantido) | "Preserve RIP-0022 as a mandatory pre-activation measurement requirement." | Nada; reforço: "RIP0022 actual GI D4 measurements mandatory before activation." | As medidas no GI no D-4 |

**Evidência de laboratório × validação do GI:** o Diretor aceitou as conclusões do R&D-12 como pesquisa, "not GI implementation certification". Nenhuma RIP passa a `SCHEDULED` ou `IMPLEMENTED`. O aceite formal do R&D-11 continua pendente da inspeção do relatório consolidado.

## Decisões de 2026-12-04 15:53 UTC (R&D-11 aceito; R&D-00..R&D-12 aceitos como pesquisa)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXBX2RNG492PVVdf3DSg8vyv`, com o registro `7416558359` do PR #144 adotado por ela (texto literal em `CLAUDE.md`). **Nenhum status de RIP muda.** O registro fixa a alocação (literal):
- "RIP0018 tests from slice4; RIP0021 activation acceptance; RIP0022 actual GI D4 campaign before slice5 activation; RIP0011 before relevant party map/activation";
- "RIP0012 product direction already approved, technical/performance gate remains; RIP0003/0004/0005/0010 conditional on actual profiling; RIP0019 rejected under current evidence";
- "F-08-14 triage only, no fix authorization. R5/R6 ownership and deferred items retained."

**Aprovação de pesquisa × autorização de implementação:** "No new PO questions, implementation GO, certification or merge." `APPROVED` continua não sendo `SCHEDULED`.

## R&D-13 — handoff final (2026-12-04 15:47 UTC, revisão 2 às 15:56; nenhuma mudança de status)
Documento: `recommendations/RD-13_IMPLEMENTATION_HANDOFF.md`. Consolida as 10 `APPROVED` (dono, fatia alvo, dependências, testes e evidência), as 8 `PENDING_DIRECTOR_APPROVAL` (0001, 0002, 0003, 0004, 0005 (i), 0010, 0011, 0012) com a decisão que falta, e as adiadas e rejeitadas (0006, 0013, 0005 (ii), 0019, 0020). Cruza os campos 17 das RIP-0018/0021 com a matriz candidata do ADR-027 rev 5.3 (PR #144 `7561bdb2`): o delta do R&D-12 já está nela; ficam G1–G11 e a observação O1 (F-13-01). Leitura (I) do registro `7416558359` ("no additional documentation cycle"): o laboratório não as propõe ao PR #144; onde entram é decisão do Diretor. A fatia é literal quando o registro `7416558359` cita a RIP; o resto, e o dono, são leitura (I); o agendamento é do Diretor.

## Decisões de 2026-12-04 16:11 UTC (R&D-13 aceito; programa de pesquisa encerrado)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXSnvnDaHixoBRhqRnCQfSEu`, com o registro `7416947489` (texto literal em `CLAUDE.md`). **Nenhum status muda:** "Preserve all RIP statuses and conditional gates". Totais finais: 10 `APPROVED`, 8 `PENDING_DIRECTOR_APPROVAL`, 2 `DEFERRED`, 2 `REJECTED` (mais a 0005 (ii) `DEFERRED`); nenhuma `SCHEDULED`.
- **Handoff final:** `recommendations/RD-13_IMPLEMENTATION_HANDOFF.md`.
- **Registro das lacunas de aceite:** `recommendations/RD-13_ACCEPTANCE_GAP_REGISTER.md` (G1–G11 e O1, com fonte, invariante, fatia mais cedo e expectativa). O registro do Diretor manda levá-las "into exact implementation assignment acceptance criteria before affected work starts".
- **Literal:** "Do not reopen PR144 solely for additional matrix coverage"; "Documentation-only RIPs outside PR144, Director-owned future scheduling; F-08-14 triage only"; "RIP0022 real GI D4 measurement mandatory before activation".
- **Laboratório × GI:** aceite "as research, not implementation authorization"; "Acceptance based on supplied summary and reported review, not independent inspection of full 22-RIP handoff or reproduction".

## R&D-10 — Scheduler e desempenho (situação da entrega no histórico deste índice)
| Ordem | RIP | Status | O que é | Achados | Prioridade | Quem decide |
|---|---|---|---|---|---|---|
| 20 | [RIP-0022](handoff/RIP-0022-medir-trava-e-laco-no-portao-d4.md) | ~~`PENDING_DIRECTOR_APPROVAL`~~ **`APPROVED`** (13:09) | Medir no GI, no portão D-4 antes da fatia 5, quatro coisas: tempo de trava e conexão por avanço, atraso do laço de eventos, curva de vazão e distribuição de ticks por avanço. Sem código de jogo | F-10-02, F-10-03, F-10-07; F-10-11 e a parte IMPROVE de F-10-12 informam as alternativas (b) e (c) | P2 | **Diretor** |

**Não viraram RIP (R&D-10):**

| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-10-08 (escrita por queda × em lote) | REQUIRES_DECISION | É o território da RIP-0019, `REJECTED` com "reconsider only with measured evidence". O laboratório só tem evidência de banco **modelo**; a medida 1 da RIP-0022 dá a do GI. Reabrir é do Diretor | **Diretor** |
| Simular fora da transação; motor em worker threads | — | Alternativas (b) e (c) da RIP-0022, sem recomendação antes das medidas; (b) é concorrência e persistência (ESCALATE_PRINCIPAL se escolhida) | **Diretor** |
| F-10-05 (custo fixo por avanço; `POLL_MS` é um botão de escala) | KEEP (informação) | Não é defeito | Diretor (informação) |
| F-10-13 (capacidade lida do nível gravado quebra a partição) | REQUIRES_DECISION | Não é mudança proposta pelo laboratório: é evidência para a decisão técnica da ordem dos eventos; o teste está na RIP-0018 §5b item 4 | **Architect/Validar** (via Diretor) |
| F-10-14, F-10-15 (custo dos bloqueios no solo, capacidade dinâmica, transferência para a conta) | KEEP (informação) | Custos pequenos no laboratório; travas da transferência são do Architect/Validar | Diretor (informação) |
| F-10-12, parte do despachante de tempo real | INCOMPATIBLE | O GI é preguiçoso e determinístico; a parte IMPROVE foi para a RIP-0022 | — |
| F-10-01, F-10-04, F-10-06, F-10-09, F-10-10 | KEEP | Confirmam o desenho ou informam. F-10-10 e a parte de liquidação de F-10-04 são evidência da RIP-0021 (campos 2 e 11); F-10-04 entra na RIP-0018 só como dependência (teste de partição) | — |

## Achados acionáveis que **não** viraram RIP (e por quê)
| Achado | Classe | Motivo | Quem leva adiante |
|---|---|---|---|
| F-00-04 | REQUIRES_EXPERIMENT | Respondido pelo R&D-02: o GI está certo; a leitura do Canary estava incompleta. A correção de registro é a RIP-0008. | — |
| F-00-05 | REQUIRES_EXPERIMENT | Respondido pelo R&D-02; a parte acionável está na RIP-0003. | — |
| F-00-06 | REQUIRES_EXPERIMENT (de método) | Método do laboratório, sem mudança no GI. | Laboratório |
| F-00-07 | MISSING → PRODUCT_DECISION_REQUIRED (P1) | Quais políticas de alvo e de retirada o jogador pode escolher é decisão de produto. O R&D-03 vai descrever as opções; sem ele não há proposta concreta. | **Diretor → PO**: a pergunta pode ir ao PO já; o laboratório entrega as opções no R&D-03, quando autorizado |
| F-00-09 | KEEP (a confirmar bordas) | Confirma o GI; casos de borda ficam para pesquisa futura. | Laboratório |
| F-01-02 | KEEP + PRODUCT_DECISION_REQUIRED (opcional) | O Diretor encerrou R-01-3 como não adotado (sem histerese nem alvo persistido). | — (o PO pode reabrir) |
| F-01-05 | REQUIRES_EXPERIMENT (só se o PO pedir) | Mesmo motivo de F-01-02. | — (o PO pode pedir) |
| F-01-06 | MISSING → R&D-03/06 | No corredor de 1 tile, ~3,7 de 4 atores ficam ociosos com qualquer política. **É evidência para o exemplo dos esgotos que o PO deve ver antes da fatia 5** (divulgação D7, notas do 3d-α :160-182). Não propõe mudança. | **Diretor**: anexar ao exemplo D7 se quiser |
| F-01-07, R-01-6 | KEEP (informar o PO) | A troca periódica da criatura fica como está; o efeito depende do perfil (igual ao Canary com `random = 100`; ~2,5× menos trocas no perfil 70/10/10/10). Não muda o GI. | **Diretor → PO**: informação, não decisão |
| F-02-10, F-02-18 | REQUIRES_EXPERIMENT | Travas em passagem de 1 tile e o ciclo em volta do pilar com durações de passo iguais. O próximo passo é pesquisa no kernel real com P5 (quando o T8 permitir). | Laboratório |
| R-01-3 | — | O Diretor encerrou como não adotado. | — |
| R-02-1, R-02-7, F-02-02, F-02-14 | KEEP / INCOMPATIBLE | Motivos para **não** mudar (manter bloqueio; rejeitar campo de fluxo e cache de caminho), registrados no estudo. | — |

Os demais achados são `KEEP` que só confirmam, `INCOMPATIBLE` ou registros (ver `FINDINGS_INDEX.md`).

## Histórico do índice
| Data (UTC) | Mudança |
|---|---|
| 2026-12-02 16:49 | Pedido do PO para criar o protocolo, depois do R&D-02. |
| 2026-12-02 ~21:00 | Protocolo v1 e RIP-0001..0008, revalidadas em `d4c82a46`. Revisão HIGH: CHANGES_REQUIRED (6 MAJOR, 7 MINOR, NITs). |
| 2026-12-02 ~21:05 | Protocolo v2: fontes aceitas, volta a `RESEARCHED`, documentação sem certificação, portões "before slice N" na revalidação. RIP-0001/0002 voltam a `PENDING_DIRECTOR_APPROVAL`; RIP-0003/0005 ligadas ao D-4; RIP-0006 reduzida a P3/adiar; RIP-0009 (R-02-8) e RIP-0010 (R-02-9) abertas. |
| 2026-12-02 ~21:10 | Re-verificação HIGH: **READY** (1 MINOR e NITs corrigidos: ramificações da C11 na RIP-0001, versão (i) da RIP-0005, §5.3 do protocolo). |
| 2026-12-02 21:14 | Entrega `HANDOFF_PROTOCOL_READY`: RIP-0001..0010 em `PENDING_DIRECTOR_APPROVAL`. |
| 2026-12-02 21:27 | Decisões do Diretor e do PO registradas (ver a tabela acima). R&D-02 e o protocolo aceitos. EXP-02-2 e R&D-03 autorizados. |
| 2026-12-02 21:41 | EXP-02-2 concluído: só a RIP-0003 ataca o gargalo; RIP-0005 (i) e RIP-0010 não recomendadas; valores absolutos do D13 não reproduzidos (declarado). |
| 2026-12-02 21:53 | R&D-03: RIP-0011, RIP-0012 e RIP-0013 criadas (`EXPERIMENTALLY_VALIDATED`); Review HIGH pendente. |
| 2026-12-02 22:18 | Revisão 2 depois da Review HIGH do R&D-03 (CHANGES_REQUIRED): custo da RIP-0012 medido; EXP-02-2 condicionado ao offset 90 do GI; equivalência solo; RIP-0011 ancorada no m11; RIP-0013 fora do R6. |
| 2026-12-02 22:24 | Entrega `R&D-03_REVIEW_READY`: Review HIGH READY na rodada 2; 6 MINOR corrigidos; RIP-0011..0013 em `PENDING_DIRECTOR_APPROVAL`; RIP-0013 passa ao grupo 3. |
| 2026-12-03 00:17 | Decisões do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a`): RIP-0012 opção C com R = 4 e criatura mais próxima (produto decidido; técnica com o Diretor); RIP-0013 `DEFERRED`; RIP-0006 mantida `DEFERRED`. R&D-04 autorizado, com validação de custo, reagrupar e corredor da RIP-0012. |
| 2026-12-03 00:46 | R&D-04: RIP-0014 criada (`EXPERIMENTALLY_VALIDATED`); RIP-0012 atualizada com o EXP-04-1 (custo, reagrupar, corredor). Main revalidado em `ea111dbd` (fatia 3d-β): movimento e custo iguais; a Parte B mede também a party com cura. Review HIGH pendente. |
| 2026-12-03 01:06 | Revisão 2 depois da Review HIGH do R&D-04 (CHANGES_REQUIRED: reagrupar fora de combate, ruído do custo, 12 MINOR): ruído medido em 3 processos, teto de 128 recomendado, política C revalidada no main. |
| 2026-12-03 01:12 | Entrega `R&D-04_REVIEW_READY`: Review HIGH READY na rodada 2; RIP-0014 em `PENDING_DIRECTOR_APPROVAL`; RIP-0012 atualizada, segue `PENDING_DIRECTOR_APPROVAL`. |
| 2026-12-03 02:31 | Diretor (mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`): "Accept R&D-04_REVIEW_READY." GO para o R&D-05 (cura e suporte) e revalidação das RIP-0001 e RIP-0002 no motor da 3d-β. RIP-0012: manter C com raio 4, preferir o desenho limitado com o heap exato; implementação final depende do perfil D-4 real do GI. RIP-0011: continua necessária. RIP-0014: aguarda o PO. Nenhum status mudou. |
| 2026-12-03 ~02:42–03:05 | R&D-05: RIP-0001/0002 revalidadas em `ea111dbd` (RIP-0001: leitura aberta da 3d-β §7 medida; RIP-0002: fonte do HP máximo corrigida); RIP-0015 e RIP-0016 criadas; RIP-0014 com a interação com cura (status mantido). |
| 2026-12-03 ~03:15–03:20 | Review HIGH do R&D-05: rodada 1 CHANGES_REQUIRED (2 MAJOR de texto, 9 MINOR); rodada 2 READY; residuais corrigidos. |
| 2026-12-03 03:21 | Entrega `R&D-05_REVIEW_READY`: RIP-0015 e RIP-0016 em `PENDING_DIRECTOR_APPROVAL`; RIP-0001, RIP-0002 e RIP-0014 seguem `PENDING_DIRECTOR_APPROVAL`. |
| 2026-12-03 15:30 | PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`): decisões de produto nas RIP-0014 (B, padrão 0%), RIP-0015 (C) e RIP-0016 ("at or below"); validar o comportamento combinado no R&D-06; "Continue R&D-06 as authorized." Status mantidos em `PENDING_DIRECTOR_APPROVAL` (falta a técnica do Diretor). |
| 2026-12-03 16:23 | R&D-06: EXP-06-1 concluído; RIP-0014, RIP-0015 e RIP-0016 com a seção "Validação combinada — R&D-06"; RIP-0015 pergunta 3 → recomendação (b) e pergunta 4 nova; nenhum status mudou. |
| ~16:32–16:34 | Review HIGH do R&D-06: rodada 1 CHANGES_REQUIRED (1 MAJOR de texto, 7 MINOR); rodada 2 READY; residuais corrigidos. |
| 16:35 | Entrega `R&D-06_REVIEW_READY`: RIP-0014, RIP-0015 e RIP-0016 seguem `PENDING_DIRECTOR_APPROVAL` (decisões de produto do PO registradas; falta a técnica do Diretor). Ao PO: RIP-0015 perguntas 3 e 4. |
| 19:22 | Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`): aceita o R&D-06 e o READY da Review HIGH; RIP-0014 e RIP-0016 **`APPROVED`** (técnica do Diretor + produto do PO de 15:30); RIP-0015 condicional às perguntas 3 e 4 do PO, elegibilidade "mana máxima ≥ custo" fixada; status mantido. GO do R&D-07. |
| 2026-12-03 20:32 | R&D-07 entregue (`R&D-07_REVIEW_READY`): RIP-0017 nova em `PENDING_DIRECTOR_APPROVAL` (testes da ordem da party em R4/R5; pergunta 18.1 ao PO); nenhum outro status mudou. |
| 2026-12-03 21:10 | PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXNx5WpzB6asLV5EEi73PvtH`): RIP-0015 **`APPROVED`** (perguntas 3 e 4 decididas; técnica do Diretor transmitida); pendências do PO da RIP-0015 encerradas. Pendentes: RIP-0017 (Diretor; pergunta 18.1 do PO) e o aceite do R&D-07. |
| 2026-12-03 23:38 | Diretor e PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy`): R&D-07 aceito; RIP-0017 **`APPROVED`** (regressão R4/R5; recomendações de formação opcionais na UI, com restrições e validação pendente); GO do R&D-08 (Loot Intelligence). |
| 2026-12-03 23:58 | R&D-08 em andamento: RIP-0018, RIP-0020 e RIP-0021 abertas e levadas a `EXPERIMENTALLY_VALIDATED` (`DISCOVERED` → `RESEARCHED` → `EXPERIMENTALLY_VALIDATED`); RIP-0019 aberta em `RESEARCHED` (custo no banco não medido). |
| 2026-12-04 00:20 | R&D-08 entregue (`R&D-08_REVIEW_READY`; Review HIGH rodada 3 READY): RIP-0018..0021 `REVIEWED` → `PENDING_DIRECTOR_APPROVAL` (RIP-0019 com `EXPERIMENTALLY_VALIDATED` pulado: custo de banco sem experimento possível). Perguntas ao PO: RIP-0020 18.1 e RIP-0021 18.1/18.2. Nenhum outro status mudou. |
| 2026-12-04 01:14 | RIP-0020 `PENDING_DIRECTOR_APPROVAL` → **`REJECTED`** pelo PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`, texto literal "RIP-0020 is superseded."). |
| 2026-12-04 01:20 | R&D-09: RIP-0018 e RIP-0021 `PENDING_DIRECTOR_APPROVAL` → `RESEARCHED` (semântica mudou pelas decisões do PO de 01:10 e 01:14) → `EXPERIMENTALLY_VALIDATED` (EXP-09-1); RIP-0021 reescrita como automação de bloqueios ("RIP-0021 evolves into configurable progression-blocker automation"). RIP-0019 → `RESEARCHED`, com recomendação `REJECTED` ao Diretor. |
| 2026-12-04 01:50 | R&D-09, correções da Review HIGH rodada 1: RIP-0018 e RIP-0021 refeitas (rodada 2 do EXP-09-1); achados F-09-04/06/07/09/11 listados como "não viraram RIP". Status mantidos; a evidência do EXP-09-1 foi substituída pela rodada 2. |
| 2026-12-04 02:05 | R&D-09 entregue (`R&D-09_REVIEW_READY`; Review HIGH rodada 2 READY): RIP-0018 e RIP-0021 `EXPERIMENTALLY_VALIDATED` → `REVIEWED` → `PENDING_DIRECTOR_APPROVAL`; RIP-0019 `RESEARCHED` → `REVIEWED` (`EXPERIMENTALLY_VALIDATED` pulado: a recomendação é rejeitar, nada a validar) → `PENDING_DIRECTOR_APPROVAL`, com recomendação `REJECTED`. RIP-0020 continua `REJECTED` pelo PO. |
| 2026-12-04 02:20 | Regras finais de capacidade do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`): OD-7 fechada, OD-6 reduzida. RIP-0018 e RIP-0021 `PENDING_DIRECTOR_APPROVAL` → `RESEARCHED` → `EXPERIMENTALLY_VALIDATED` (mudança de semântica pela decisão do PO; a evidência do EXP-09-1 continua válida; nova revisão independente antes de reentregar). RIP-0019 e RIP-0020 sem mudança. |
| 2026-12-04 02:35 | Reentrega R&D-09 (Review HIGH rodada 4 READY): RIP-0018 e RIP-0021 `EXPERIMENTALLY_VALIDATED` → `REVIEWED` → `PENDING_DIRECTOR_APPROVAL`. |
| 2026-12-04 02:11 | Diretor e PO (ids `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT` e `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`): R&D-09 aceito; RIP-0018 **`APPROVED`**; RIP-0019 **`REJECTED`**; RIP-0020 `REJECTED` mantido ("SUPERSEDED"); RIP-0021 **`PENDING_PO_APPROVAL`** (direção aprovada; ações e padrões ratificados); F-09-11 decidido; OD-1 e OD-12 fechadas, OD-6 e OD-13 reduzidas. GO do R&D-10 (scheduler e performance). |
| 2026-12-04 02:16 | **Correção de registro:** as linhas de 2026-12-04 a partir de "01:50" usaram horas estimadas. Pela hora das mensagens da thread: 01:50 → ~01:40; 02:05 → 01:45 (entrega R&D-09, mensagem de 01:45:57); 02:20 → ~02:00; 02:35 → 02:04 (reentrega, mensagem de 02:04:55). A ordem não muda; as linhas ficam como estavam (histórico só cresce) |
| 2026-12-04 02:36 | R&D-10: RIP-0022 aberta, `DISCOVERED` → `RESEARCHED` → `EXPERIMENTALLY_VALIDATED` (pulado: pede medidas no GI). Linha registrada às 03:07 (faltava no índice; protocolo §4) |
| 2026-12-04 03:07 | R&D-10: Review HIGH rodadas 1 (2 MAJOR, 17 MINOR, 13 NIT), 2 (1 MAJOR, 11 MINOR, 15 NIT) e 3 (3 MINOR, 5 NIT) CHANGES_REQUIRED, todas corrigidas; nenhuma mudança de status |
| 2026-12-04 03:11 | R&D-10 entregue (`R&D-10_REVIEW_READY`): Review HIGH rodada 4 READY (4 rodadas, NECESSARY_CODE: PASS); RIP-0022 `REVIEWED` → `PENDING_DIRECTOR_APPROVAL`; RIP-0018 `APPROVED` e RIP-0021 `PENDING_PO_APPROVAL` mantidas. Relatório `studies/RD-10_REPORT.md` |
| 2026-12-04 12:24 | Contrato final do PO de 12:14 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, registro `7411129409`) registrado: a direção das 12 perguntas respondida (12 detalhes como leitura (I) a confirmar); RIP-0018 §5b (`APPROVED` mantido) e RIP-0021 §5b (`PENDING_PO_APPROVAL` mantido); R&D-10 continuado com o EXP-10-3 e F-10-13..15; RIP-0022 com nota, status mantido. Review HIGH pedida |
| 2026-12-04 12:38 | Review HIGH do alinhamento final: CHANGES_REQUIRED (1 MAJOR: OD-13r(c) e OD-6r davam-se como decididas; 9 MINOR, 10 NIT), corrigida: 12 leituras (I) explícitas, prefixo PF- para os itens do PO, campos 3/10/12/17 das RIPs, custo da capacidade dinâmica "sem custo mensurável", âncoras do `rewards.ts` por SHA |
| 2026-12-04 12:40 | Alinhamento final entregue (`R&D-10_REVIEW_READY`, adendo em `studies/RD-10_REPORT.md`): Review HIGH rodada 2 READY. Status: RIP-0018 `APPROVED`, RIP-0021 `PENDING_PO_APPROVAL`, RIP-0022 `PENDING_DIRECTOR_APPROVAL` (todos mantidos) |
| 2026-12-04 12:55 | Ratificação do Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`, 12:54): RIP-0021 **`APPROVED`** (não `SCHEDULED`); RIP-0018 teste do §5b item 4 aprovado; princípio da capacidade dinâmica pelo nível efetivo no ponto da simulação (F-10-13); ordem exata com o Architect |
| 2026-12-04 13:10 | Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`, registro `7412325552`): R&D-10 aceito; RIP-0022 `PENDING_DIRECTOR_APPROVAL` → **`APPROVED`** (não `SCHEDULED`); RIP-0021 e RIP-0018 `APPROVED` confirmadas; RIP-0019 `REJECTED` mantida; alternativas (b), (c), (e) da RIP-0022 adiadas. GO do R&D-11 (comparação consolidada) |
| 2026-12-04 13:25 | R&D-11 entregue (`R&D-11_REVIEW_READY`; Review HIGH rodada 1 CHANGES_REQUIRED, rodada 2 READY): nenhuma mudança de status; estudo `studies/RD-11_CONSOLIDATED_COMPARISON.md` com a tabela consolidada das 22 RIPs, interações X1–X14 e sequência |
| 2026-12-04 13:53 | Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM`, registro `7413300443`): RIP-0018 §5a/§5b **APPROVED WITH AMENDMENTS** (§5c, status `APPROVED` mantido); decisões ADR-027 do PO na RIP-0018 §5c e na RIP-0021 §5c; perguntas do PO reconciliadas (§0a do RD-09_OPEN). Review HIGH pedida |
| 2026-12-04 14:30 | PO e Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`, registros `7414220866` e `7414325253`): RIP-0018 §5c aceito e §5d; RIP-0021 §5d (PDR-6); status `APPROVED` mantidos; todas as perguntas do PO fechadas (RD-09 §0b); GO do R&D-12 |
| 2026-12-04 15:03 | R&D-12 entregue (`R&D-12_REVIEW_READY`; Review HIGH rodada 1 CHANGES_REQUIRED, rodada 2 READY): nenhuma mudança de status; evidência do EXP-12-1/12-2 no campo 7 das RIP-0018 e RIP-0021; F-12-01..F-12-08 |
| 2026-12-04 15:40 | Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`, registro `7416169895`): R&D-12 aceito como evidência de laboratório; RIP-0018, 0021 e 0022 `APPROVED` mantidas; delta de aceite da fatia 5 nas RIP-0018/0021; GO do R&D-13 |
| 2026-12-04 15:47 | R&D-13: handoff final escrito (`recommendations/RD-13_IMPLEMENTATION_HANDOFF.md`); F-13-01 (lacunas G1–G7 na matriz candidata do ADR-027 rev 5.3); nenhuma mudança de status. Review HIGH pendente |
| 2026-12-04 15:54 | Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXBX2RNG492PVVdf3DSg8vyv`, registro `7416558359`): R&D-11 aceito; R&D-00..R&D-12 aceitos como pesquisa; alocação das RIPs por fatia (seção acima); nenhum status mudou; sem GO de implementação |
| 2026-12-04 15:57 | R&D-13 revisão 2 (Review HIGH rodada 1 CHANGES_REQUIRED: 1 MAJOR, 8 MINOR, 10 NIT): G8–G11 e O1; lacunas fora do PR #144; aprovação de pesquisa × implementação; fontes e rótulos (I). Review HIGH rodada 2 pendente |
| 2026-12-04 16:00 | R&D-13 entregue (`R&D-13_REVIEW_READY`; Review HIGH rodada 1 CHANGES_REQUIRED, rodada 2 READY): handoff final; F-13-01; nenhuma mudança de status |
| 2026-12-04 16:13 | Diretor (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXSnvnDaHixoBRhqRnCQfSEu`, registro `7416947489`): R&D-13 aceito; programa encerrado (R&D-00..R&D-13 aceitos); registro das lacunas de aceite publicado; nenhum status mudou. Laboratório em STANDBY |
