# RIP-0018 — Testes de regressão do loot de party no contrato revisado: D1 no pool, paridade solo, partição, conservação e bloqueio coletivo

| Campo | Valor |
|---|---|
| Status | **`APPROVED`** pelo Diretor (2026-12-04 02:11 UTC, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`, texto literal: "RIP-0018: APPROVED under revised collective reward contracts."). Atualizada no mesmo minuto pela ratificação do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`): §5a. **O §5a foi escrito depois do `APPROVED`** (a aprovação foi do texto anterior): ele acrescenta o item 2b e libera o teste de desbloqueio do item 2 pela leitura Ex-OD-15 do laboratório, e precisa da ciência do Diretor na entrega do R&D-10. **O §5b (2026-12-04 12:22 UTC) também foi escrito depois do `APPROVED`**: concilia os testes com o contrato final do PO de 12:14 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`), que o PO mandou fazer ("Reconcile regression recommendations with the final PO rules"); também precisa da ciência do Diretor. **Por que o status fica `APPROVED` e não volta a `RESEARCHED`** (como às 01:20 e 02:20): aquelas vezes eram antes da aprovação; agora o próprio PO mandou conciliar os testes, nenhum item sai, e `APPROVED` é status do Diretor, que o laboratório não retira. Se o Diretor preferir revalidar, a escolha é dele. Aprovada não é agendada: a fatia espera o GO de implementação revisado (Game Studio em HOLD). **Atualização de 13:51:** os §5a e §5b foram ratificados pelo Diretor, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM`, texto literal: "DIRECTOR RATIFICATION — RIP-0018 §§5a AND 5b. APPROVED WITH AMENDMENTS." As emendas estão no §5c e prevalecem onde houver diferença. Não `SCHEDULED`; o registro `7413300443` diz "No production implementation authorization; existing HOLD remains." **Atualização de 14:26:** o §5c foi aceito ("RIP-0018 §5c accepted", mensagem id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`; "Maintain APPROVED status and implementation HOLD"); a reconciliação final do PO (registro `7414325253`) está no §5d. |
| Prioridade | P2. As regras do PO tornam obsoletos PXP3, PXP4 e PTY13 como estão. A fatia que implementar o contrato novo precisa destes testes desde o início. Party sem partida (T8 HOLD) |
| Natureza | VERIFICADO: as regras do PO, por mensagem; o que os testes atuais do PR #143 fixam; o modelo EXP-09-1. INFERÊNCIA: que a implementação revisada tenha os mesmos pontos de falha que o modelo |
| Revalidada em | main `ed317a8b` (2026-12-04 14:30 UTC; antes 13:52 UTC, conferido de novo na ratificação de 13:51; antes 12:22, sem commits novos desde 2026-12-03 18:20) e PR #143 head `e418e549` (aberto). As decisões do PO ainda não estão no `main` |

## 1. Identificador
RIP-0018

## 2. Achados de origem
- R&D-08: F-08-01, F-08-03, F-08-04, F-08-05.
- R&D-09: F-09-01, F-09-03, F-09-04, F-09-05.
- R&D-10, só como **dependência** (protocolo §2): F-10-04, a invariância à partição da liquidação revisada (`evidence/EXP-10-1/blockers-partition.tsv` `c860ed03…34b4`), que sustenta o item 4. O destino de F-10-04 é a RIP-0021.
- R&D-10, continuação (12:14): F-10-13 sustenta o item 4 do §5b (o teste); a decisão da ordem dos eventos é do Architect/Validar.

## 3. Fontes e commits exatos
- **Decisões do PO** (fonte aceita; texto em `CLAUDE.md` do laboratório):
  - id `cmsg_01XWsa6mSSiWGGnMLan9sMnXNFwDRxvL28x94sdDftGLD9` (2026-12-04 01:10 UTC);
  - id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv` (01:14 UTC), regras 2–6 e 8;
  - id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ` (12:14 UTC), que adota o comentário `7411129409` como registro: PF-1..PF-11 e a direção do Diretor (§5b).
- **Âncoras do §5b no GI:** `MASTER_DEVELOPMENT_ROADMAP.md` §4 :121-131 no `main` `ed317a8b` (morte e Full Bless); `run.ts` :1537 em `e418e549` (capacidade pelo nível do XP creditado até o abate).
- **Experimento:** EXP-10-3 (R&D-10), caso construído da capacidade dinâmica.
- **PR #143 `e418e549`:**
  - `party-rewards.ts`: `placeDrop` :198 (D1), `settlePartyRewards` :93, `goldShares` :37;
  - `items/rarity.ts` :26-37: um item não elegível à raridade não consome sorteio;
  - `tests/unit/phase-4-r4-party-rewards.test.ts` :42-439 (PXP3, PXP4, PXP9 e os testes de fall-through);
  - `PHASE_4_SPEC.md` :2756-2757 (PTY9, PTY10, PTY13, PXP4, PXP6).
- **Design:** `PHASE_4_R4_DESIGN_PROPOSAL.md` :80-84 (PTY9 solo de ouro; PTY10/PXP6 partição), §6.2 (D1).
- **Estudo:** `studies/RD-09_SHARED_PARTY_LOOT.md` §1 (mapa de impacto), §3 e §5.

## 4. O problema no GI atual
**Os testes atuais fixam regras superadas** (V, leitura). As regras 2, 3, 4 e 8 do PO superam:
- PXP3 :83: "a zero-Stamina recipient share, remainder included, is not redistributed";
- PXP4 :101: "zero Stamina gets nothing", por membro;
- os testes de `placeDrop` :311-419, que fixam o fall-through entre candidatos;
- PTY13 e PXP4 (SPEC :2756-2757), que descrevem a divisão de Gold e o loot por membro.

**Nenhum teste fixa ainda** estes pontos de falha que o EXP-09-1 mostrou no modelo:
- (a) um sobrevivente inelegível bloqueia o Gold e o loot de **todos** e não faz sorteio de identidade;
- (b) um esgotado que **cai** deixa de bloquear, e as recompensas seguintes deslocam a posição do fluxo (13 diferenças de identidade em n2 ×1 `synA`, estudo §3.1);
- (c) a capacidade do pool encolhe na queda, e o loot novo que não cabe é perdido;
- (d) a paridade solo com o pool sem slots só vale enquanto nenhum skip por espaço acontece (0 no conteúdo autorado; I fora dele).

## 5. Solução proposta
No assignment da fatia que implementar o contrato revisado, depois das emendas versionadas do Diretor, substituir PXP3, PXP4, PTY13 e os testes de fall-through por:
1. **D1 no pool** (extensão de PXP3):
   - um sorteio de identidade por queda de abate recompensado coletivamente, e nenhum quando o abate é bloqueado;
   - a identidade não muda com a Loot Policy, com a ocupação do pool nem com a forma de contar a contribuição (OD-6; decidida, ver §5a);
   - o fixture usa **item elegível à raridade**: um item não elegível não consome sorteio e não pode mostrar diferença.
2. **Bloqueio coletivo** (substitui PXP4 e a regra D):
   - um sobrevivente com Stamina zero faz que nenhum membro receba Gold ou loot, e não há sorteio;
   - um membro caído não bloqueia (regra A com a regra 8);
   - XP e skills dependem de F-09-11 e OD-16;
   - "a recompensa volta quando o esgotado cai" **só entra como teste depois da OD-15**.
3. **PTY9 com Stamina esgotável:** n = 1 com o pool é igual ao solo de ouro, posição de fluxo incluída. Se o pool sem slots valer para o solo (OD-14), o teste é o mesmo; se não valer, o solo fica como está.
4. **PXP6/PTY10 com pool que encolhe:** a partição k ∈ {1, 5, 30} dá o mesmo resultado numa corrida com um membro que esgota, cai e desbloqueia o outro.
5. **Conservação** (propriedade):
   - colocado + perdido por capacidade + inelegível = caído;
   - pool = colocado;
   - Gold depositado + sem dono (abates bloqueados) = ΣG.
6. **Capacidade depois da queda** (regras 5 e 6 e D-PO-3, PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`):
   - a queda de um membro tira a contribuição dele, e a **redução de capacidade** nunca remove item já coletado. O que a penalidade de morte faz com o armazenamento esperava a OD-12 (fechada; ver §5a);
   - com a carga acima da nova capacidade, o estado é válido e a capacidade disponível é 0 (exemplo do comentário citado pelo PO, contexto: carga 900, capacidade 1000, a queda do Druid tira 300 → retido 900, capacidade 700, disponível 0);
   - toda queda nova que não cabe é rejeitada, inclusive enquanto a carga estiver acima da capacidade;
   - a partição k ∈ {1, 5, 30} continua igual com a carga acima da capacidade.
7. **Suprimentos independentes** (D-PO-3): consumir ou carregar suprimentos não muda a capacidade compartilhada disponível. Mover loot para outro lugar não é ação ratificada (RIP-0021 §6); acrescentá-la seria decisão nova do PO; não entra neste teste. O valor da contribuição já está fixo em 100% (§5a); resta só a capacidade dos suprimentos (OD-6r). O teste fixa a independência.

### 5a. Atualização pela ratificação do PO e pelo GO do R&D-10 (2026-12-04 02:11 UTC)
Fontes aceitas: GO do R&D-10 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`) e ratificação do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`). Nenhum item do §5 sai; os itens que esperavam decisão ficam fixos assim:
- **Ponto de avaliação (itens 2 e 4):** "Collective reward eligibility must be evaluated at the deterministic kill/reward processing point." O teste do item 2 fixa a avaliação no ponto de processamento do abate, na ordem do tick (como a regra A), e o item 4 prova que a partição k ∈ {1, 5, 30} não muda esse ponto.
- **Morte (itens 2 e 6):** "HP zero means death." Na leitura do laboratório (I), morte é a queda por vida zero (`PHASE_4_SPEC.md` :1382). OD-1 fechada.
- **Contribuição (item 6):** "Each living character contributes 100% of total carrying capacity." O teste usa a Capacity total de cada sobrevivente, sem descontar equipamento nem suprimentos (variante `full` do EXP-09-1).
- **Penalidade de morte (item 6):** "Death penalties apply exclusively to the deceased character. Shared Gold and previously collected loot remain preserved." Item 6 ganha a asserção: a queda de um membro não remove Gold nem item do armazenamento compartilhado. OD-12 fechada.
- **Bloqueios (item 2, novo 2b):** "Automation cannot override reward eligibility or carrying capacity." Com qualquer ação (CONTINUE, ALERT, STOP_HUNT), um abate bloqueado coletivamente não deposita Gold, XP nem loot, e uma queda que não cabe é rejeitada. Os padrões aprovados entram como teste de configuração da RIP-0021, não desta.
- **Desbloqueio quando o esgotado cai (item 2):** deixa de esperar a OD-15. Na Review HIGH do R&D-10 a OD-15 virou informação ao PO: é consequência das regras aprovadas A (o caído sai das recompensas) e 8 (elegibilidade coletiva **dos sobreviventes**). O teste pode ser escrito: com CONTINUE ou ALERT, quando o esgotado cai, os sobreviventes elegíveis voltam a receber a partir do abate seguinte à queda, na ordem do tick.
- **Continuam esperando o PO:** o item 3 no solo (OD-14), XP e skill no bloqueio (OD-16; o ponto de avaliação já está decidido), e a capacidade dos suprimentos do item 7 (OD-6r). Lista: `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md`.

### 5b. Conciliação com o contrato final do PO (2026-12-04 12:14 UTC)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, que adota o comentário `7411129409` como registro (PF-1..PF-11 = itens (1)..(11); texto literal em `CLAUDE.md`; mapeamento em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0). Nenhum item do §5 sai; cada um muda assim:
- **Item 1, D1 no pool, com filtros (PF-9):** o sorteio de identidade acontece antes do filtro e não depende dele. Um filtro que recusa o item não pode consumir nem pular sorteio (Diretor: "preserve RNG draw schedule"). O teste fixa a posição do fluxo com dois filtros diferentes sobre o mesmo abate. Base: no EXP-09-1, D1 já era invariante à política (0 diferenças de identidade).
- **Item 2, bloqueio coletivo (PF-6, PF-8):**
  - um sobrevivente com Stamina zero bloqueia Gold, XP e loot coletivos;
  - o **progresso de skill é individual** (PF-8): no mesmo abate bloqueado, um membro elegível continua treinando e o esgotado não treina. Era leitura (I) da alternativa (c) da OD-16; **confirmada às 13:51** pelo registro `7413300443`: "individual Skill subject to existing individual eligibility";
  - os testes de desbloqueio do §5a continuam.
- **Item 3, solo (PF-10):** o solo mantém as bolsas de hoje. Dois testes, como pede o Diretor ("preserve legacy behavior where new policy does not trigger and explicitly version/test intentional differences"):
  - **sem bloqueio disparado:** o resultado é **igual** ao solo de ouro atual, posição do fluxo incluída;
  - **com bloqueio disparado** (por exemplo Stamina → STOP_HUNT): a diferença é a esperada e fica fixada num golden **versionado**.
  - Se a recusa de início sem Stamina (PF-7) valer também no solo (leitura (I) a confirmar), o "solo sem bloqueio" exclui o caso de início com Stamina zero. *(Fechado às 13:51 pela PDR-2; ver §5c, emenda 8.)*
- **Item 4, partição com capacidade dinâmica (PF-3) — APROVADO pelo Diretor às 12:54** (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`: "RIP-0018: approve the additional dynamic capacity partition-invariance regression test. Dynamic carrying capacity must depend on the effective character level at the deterministic simulation point, not on database persistence boundaries. The Architect must resolve exact event ordering."): a partição k ∈ {1, 5, 30} dá o mesmo resultado numa corrida em que um membro **sobe de nível com o armazenamento no limite**. É o caso construído do EXP-10-3 (`evidence/EXP-10-3/dyncap-micro.tsv`): se a capacidade ler o Base Level **gravado no fim do avanço**, o caso muda com k; se ler o nível do XP acumulado na ordem do tick, não muda. A escolha da leitura é do Architect/Validar ("dynamic capacity event ordering"); o teste é obrigatório em qualquer escolha. No conteúdo, as 90 corridas do EXP-10-3 não mostraram diferença, então o teste precisa do caso construído.
- **Item 5, conservação, com wipe e transferência (PF-1, PF-5):**
  - num **wipe total**, o armazenamento coletivo é preservado: colocado = transferido;
  - depois da caçada, Gold e loot compartilhados vão ao armazenamento **da conta**; a transferência repetida (nova tentativa, avanço duplicado) acontece uma vez só, com ID de operação coletiva determinístico (Diretor: "deterministic idempotent collective operation IDs").
- **Item 6, capacidade depois da queda ou da saída (PF-2, PF-3, PF-4):**
  - a saída tira a contribuição como a morte, e **quem sai não leva parte** do armazenamento;
  - a contribuição que sai é a do nível atual do membro, não a do início;
  - a morte aplica as regras atuais às bolsas **individuais** do morto: sem Full Bless, perde a Gold Pouch e a Loot Pouch comum; com Full Bless, mantém (`MASTER_DEVELOPMENT_ROADMAP.md` §4); o armazenamento compartilhado não é tocado (02:11 e PF-4). Na party, pelas regras 3 e 7 de 01:14, as bolsas individuais do membro não recebem loot nem Gold da caçada; o teste precisa semear conteúdo nelas, ou registrar que a regra pode não ter efeito na party. O laboratório não decide qual.
- **Item 7, suprimentos:** sem mudança.

Os testes de configuração dos bloqueios (fotografia no início, motivo explícito do fim, recusa de início sem Stamina) são da RIP-0021, não desta.

### 5c. Emendas da ratificação do Diretor (2026-12-04 13:51 UTC)
**Fonte aceita:** mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM`, com o registro `7413300443` adotado por ela. As decisões ADR-027 do PO (PDR-1, PDR-2, PDR-3 e F2) vêm do comentário `7413057148` (13:33), adotadas pela mensagem ("including" não é exaustivo); as propostas do Diretor nesse comentário são contexto. Texto literal das três em `CLAUDE.md`.

**O que muda:** os §5a e §5b passam a **APPROVED WITH AMENDMENTS**. O registro aceita os acréscimos e os controles negativos ("accept reported regression additions and negative controls"). As emendas abaixo **prevalecem** sobre o §5, o §5a e o §5b onde houver diferença. Os testes de invariância à partição e de compatibilidade solo já aprovados ficam como estão ("Preserve all approved partition-invariance and solo compatibility tests").

1. **Rejeição por capacidade não suprime XP nem Gold.**
   Regra: "capacity rejection does not suppress eligible XP/Gold; only rejected loot is wasted".
   Teste: num abate elegível com o armazenamento cheio, XP e Gold entram normalmente; só o item que não cabe é desperdiçado. Vale para o item 2 e para o 2b do §5a: o "abate bloqueado" de lá é o bloqueio por **elegibilidade**, não por capacidade.
2. **Saída voluntária.**
   Regra: "Voluntary leave removes capacity without death penalty".
   Teste (item 6): quem sai tira a contribuição de capacidade e mantém as bolsas individuais intactas; nenhuma regra de morte se aplica.
3. **Morte.**
   Regra: "death applies existing individual pouch/Full Bless rules only".
   Teste (item 6): sem Full Bless, perde a Gold Pouch e a Loot Pouch comum; com Full Bless, mantém. O armazenamento compartilhado não é tocado.
   Leitura (I) do "only": só as bolsas individuais, nunca o compartilhado. As outras regras atuais de morte (perda de XP, fim da caçada do morto; `MASTER_DEVELOPMENT_ROADMAP.md` :129-130) não são testadas aqui. Se o Architect vir ambiguidade, vai ao PO.
3b. **Skill individual.** O registro aceita "individual Skill subject to existing individual eligibility": o §5b item 2 deixa de ser leitura; o esgotado não treina (`DECISIONS.md` :1360).
4. **Conservação do loot gerado elegível.** Substitui a primeira linha do item 5 do §5 ("colocado + perdido por capacidade + inelegível = caído").
   - Regra: "generated = admitted + filter-rejected + capacity-wasted, measured by quantity/identity as applicable".
   - Teste: em cada corrida, **gerado = admitido + recusado pelo filtro + desperdiçado por capacidade**, por quantidade nos empilháveis e por identidade nos itens com instância (leitura do laboratório de "as applicable").
   - Isto fecha a lacuna X14 do R&D-11: a recusa do filtro tem termo próprio.
5. **Custódia no fechamento.**
   - Regra: "at close admitted = Depot-transferred + durable pending loot, with exactly-once custody and subsequent claim conservation".
   - Teste no fechamento: **admitido = transferido ao Depot + pendente durável**. Cada item fica em exatamente um dos dois.
   - Teste no resgate posterior: **pendente antes = resgatado + pendente depois**.
   - Se o Depot estiver cheio, o loot fica pendente, sem transbordar (ADR-027 PDR-1: "retain unclaimed loot when Depot is full; no overflow into Depot").
   - O wipe do §5b item 5 ("colocado = transferido") passa a ser **admitido = transferido ao Depot + pendente durável**.
6. **Oportunidades inelegíveis.**
   - Regra: "Ineligible reward opportunities tracked separately without introducing identity RNG draws".
   - Teste: um abate bloqueado por elegibilidade fica registrado à parte (a forma, contador ou outra, é do Architect), e a posição do fluxo de identidade fica igual à de uma corrida sem esse registro. Coerente com D1 (sem candidato, sem sorteio).
   - Substitui o termo "inelegível" da antiga identidade do item 5.
   - A linha do Gold do item 5 (Gold depositado + sem dono = ΣG) continua; o "sem dono" é a parte de Gold dessas oportunidades.
7. **Controles negativos novos** (campo 17):
   - resgate duplicado de loot pendente;
   - loot pendente perdido.
   Os do §5b continuam: filtro que pula sorteio, dependência do nível gravado e transferência duplicada. O registro os repete ("filter RNG skipping, persisted-level dependence, duplicate transfer/claim, and lost pending loot").
8. **Decisões ADR-027 do PO:**
   - **Dois gatilhos do bloqueio de capacidade (PDR-3):** "trigger capacity blocker both when available capacity reaches zero and when a filter-accepted drop cannot fit". Testes:
     - o bloqueio dispara quando a capacidade disponível chega a zero, mesmo sem queda rejeitada;
     - dispara quando uma queda **aceita pelo filtro** não cabe, com capacidade disponível > 0;
     - uma queda **recusada pelo filtro** não dispara (consequência de "filter-accepted" na PDR-3).
   - **Gatilho "disponível chega a zero" e partição (proposta do laboratório, X15 do R&D-11):** o item 4 inclui uma corrida em que a ordem da subida de nível decide se e quando o gatilho dispara (a queda cabe ou não; a disponível chega ou não a zero) e outra em que a queda de um membro leva a disponível a zero, com k ∈ {1, 5, 30} igual. O ponto exato de avaliação e a deduplicação dos alertas são do Architect ("exact capacity stop boundaries").
   - **Loot Pouch solo cheia (PDR-3):** "full solo Loot Pouch also counts". Teste: no solo, a Loot Pouch cheia dispara o bloqueio de capacidade.
     - Com o padrão ALERT, a trajetória (sorteios, loot, XP) continua igual ao solo de ouro, e o alerta é a diferença intencional e versionada. Leitura (I) a conferir pelo Architect.
     - Item 3 (solo) preservado.
   - **Party Loot Policy independente (F2):** "independent Party Loot Policy scoped to Game Account". Teste do item 1: o filtro da party é a política da Game Account. Mudar a Loot Policy de um personagem não muda o filtro da party, e vice-versa. O sorteio continua antes do filtro.
   - **Custódia do loot pendente (PDR-1):** emenda 5.
   - **Recusa de início no solo (PDR-2)** é teste de configuração da RIP-0021, não desta: "refuse solo start at zero stamina under END; permit ALERT/CONTINUE. Existing party start refusal remains." Muda o "solo sem bloqueio" do item 3 do §5b. Leitura (I): o início com Stamina zero sai do conjunto de paridade com END (recusa) e também com ALERT (o bloqueio dispara o alerta, diferença versionada); só com CONTINUE ficaria, em tese, na paridade. As transições de alerta são do Architect.

**Não decidido aqui (Architect/Validar, pelo comentário `7413057148` de 13:33, contexto):** transições e deduplicação determinísticas dos alertas, fronteiras exatas de parada da capacidade, ciclo de vida da custódia pendente (resgate idempotente, purge, isolamento), ordem de travas.

### 5d. Reconciliação final do PO e PDR-6 (2026-12-04 14:26 UTC)
**Fonte aceita:** mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`, com os registros `7414325253` (reconciliação final) e `7414220866` (PDR-6) adotados por ela. Texto literal em `CLAUDE.md`. O registro aceita o §5c ("Accept reported RIP-0018 §5c HIGH READY") e mantém o `APPROVED` e o HOLD de implementação. O §5d **prevalece** sobre o §5 a §5c onde houver diferença.

1. **Equipamento e suprimentos na capacidade individual** (fecha a OD-6r): "equipment and supplies share each character's existing individual capacityFor budget; full living-member capacity contributes independently to shared party loot".
   - Teste (item 4): a capacidade compartilhada é **Σ `capacityFor(nível efetivo)` dos vivos**, cheia, igual com qualquer carga individual de equipamento e suprimentos. Uma variante com mochila individual pesada dá o mesmo pool.
   - Controle negativo novo: um modelo "líquido" (capacidade − carga própria) é pego por essa variante.
   - A carga individual (equipamento + suprimentos) continua limitada pelo `capacityFor` do personagem, como hoje; o loot compartilhado não entra nela.
2. **Loot pendente fora da capacidade individual:** "pending loot outside individual capacity". Teste (emenda 5): ter loot pendente não reduz a capacidade individual de nenhum personagem.
3. **Saída voluntária adiada** (fecha a OD-8): "Voluntary individual departure during active hunt deferred until after Phase 4; preserve future architectural compatibility without exposing feature".
   - O teste de saída do item 6 e da emenda 2 sai da Fase 4 e fica registrado para quando a saída existir.
   - Teste novo da Fase 4: nenhuma rota, comando ou UI expõe a saída voluntária durante uma caçada ativa (controle de que a função não vaza). A forma da compatibilidade futura é do Architect.
4. **Gold para o BANK** (fecha a OD-10 para o Gold): "Gold to BANK". Teste (linha do Gold do item 5): o Gold depositado da caçada entra no BANK exatamente uma vez no fechamento, pelo mesmo ID de operação coletiva; aplicado duas vezes é pego.
5. **Loot pendente bloqueia novo início** (fecha a N1): "Pending loot must be fully claimed before starting another hunt. This supersedes ADR-027 rev2 PDR-5 interpretation permitting start with pending loot." Testes, pela interpretação do Diretor no mesmo registro ("subject to exact contract review"):
   - com loot pendente, o início de caçada é recusado **em toda a Game Account**, solo e party;
   - a checagem é atômica sob o protocolo de travas validado;
   - na recusa, nenhum resgate e nenhuma corrida são criados;
   - um resgate parcial mantém o bloqueio;
   - o resgate completo libera o início, sujeito aos outros portões;
   - resgate e início concorrentes: exatamente um dos resultados válidos, nunca corrida com pendente (teste de concorrência);
   - nada é descartado ou expira automaticamente ("No automatic discard or expiry").
6. **Mantidos:** consumo e elegibilidade individuais de Stamina; Premium por membro; política dos bloqueios como snapshot da conta. Os testes desses itens ficam como estão.
7. **Bloqueios de suprimento (PDR-6)** são testes da RIP-0021 (§5d de lá). Aqui só a consequência, leitura (I) de "deterministic end-of-tick termination": um bloqueio de suprimento não muda XP, Gold nem loot da party até o fim do tick em que dispara.

## 6. Alternativas consideradas
- **Não fazer nada agora** (só os testes que a fatia escrever por conta própria): é válido enquanto o PO pede para aguardar o GO de implementação revisada. O risco é a fatia reaproveitar os testes por membro e deixar o bloqueio coletivo e a partição com queda sem cobertura.
- **Reaproveitar PXP3/PXP4 editando os valores esperados:** é enganoso, porque esses testes fixam a divisão e o portão por membro, que deixam de existir.
- **Teste por golden de corrida inteira:** é frágil a mudanças legítimas de conteúdo.

## 7. Evidência experimental
EXP-09-1, `evidence/EXP-09-1/` (sha256 em `HASHES.txt`):
- `parity.tsv` `1fd9c31c…c44f`: 40/40;
- `partition.tsv` `89fc55db…81a3`: 15/15, das quais 4 com bloqueio, queda e desbloqueio na mesma corrida;
- `invariance.tsv` `a5f00e86…49ac`:
  - 0 diferenças entre o pool e o contrato atual em 94.684 comparações, das quais 16.100 de itens elegíveis à raridade;
  - 0 diferenças entre `full` e `net` e entre políticas, também em 16.100 elegíveis cada;
  - 13 diferenças só no desbloqueio por queda;
  - conservação 160/160;
- `stamina.tsv` `dce7f69e…a1d7`;
- recorte determinístico `grid9-det.json` `0e8720e4…7178`.

EXP-10-3, `evidence/EXP-10-3/` (sha256 em `HASHES.txt`), para o §5b item 4:
- `dyncap-micro.tsv` `70774154…eb1f`: caso construído; a leitura do nível gravado no fim do avanço muda com k;
- `dyncap-partition.tsv` `92e7f12b…57c6`: 90/90 iguais em k no conteúdo, nas quatro leituras.

É um modelo de laboratório sobre as funções puras reais.
- **R&D-12 (EXP-12-1, saídas de 2026-12-04 14:42–14:46 UTC, modelo de laboratório, não medida do GI):** exercitados numa liquidação sobre o motor real: emenda 4 (conservação com o termo do filtro), emenda 5 e PDR-1 (Depot + pendente no fechamento e resgates), emenda 6 (inelegíveis sem sorteio), PDR-3 (ZERO, NOFIT e Loot Pouch solo), OD-6r (capacidade cheia), Gold no BANK e a guarda de início sobre o pendente; partição 1.200/1.200. Negativos do campo 17 **rodados**: D3 no pool (sortear numa queda de abate bloqueado; no EXP-12-1, "sorteio para registrar inelegíveis"), filtro que pula sorteio, transferência (Gold) duplicada, resgate duplicado, pendente perdido no fechamento, capacidade líquida, início sem guarda e NOFIT disparado por recusa do filtro (todos pegos pelo oráculo próprio), nível gravado (casos X15, `micro`) e início concorrente com fechamento ou resgate (`conc`, modelo abstrato). **Não rodados**: portão por membro (coberto pelo EXP-09-1) e expiração automática do pendente (o modelo não tem tempo de expiração). Várias identidades corretas valem **por construção** do modelo (autoconsistência, não prova): pool independente da carga, conservação do resgate e "nenhum resgate nem corrida criados na recusa". O resultado que transfere: cada negativo muda o seu oráculo e **nenhum** muda a partição (F-12-04). Estudo `studies/RD-12_FINAL_EXPERIMENTS.md` §2–§4.

## 8. Benefícios esperados
- **Medido:** nenhum ganho de jogo; só testes.
- **Estimado:** uma regressão do bloqueio coletivo, de D1 no pool, da paridade solo ou da conservação falha em teste.

## 9. Complexidade computacional
Nenhuma em tempo de execução.

## 10. Compatibilidade com regras LOCKED
- Fixa as regras 2–6 e 8 do PO, a regra A e PTY9.
- Os testes atuais que contradizem essas regras (PXP3 :83, PXP4 :101 e os testes de fall-through) só saem com as emendas versionadas do Diretor.

## 11. Determinismo e RNG
- Os testes só observam; nenhum sorteio novo.
- **Skill:** pelo PF-8 o progresso de skill é individual, fora do bloqueio coletivo; o teste do item 2 (§5b) cobre isso.
- **Fora do escopo desta RIP:** o portão coletivo **durante a corrida** (XP no motor, `progression.ts` :461-466, :477, :557-562) é F-09-11: o **ponto** foi decidido (GO de 02:11); a **forma** no motor segue ESCALATE_PRINCIPAL.

## 12. Risco de regressão solo e party
- **Nenhum:** são só testes.
- O solo VERIFIED é o oráculo do item 3 **onde nenhum bloqueio dispara**. Onde dispara (PF-10), o oráculo é um golden **versionado** novo, porque a mudança é não exata (RIP-0021 campo 12, proposta de processo da RIP-0009).

## 13. Licença
Nada externo.

## 14. Sistemas afetados e dependências
Afeta os testes de `hunt` e `items`. Dependem de:
- as emendas versionadas do Diretor;
- a fatia que implementar o contrato revisado;
- a forma de F-09-11 no motor (ESCALATE_PRINCIPAL; ponto decidido);
- as decisões técnicas do Architect/Validar: ciclo de vida da custódia, ordem dos eventos da capacidade dinâmica (item 4), semântica dos filtros (item 1);
- nenhuma pergunta de PO desde 14:26 (campo 18); antes: as leituras (I) do campo 18 e, mais cedo, OD-6r, OD-14, OD-16.

## 15. Fase ou fatia recomendada
Fase 4 R4, na primeira fatia do contrato revisado. O PO pediu para preservar o trabalho atual e "await revised implementation GO".

## 16. Critérios de aceite
- Cada item do §5 tem um teste que falha quando a propriedade quebra.
- Os testes atuais superados são removidos ou reescritos só junto com a emenda que os supera.

## 17. Testes exigidos
- **Positivos:** os itens 1 a 7 do §5.
- **Negativos:**
  - um D3 de laboratório (sorteia num abate bloqueado) é pego pela posição do fluxo, com item elegível à raridade;
  - um portão por membro (o contrato antigo) é pego pelo bloqueio coletivo;
  - um filtro que consome ou pula sorteio é pego pela posição do fluxo (item 1, §5b);
  - a capacidade lida do Base Level gravado no fim do avanço é pega pelo caso construído A do EXP-10-3 (item 4);
  - uma transferência para a conta aplicada duas vezes é pega pelo ID de operação coletiva (item 5).
  - um resgate duplicado de loot pendente é pego pela conservação do resgate (§5c, emenda 5);
  - um loot pendente perdido é pego por admitido = transferido ao Depot + pendente durável (§5c, emenda 5).
  - um pool calculado com a capacidade líquida (capacidade − carga própria) é pego pela variante de mochila pesada (§5d item 1);
  - um início de caçada aceito com loot pendente, inclusive na corrida concorrente com o resgate, é pego pelo guarda de início (§5d item 5);
  - um descarte ou expiração automática do pendente é pego pela conservação do resgate (§5d item 5);
  - um Gold depositado duas vezes no BANK é pego pelo ID de operação coletiva (§5d item 4).
- **Delta de aceite da fatia 5 (Diretor, 15:38).** Fonte: aceite do R&D-12 pelo Diretor (mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`, 15:39; registro `7416169895` do PR #144). Texto literal: "Slice5 acceptance delta: positive-to-zero supply transitions across CONTINUE/ALERT/END and partitions 1/5/30; initial zero silent, replenishment rearm, failed-use negative control; exact END trigger tick with no later rewards/progression and prefix replay parity; independent conservation/custody/start-guard negative controls; deterministic capacity alert dedup/rearm and death-induced zero tick; fix slot/mana reserve configuration in goldens; ammunition and mid-advance replenishment coverage required." É requisito de aceite da fatia 5 no GI ("Fold only missing acceptance requirements into current PR144 correction cycle"), não GO de implementação. O que muda nos testes acima: os controles negativos de conservação, custódia e guarda de início são **independentes** (cada um com o seu oráculo; a partição sozinha não os pega, F-12-04); o tick do ZERO causado pela queda de um membro entra no item 4 (F-12-06). "Preserve existing ADR027 I9/READ COMMITTED guard protocol; lab alternatives do not authorize redesign": o teste de concorrência da guarda segue o protocolo do ADR-027; o modelo do F-12-07 não propõe outro.

## 18. Decisões de PO necessárias
**Nenhuma** desde 14:26. O registro `7414325253` fechou as que restavam: OD-8 (saída adiada para depois da Fase 4), OD-10 para o Gold (BANK), OD-6r (equipamento e suprimentos na capacidade individual; capacidade coletiva cheia e independente) e a N1 (loot pendente bloqueia novo início). Lista: `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0b. Ficam com o Architect/Validar: custódia pendente e ordem de travas do guarda de início, ordem da capacidade dinâmica, semântica dos filtros, fronteiras de parada e deduplicação dos alertas.

*Histórico:* às 13:51 restavam OD-8 e OD-10 para o Gold; às 02:11 os itens 2, 3 e 7 dependiam de OD-6r, OD-14 e OD-16; às 12:40 pediam confirmação OD-16(c), PF-7 no solo, OD-10 e OD-8.

## 19. Complexidade de implementação
S–M. Necessidade (AGENTS.md §12): cada teste vem de uma regra aprovada pelo PO ou de uma propriedade já exigida (PTY9, PXP6). Sem código de produção.

## 20. Resultado da revisão independente
- R&D-08: Review HIGH, rodada 3 READY (versão anterior).
- R&D-09: Review HIGH (`ccgs-code-reviewer`) do R&D-09: rodada 1 CHANGES_REQUIRED (4 MAJOR: regras inventadas na RIP-0021; portão coletivo no motor omitido; métrica do excedente mal atribuída; índice sem os achados que não viraram RIP; mais 13 MINOR), corrigidos; rodada 2 **READY** (3 MINOR e 3 NIT de texto, corrigidos antes da entrega). NECESSARY_CODE: PASS. Pendências: emendas do Diretor; OD-1, OD-6 (reduzida), OD-12, OD-13, OD-14, OD-15, OD-16; F-09-11. Rodada 3 (regras finais de capacidade): CHANGES_REQUIRED (1 MAJOR: invariantes que fechavam a OD-12 e parte da OD-13; 3 MINOR), corrigida; rodada 4 **READY**.
- R&D-10 (§5a e campo 18): Review HIGH (`ccgs-code-reviewer`) rodada 1 CHANGES_REQUIRED (2 MAJOR, 17 MINOR, 13 NIT; aqui: OD-15 como dependência e campos desatualizados), corrigida; rodada 2 CHANGES_REQUIRED (1 MAJOR fora desta RIP; aqui: §5a não declarado como posterior à aprovação, rastreio de F-10-04 e NITs de texto), corrigida; rodadas 3 e 4 corrigidas, rodada 4 **READY**. NECESSARY_CODE: PASS.
- Alinhamento final (12:14): Review HIGH (`ccgs-code-reviewer`) rodada 1 CHANGES_REQUIRED (1 MAJOR: OD-13r(c) e OD-6r davam-se como decididas; 9 MINOR, 10 NIT), corrigida; rodada 2 **READY** (2 NIT de coerência, corrigidos antes da entrega). NECESSARY_CODE: PASS.
- R&D-12 (14:26, §5d e campo 7): Review HIGH (`ccgs-code-reviewer`) rodada 1 CHANGES_REQUIRED (2 MAJOR: guarda da conta inteira atribuída ao PO; cobertura exagerada e checks por construção; 8 MINOR; 5 NIT), corrigida; rodada 2 **READY** (6 NIT, corrigidos antes da entrega). NECESSARY_CODE: PASS.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 23:58 | `DISCOVERED` | Laboratório | F-08-04, F-08-05 |
| 2026-12-03 23:58 | `RESEARCHED` | Laboratório | leitura de `party-rewards.ts`, `run.ts` :1533-1595, notas da fatia 4 §5, design :80-84 |
| 2026-12-03 23:58 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-08-1 |
| 2026-12-04 00:18 | `REVIEWED` | Review HIGH (rodada 3 READY) | R&D-08 |
| 2026-12-04 00:20 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-08) | `studies/RD-08_REPORT.md` |
| 2026-12-04 01:20 | `RESEARCHED` | Laboratório | Retorno por mudança de semântica (protocolo §4, "volta a RESEARCHED"). A mudança veio de decisão do PO, fonte aceita (ids `…NFwDRxvL28x94sdDftGLD9` e `…6oJAMo6N5UvASqT1PWi1Bv`), não de um arquivo do `main`, que ainda não mudou. Por isso a transição é registrada aqui explicitamente. Reescrita para o contrato revisado |
| 2026-12-04 01:20 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-09-1 (rodada 1) |
| 2026-12-04 01:50 | `EXPERIMENTALLY_VALIDATED` (mantido) | Laboratório | Evidência substituída pela rodada 2 do EXP-09-1 (correções da Review HIGH rodada 1); status mantido |
| 2026-12-04 02:00 | `REVIEWED` | Review HIGH (rodada 2 READY) | campo 20 |
| 2026-12-04 02:05 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-09) | `studies/RD-09_REPORT.md` |
| 2026-12-04 02:20 | `RESEARCHED` | Laboratório | Retorno por mudança de semântica (protocolo §4): regras finais de capacidade do PO, fonte aceita |
| 2026-12-04 02:20 | `EXPERIMENTALLY_VALIDATED` | Laboratório | Mudança material pelas regras finais de capacidade do PO (fonte aceita, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`): item 6 escrito, item 7 novo, OD-7 fechada. A evidência do EXP-09-1 não muda, porque o modelo já mantinha o excedente e rejeitava o loot novo. Volta à revisão independente |
| 2026-12-04 02:33 | `REVIEWED` | Review HIGH (rodadas 3 e 4; rodada 4 READY) | campo 20 |
| 2026-12-04 02:35 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (reentrega R&D-09) | `studies/RD-09_REPORT.md` |
| 2026-12-04 02:11 | **`APPROVED`** | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`: "RIP-0018: APPROVED under revised collective reward contracts." |
| 2026-12-04 02:11 | `APPROVED` (mantido) | Laboratório | §5a e campo 18 atualizados pela ratificação do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`) e pelo ponto de avaliação do GO; nenhum item removido; revisada na Review HIGH do R&D-10 |
| 2026-12-04 02:16 | Correção de registro (laboratório) | Laboratório | **Erro de horário.** As linhas de 2026-12-04 a partir de "01:50" usaram horas estimadas, não o relógio. Pelas mensagens da thread (hora do servidor), o correto é: 01:50 → ~01:40 (correções da rodada 1); 02:00 e 02:05 → 01:45 (rodada 2 READY e entrega, mensagem de 01:45:57); 02:20 e 02:25 → ~02:00 (regras finais de capacidade e revalidação); 02:33 e 02:35 → 02:04 (rodada 4 READY e reentrega, mensagem de 02:04:55). A ordem das transições não muda; as linhas acima ficam como estavam (histórico só cresce) |
| 2026-12-04 03:03 | `APPROVED` (mantido) | Laboratório | Status passa a declarar que o §5a é posterior à aprovação e precisa da ciência do Diretor; F-10-04 entra como dependência (campo 2); NITs de texto da Review HIGH rodada 2 do R&D-10 |
| 2026-12-04 03:11 | `APPROVED` (mantido) | Review HIGH do R&D-10 (rodada 4 READY) | campo 20; §5a aguarda a ciência do Diretor |
| 2026-12-04 12:22 | `APPROVED` (mantido) | Laboratório | §5b: testes conciliados com o contrato final do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, registro `7411129409`): filtros, skill individual, solo com e sem bloqueio, partição com capacidade dinâmica (EXP-10-3), wipe, transferência idempotente, saída e Full Bless. Escrito depois do `APPROVED`; precisa da ciência do Diretor. Volta à Review HIGH |
| 2026-12-04 12:36 | `APPROVED` (mantido) | Laboratório | Correções da Review HIGH: status explica por que não volta a `RESEARCHED`; prefixo PF-; campo 3 com a fonte de 12:14 e as âncoras; campos 11, 12 e 17; item 6 (bolsas individuais vazias na party); leituras (I) no campo 18 |
| 2026-12-04 12:40 | `APPROVED` (mantido) | Review HIGH do alinhamento final (rodada 2 READY) | campo 20; entregue ao Diretor e ao PO |
| 2026-12-04 12:54 | `APPROVED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`: aprova o teste do §5b item 4 (partição com capacidade dinâmica) e fixa o princípio: capacidade pelo nível efetivo no ponto determinístico da simulação, não pela fronteira de persistência. Os demais acréscimos dos §5a e §5b continuam aguardando a ciência do Diretor. Registrado às 12:55 |
| 2026-12-04 13:09 | `APPROVED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`: "RIP-0018: APPROVED, including dynamic capacity partition-invariance regression." O registro `7412325552` diz que o resto dos §5a/§5b "require actual text": a ciência do Diretor sobre esses acréscimos continua pendente; o texto vai no corpo da entrega do R&D-11. Registrado às 13:10 |
| 2026-12-04 13:51 | `APPROVED` (mantido; §5a/§5b **APPROVED WITH AMENDMENTS**) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM`, registro `7413300443`: §5c com as 8 emendas (XP e Gold não suprimidos pela capacidade; saída sem penalidade; morte pelas regras atuais; gerado = admitido + recusado pelo filtro + desperdiçado; fechamento = Depot + pendente durável; oportunidades inelegíveis sem sorteio; negativos de resgate duplicado e loot pendente perdido; ADR-027 PDR-1, PDR-2, PDR-3 e F2). Registrado às 13:53. Volta à Review HIGH |
| 2026-12-04 14:26 | `APPROVED` (mantido; §5c aceito) | Diretor e PO (mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`: "RIP-0018 §5c accepted. Maintain APPROVED status and implementation HOLD."; §5d pela reconciliação final (registro `7414325253`); campos 17 e 18 atualizados; nenhuma pergunta de PO resta |
| 2026-12-04 14:49 | `APPROVED` (mantido) | Laboratório (R&D-12) | Campo 7: evidência do EXP-12-1 (F-12-04, F-12-06, F-12-07); nenhum item muda |
| 2026-12-04 15:00 | `APPROVED` (mantido) | Laboratório (correções da Review HIGH do R&D-12) | Campos 7 (o que foi e o que não foi exercitado), 14 (nenhuma pergunta de PO) e §5d item 2 (sem extrapolação); nenhum item de teste muda |
| 2026-12-04 15:39 | `APPROVED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`, registro `7416169895`: "RIP-0018/0021 remain APPROVED"; campo 17 com o delta de aceite da fatia 5 |
