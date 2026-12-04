# RIP-0021 — Automação configurável de bloqueios de progressão (capacidade e Stamina): custos medidos, perguntas em aberto e a questão técnica de parar

| Campo | Valor |
|---|---|
| Status | **`APPROVED`** (2026-12-04 12:54 UTC). Diretor, via mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`, texto literal: "RIP-0021: APPROVED within the scope of the ratified PO contract. Not yet SCHEDULED." Escopo: o contrato do PO ratificado (02:11:38 e 12:14). **Não é `SCHEDULED`.** Continuam: a fronteira técnica de parada (campo 11) com o Architect/Validar e, até 14:26, as leituras (I) do campo 18 para o PO, que o registro `7414325253` fechou (§5d). Status anterior (histórico): `PENDING_PO_APPROVAL` desde 02:11 |
| Prioridade | P2. Com a elegibilidade coletiva, um bloqueio por Stamina custa 66–71% dos abates da hora no modelo, e a capacidade cheia domina o loot numa caçada idle longa |
| Natureza | VERIFICADO: as regras 6, 9 e 10 do PO e a ausência de condição de parada no código. VERIFICADO no modelo, com cargas e conteúdo sintéticos: os custos medidos. INFERÊNCIA: o efeito em conteúdo futuro |
| Revalidada em | main `ed317a8b` (2026-12-04 14:30 UTC; antes 12:35, sem commits novos desde 2026-12-03 18:20) e PR #143 head `e418e549` (aberto). As decisões do PO ainda não estão no `main` |

## 1. Identificador
RIP-0021

## 2. Achados de origem
- R&D-08: F-08-06, F-08-07, F-08-13.
- R&D-09: F-09-02, F-09-08.
- R&D-10: F-10-10 (custo do avaliador e truncagem do STOP_HUNT) e F-10-04 na parte da liquidação com bloqueios (`evidence/EXP-10-1/blockers-partition.tsv` `c860ed03…34b4`, `blockers.tsv` `56439b74…0391`, `blockers-eval.tsv` `49e70c42…8115`). Os dois sustentam o campo 11; F-10-04 também é dependência da RIP-0018.

## 3. Fontes e commits exatos
- **Decisão do PO** (fonte aceita, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`, 2026-12-04 01:14 UTC):
  - regra 6: "New loot that cannot fit is wasted.";
  - regra 9: "Players configure responses to progression blockers, including capacity exhaustion and stamina exhaustion.";
  - regra 10: "Automation settings cannot override reward eligibility or capacity restrictions.";
  - "RIP-0021 evolves into configurable progression-blocker automation."
- **Regras finais de capacidade** (fonte aceita, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`, 01:59 UTC): "Preserve collected loot after capacity reduction.", "Allow retained over-capacity states.", "Reject new loot that cannot fit.", "Independent individual supplies capacity.", "Shared loot capacity contributed by surviving members.", "Configurable progression-blocker responses."
- **Contrato final do PO** (fonte aceita, mensagem id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, 2026-12-04 12:14 UTC, que adota o comentário `7411129409` como registro; texto literal em `CLAUDE.md`): PF-6, PF-7, PF-9, PF-10, PF-11 e a direção do Diretor (fotografia no início, motivo explícito do fim, fronteira de parada com o Architect/Validar).
- **Comentário citado pelo PO às 01:14** (contexto, não fonte aceita): exemplos "alert, stop, etc."; não presumir "defaults or additional actions".
- **Regras atuais no main `ed317a8b`:**
  - `DECISIONS.md` :46-49 e :933-936: Loot Capacity cheia "does not force exit by default";
  - `DECISIONS.md` :1358-1363: Stamina zero "does not force a Hunt exit";
  - `PHASE_4_SPEC.md` :1434-1438: condição de parada sinalizada para o Design Stress Test;
  - `DOMAIN_MODEL.md` :601-605: a caçada acaba por morte, saída manual ou condição de parada configurada pelo jogador; Capacity cheia não a encerra;
  - `DOMAIN_MODEL.md` :610-613: Loot Capacity como entrada do motor, o que o código não faz.
- **Código:** nenhuma condição de parada implementada. A busca por "stop condition" em `packages/` e `apps/` dá zero ocorrências (R&D-08).
- **Referência:** nExBot `19632d4` `targetbot/looting.lua` :46, :105, :244-247 (limiar de Capacity mínima para continuar saqueando; só conceito, sem LICENSE).

## 4. O problema no GI atual
- **Não há mecanismo de resposta a bloqueio.** Os seis bloqueios ratificados pelo PO (capacidade de loot, Stamina, morte de membro, Health Potion, Mana Potion, munição) não têm resposta no código: hoje só há aviso em parte deles, ou nem isso, e a caçada continua sem recompensa.
- **Custo medido no modelo** (EXP-09-1, contrato revisado; estudo §3):
  - **Stamina:** com um sobrevivente esgotado aos 20 min, a party perde quase todo o resto da hora: 66–71% dos abates, ficando com 28,7–34,0% do Gold e 28,6–32,8% do XP. Cada outro membro gasta de 37 a 40 min de Stamina durante o bloqueio.
  - **Capacidade:** no modelo, o 1º loot perdido chega aos 17,1 min num Knight solo só com rato (`net`), e entre 4 e 8 min com `synA`. Depois de uma queda com o pool cheio, a carga fica acima da capacidade, e o modelo recusa de 5 a 135 quedas novas.
- **Determinismo:** o motor não conhece a Stamina dos outros, a capacidade nem o pool; tudo isso é decidido na liquidação, depois do span. Responder num tick determinístico pede uma forma técnica que não existe hoje (campo 11).

## 5. Solução proposta
> *(Superado em parte pelo §5c: a OD-13r(a) foi fechada pela PDR-3.)* **Desde as regras finais de capacidade:** o bloqueio por capacidade pode durar o resto da caçada. Depois de uma queda, a carga fica retida acima da capacidade, a capacidade disponível fica em 0 e todo loot novo é rejeitado. Quando esse bloqueio começa (a primeira rejeição, o instante em que a disponível chega a 0, ou um limiar) continua sendo pergunta do PO (OD-13r(a)). No modelo, depois de uma queda com o pool cheio, há de 5 a 135 recusas por corrida com a carga acima da capacidade (§4).

O PO já decidiu o princípio (regras 9 e 10). O laboratório propõe só a **forma da especificação**. *(Escrito antes da ratificação; as ações e os padrões agora estão no §5a.)*
1. **Os bloqueios são os que o PO nomear:** capacidade esgotada e Stamina esgotada, e outros só quando o PO os nomear (OD-3).
   - Quando cada bloqueio **começa** era decisão do PO (OD-13r(a) e (b)); a OD-13r(a) foi fechada pela PDR-3 (§5c, que prevalece); o momento técnico de encerrar é do Architect/Validar (campo 11).
   - Exemplos de leitura, sem recomendação: a primeira queda que não cabe, ou um limiar de capacidade, como no nExBot.
   - O modelo usou a primeira queda que não cabe e o primeiro abate com um sobrevivente em Stamina zero só para medir.
2. *(Texto anterior; a OD-14 foi fechada às 12:14 e o §5c prevalece.)* **As respostas são as que o PO nomear.** Os exemplos do PO são "alert" e "stop". O padrão, as ações adicionais e a aplicação ao solo (OD-14) ficaram com o PO; as ações e os padrões foram ratificados (§5a), resta a OD-13r(c) e a OD-14.
3. **Invariante da regra 10**, como critério de aceite: nenhuma configuração altera quem é elegível, quanto cabe, nem o que a regra 6 manda perder. A regra 10 não limita os tipos de resposta.
4. **A forma técnica de encerrar num tick determinístico,** caso uma resposta encerre a caçada, é do Diretor ou do Architect (campo 11).

### 5a. Decisões do PO e do Diretor de 2026-12-04 02:11 UTC (fontes aceitas)
- **Ações (ratificação, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`):** "Configurable progression-blocker actions: CONTINUE, ALERT, STOP_HUNT." "ALERT means notify and continue."
- **Padrões:** "Loot capacity: ALERT. Stamina exhaustion: STOP_HUNT. Member death: ALERT. Health potions: ALERT. Mana potions: ALERT. Ammunition: ALERT."
- **Regra 10 repetida:** "Automation cannot override reward eligibility or carrying capacity."
- **Ponto de avaliação (GO do R&D-10, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`):** "Collective reward eligibility must be evaluated at the deterministic kill/reward processing point."

O que muda nesta RIP:
- os itens 1 e 2 do §5 deixam de ser "os que o PO nomear": os bloqueios são **capacidade de loot, Stamina esgotada, morte de membro, Health Potions, Mana Potions e munição**, e as ações são **CONTINUE, ALERT e STOP_HUNT**;
- **custo do padrão** (leitura do EXP-09-1, sem nova medição, **sob dois parâmetros ainda abertos**: OD-13r(d) = a Stamina de qualquer sobrevivente dispara, e o campo 11 = encerrar no tick do bloqueio): com Stamina → STOP_HUNT, a caçada termina no primeiro abate bloqueado por Stamina. No modelo isso evita os 37–40 min de Stamina gastos sem recompensa por membro e perde as recompensas que voltariam depois de uma queda (8/10 corridas n2 ×1). Com capacidade → ALERT, a caçada continua e todo loot que não cabe é rejeitado (regra 6), como já medido (5 a 135 recusas por corrida depois de uma queda);
- **emenda de contrato (Diretor, F-09-07):** `DECISIONS.md` :1358-1363 diz que a Stamina zero "does not force a Hunt exit". Leitura do laboratório: o padrão STOP_HUNT, que o jogador pode trocar, emenda essa linha; CONTINUE e ALERT mantêm o comportamento antigo;
- **campo 11 continua:** STOP_HUNT precisa encerrar num tick determinístico com a partição igual. O ponto de avaliação decidido (o processamento do abate) fixa **onde** o bloqueio é detectado, não **como** o motor ou a liquidação encerram.

### 5b. Contrato final do PO (2026-12-04 12:14 UTC)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, que adota o comentário `7411129409` como registro (PF-1..PF-11 = itens (1)..(11), texto literal em `CLAUDE.md`; mapeamento em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0).
- **Inelegibilidade (PF-6):** "stamina >0 plus existing eligibility rules for all survivors". Fecha a OD-13r(d): a Stamina de **qualquer** sobrevivente bloqueia; e a OD-3 na direção (quais regras de elegibilidade existentes contam é leitura (I)). A condição do custo do padrão (§5a) fica satisfeita na parte do PO; falta só o campo 11.
- **Início recusado (PF-7):** "refuse start if any member lacks stamina, identify member". É uma checagem no início, não um bloqueio durante a caçada.
- **Continuação configurada (PF-11):** "allow configured continuation at stamina exhaustion without collective XP/Gold/loot". É o mesmo que CONTINUE ou ALERT sobre a Stamina (rótulo da equivalência com as ações ratificadas, não detalhe a confirmar); não muda a regra 10.
- **Solo (PF-10):** "apply same configurable blocker defaults to solo". Fecha a OD-14. Se a recusa de início (PF-7) também vale para o solo não está dito: leitura (I). O Diretor: é **extensão intencional** do comportamento, não paridade byte a byte; o comportamento antigo fica onde a política nova não dispara, e as diferenças são versionadas e testadas.
- **Filtros de loot (PF-9):** "player-configurable loot filters". São configuração do jogador junto com os bloqueios (de quem é o filtro é leitura (I), dentro de "filter semantics"); um filtro não muda a capacidade nem a elegibilidade (regra 10).
- **Direção técnica do Diretor:** a configuração dos bloqueios é **fotografada no início** da caçada; o fim por bloqueio tem **motivo explícito**; o Architect/Validar resolve a fronteira de parada (campo 11).
- **Consumo durante o bloqueio (OD-2):** "Prior PO rules remain binding" → quem já ativou continua consumindo enquanto a caçada está `ONLINE_ACTIVE`. Leitura **(I)** do laboratório.
- **Granularidade da configuração (OD-13r(c)):** por Game Account, caçada, party ou personagem: o registro não escolhe ("player-configurable" e a fotografia no início não a fixam). Leitura (I), a confirmar.
- **Início dos bloqueios de capacidade e de suprimentos (OD-13r(a), (b)):** o registro não fala. O laboratório **não decide**: fica como leitura a confirmar pelo PO, ou como parte da fronteira técnica do Architect/Validar. O modelo do R&D-10 usou a primeira queda rejeitada.

### 5c. Decisões ADR-027 do PO (2026-12-04 13:51 UTC, via a ratificação do Diretor)
Prevalece sobre o §5, o §5a e o §5b onde houver diferença.
Fonte: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM` ("Incorporate the latest ADR-027 PO decisions, including both capacity blocker triggers, full solo Loot Pouch, independent Party Loot Policy and pending loot custody"); as decisões PDR-1, PDR-2, PDR-3 e F2 vêm do comentário `7413057148` (13:33), adotadas pela mensagem ("including" não é exaustivo; texto literal em `CLAUDE.md`). Fecham duas leituras (I) do campo 18 (OD-13r(a) e PF-7 no solo) e a OD-5, que vinha do §5b:
- **OD-13r(a), início do bloqueio de capacidade (PDR-3):** "trigger capacity blocker both when available capacity reaches zero and when a filter-accepted drop cannot fit; full solo Loot Pouch also counts." A recomendação do laboratório (primeira queda rejeitada) é **substituída**: são dois gatilhos, e uma recusa do filtro não dispara. A OD-13r(b) (suprimentos) continua aberta. "Uma recusa do filtro não dispara" é consequência de "filter-accepted", não frase literal.
- **PF-7 no solo (PDR-2):** "refuse solo start at zero stamina under END; permit ALERT/CONTINUE. Existing party start refusal remains." Leitura (I) de nome: END é a ação STOP_HUNT ratificada às 02:11. A recomendação do laboratório (recusar sempre) é **substituída**: no solo, a recusa só vale com a ação END.
- **OD-5, dono do filtro (F2):** "independent Party Loot Policy scoped to Game Account."
- **Loot pendente (PDR-1):** "retain unclaimed loot when Depot is full; no overflow into Depot."
Ficam com o Architect/Validar (comentário `7413057148` de 13:33, contexto): transições e deduplicação dos alertas, fronteiras exatas de parada da capacidade, ciclo de vida e padrões do filtro da conta.

### 5d. PDR-6 e reconciliação final do PO (2026-12-04 14:26 UTC)
Prevalece sobre o §5 a §5c onde houver diferença. Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`, com os registros `7414220866` (PDR-6) e `7414325253` (reconciliação final) adotados por ela; texto literal em `CLAUDE.md`.
- **OD-13r(b), bloqueios de suprimento (PDR-6):** "HEALTH_POTIONS, MANA_POTIONS and AMMUNITION blockers trigger only on a positive-to-zero resource transition, in solo and party. Starting at zero does not trigger these blockers or refuse start on their account, regardless of CONTINUE/ALERT/END. Remaining at zero does not retrigger; replenishment followed by exhaustion triggers again." A mensagem do Diretor corrige a recomendação anterior do laboratório ("quando o slot não consegue disparar"): "Do not wait for a failed supply-use attempt." O gatilho é a **transição** do recurso de positivo para zero, não uma tentativa de uso que falha. Resposta: a configurada, com "deterministic end-of-tick termination semantics". "Stamina and capacity rules unchanged."
- **OD-13r(c), granularidade:** "blocker policy account snapshot": a política é da Game Account, fotografada no início.
- **OD-2 e OD-3:** "Existing individual stamina consumption/eligibility and Premium rules retained": o consumo e a elegibilidade individuais de hoje continuam; Premium por membro.
- **Loot pendente bloqueia novo início:** "Pending loot must be fully claimed before starting another hunt." É uma nova recusa de início, ao lado da PF-7/PDR-2. Os testes de custódia e de concorrência estão na RIP-0018 §5d item 5; aqui só a ordem dos portões no início, que é do Architect.

## 6. Alternativas consideradas
Registradas, não recomendadas:
- **Não fazer nada** (manter só o aviso e o `loot-skipped` de hoje): contraria a regra 9 aprovada pelo PO, então não é uma alternativa aberta.
- **Troca automática por valor** (a antiga opção c) e **overflow para outro lugar** (a antiga opção d): ficam fora das ações ratificadas (CONTINUE, ALERT, STOP_HUNT); só registradas. Acrescentá-las seria decisão nova do PO.
  - Se elas colidem com a regra 6 é pergunta para o PO, não leitura do laboratório.
  - A opção d abriria um caminho de transferência novo.

## 7. Evidência experimental
EXP-09-1, `evidence/EXP-09-1/` (sha256 em `HASHES.txt`):
- `stamina.tsv` `dce7f69e…a1d7`: frações, abates bloqueados, 1º bloqueio, Stamina gasta durante o bloqueio e desbloqueio por queda;
- `capacity.tsv` `4b6bc3b7…18eb`: 1º loot perdido por variante;
- `shrink.tsv` `fe4eec82…4810`: excedente e recusas com a carga acima da capacidade;
- recorte determinístico `grid9-det.json` `0e8720e4…7178`;
- EXP-08-1 `v0.tsv`, para o solo e para o contrato antigo.
- **R&D-12 (EXP-12-1 e EXP-12-2, saídas de 2026-12-04 14:42–14:46 UTC, modelo de laboratório, não medida do GI):** os testes da PDR-6 do campo 17 rodados no rastro real do motor: partição ALERT 180/180 e END 120/120, zero inicial 120/120 (garantido pela estrutura do detector; o valor está no negativo `level-boundary`, que dispara em 120/120), zero persistente 120/120, reposição 30/30 onde alcançada (F-12-01). END no meio do span: a ressimulação até o fim do tick do gatilho é invariante; detectar na fronteira do checkpoint não é (até k − 1 ticks tarde; F-12-02). Convenção do tick do evento (F-12-03). NOFIT bruto pede deduplicação (F-12-05). Sob as RIP-0014/0015: partição 1.920/1.920 e o piso muda o tick do esgotamento (F-12-08). Estudo `studies/RD-12_FINAL_EXPERIMENTS.md` §1, §2, §5.

## 8. Benefícios esperados
**Não medido.** O laboratório não estima o ganho de nenhuma resposta: o valor depende de três coisas: quando cada bloqueio começa (decidido: PDR-3 para a capacidade e PDR-6 para os suprimentos), o momento técnico de encerrar (Diretor, campo 11) e o consumo de Stamina durante o bloqueio (decidido às 14:26: as regras individuais de hoje continuam). Os custos do §4 são o que uma resposta pode evitar ou não. Um exemplo: em n2 ×1, em 8/10 corridas o esgotado cai depois e a recompensa volta, então encerrar no bloqueio também perderia essas recompensas.

## 9. Complexidade computacional
- Detectar o bloqueio na liquidação custa O(membros) por abate (um teste por membro; no laboratório, ~20 ns por abate com 6 bloqueios e 4 membros, F-10-10).
- Encerrar num tick é o campo 11.

## 10. Compatibilidade com regras LOCKED
- As regras 9 e 10 do PO autorizam o princípio.
- Na leitura do laboratório, uma resposta configurada pelo jogador continua compatível com:
  - `DECISIONS.md` :46 ("does not force exit **by default**");
  - :1358-1363 (Stamina zero não força saída) **só com CONTINUE ou ALERT**: o padrão STOP_HUNT emenda essa linha (§5a), e a emenda é do Diretor;
  - `DOMAIN_MODEL.md` :601-605 (condição configurada pelo jogador).
- As emendas versionadas são do Diretor, que decide se a SPEC :1434-1438 ("a different answer would amend that invariant") precisa de emenda formal.

## 11. Determinismo e RNG
**Questão técnica aberta para o Diretor** (classe ESCALATE_PRINCIPAL: determinismo e persistência). Se uma resposta encerrar a caçada, ela precisa encerrar num tick definido, com a partição k ∈ {1, 5, 30} igual. Hoje há duas formas:
- os dados do bloqueio viram **entrada do motor**: a Stamina restante dos atores, e a capacidade do pool, como `DOMAIN_MODEL.md` :610-613 descreve;
- ou a liquidação **trunca** o span e descarta o estado simulado depois do tick.

Evidência do R&D-10 (F-10-10, F-10-04): na liquidação do modelo, a truncagem no ponto do abate dá o mesmo tick de parada em 20/20 casos e descarta de 0 a k − 1 ticks simulados (≤ 1 com o polling de 2 s). Não cobre o estado do motor nem os bloqueios de suprimentos (`studies/RD-10_SCHEDULER_PERFORMANCE.md` §3.5–3.6).

Evidência do R&D-12 (F-12-02, F-12-03, modelo de laboratório): para os bloqueios de suprimento da PDR-6, ressimular o span do início até o fim do tick do gatilho dá o mesmo estado do motor, fluxos, XP e loot com k ∈ {1, 5, 30} (END 120/120); detectar na fronteira do checkpoint termina até k − 1 ticks depois. A questão continua ESCALATE_PRINCIPAL: a escolha entre ressimular, parar dentro do motor ou outra forma é do Architect/Validar.

Isso conversa com F-09-11: o portão coletivo de XP e de skill durante a corrida também pede estado cruzado entre atores no motor.

Sem sorteio novo. Um bloqueio que termina (o esgotado cai) desloca a posição do fluxo de identidade das quedas seguintes (F-09-03).

## 12. Risco de regressão solo e party
- **CONTINUE ou ALERT:** nenhum desfecho de recompensa muda (ALERT só notifica).
- **Resposta que encerra:** risco MÉDIO, porque toca o motor ou a liquidação (campo 11).
- **Solo (PF-10):** com o padrão Stamina → STOP_HUNT, o solo passa a terminar por padrão quando a Stamina esgota. É mudança **não exata** em código compartilhado com o solo VERIFIED; segue a proposta de processo da RIP-0009 (proposta, não regra, enquanto o Diretor não decidir). O Diretor já pediu: comportamento antigo onde a política nova não dispara, diferenças versionadas e testadas.

## 13. Licença
Só conceitos do nExBot (sem LICENSE). Nada copiado.

## 14. Sistemas afetados e dependências
- Sistemas:
  - configuração do jogador;
  - liquidação e fim da caçada;
  - UI de bloqueios;
  - `DESIGN_STRESS_TEST.md`.
- Depende de:
  - nenhuma pergunta de PO desde 14:26 (campo 18);
  - a forma técnica de encerrar (campo 11) e a **forma** de F-09-11 no motor (ESCALATE_PRINCIPAL; o **ponto** já foi decidido pelo Diretor às 02:11).
- Independe da RIP-0018; os testes dela entram junto.

## 15. Fase ou fatia recomendada
Design Stress Test, antes da fatia que tratar do fim da caçada ou da economia de loot.

## 16. Critérios de aceite
Condicionados ao momento técnico de encerrar que o Architect/Validar definir (campo 11), aos dois gatilhos de capacidade da PDR-3 (§5c) e aos gatilhos de suprimento por transição positivo → zero da PDR-6 (§5d):
- com CONTINUE ou ALERT, nenhum desfecho de recompensa muda;
- uma resposta que encerra a caçada encerra pelo caminho normal de fim, no tick que a especificação definir, com a liquidação completa até esse tick e a partição k ∈ {1, 5, 30} igual;
- nenhuma configuração muda a elegibilidade, a capacidade ou o que é perdido (regra 10).

## 17. Testes exigidos
- **Positivo:** cada resposta definida age no bloqueio definido.
- **Negativo:** uma configuração que tente recompensar um abate bloqueado, ou colocar além da capacidade, não muda nada.
- **Partição.**
- **Solo e party** (PF-10): o solo com bloqueio não disparado é igual ao solo atual; com bloqueio disparado, a diferença fica num golden versionado.
- **Fotografia da configuração:** mudar a configuração durante a caçada não muda a corrida em andamento.
- **Motivo do fim:** o fim por STOP_HUNT registra o bloqueio que o causou.
- **Início recusado (PF-7, PDR-2):** com um membro sem Stamina, a caçada de party não começa, nenhuma Activity é criada e o membro é identificado. No solo com Stamina zero, a caçada é recusada só com a ação END e começa com ALERT ou CONTINUE.
- **Gatilhos de capacidade (PDR-3):** dispara com disponível = 0 e com queda aceita pelo filtro que não cabe; não dispara com queda recusada pelo filtro; no solo, a Loot Pouch cheia dispara.
- **Bloqueios de suprimento (PDR-6)**, para HEALTH_POTIONS, MANA_POTIONS e AMMUNITION, solo e party, cada um com CONTINUE, ALERT e END:
  - **zero inicial:** a caçada começa com o recurso em zero; não dispara e o início não é recusado por ele, com qualquer resposta;
  - **esgotamento:** a contagem vai de positivo a zero; dispara uma vez, no tick da transição, com a resposta configurada; com END, o fim é no fim desse tick;
  - **zero persistente:** continuar em zero não dispara de novo (um alerta só);
  - **reposição e novo esgotamento:** voltar a positivo e chegar a zero de novo dispara outra vez;
  - **partição:** o tick do gatilho, o número de disparos e o resultado da corrida são iguais com k ∈ {1, 5, 30};
  - **controle negativo:** um gatilho por tentativa de uso que falha (o recurso em zero e o slot tentando disparar) é pego pelo teste de zero inicial e pelo de zero persistente.
- **Política fotografada da conta:** mudar a política da Game Account durante a caçada não muda a corrida (já coberto pela fotografia acima, agora na granularidade da conta).
- **Início com loot pendente:** recusado com qualquer resposta; os detalhes estão na RIP-0018 §5d item 5.
- **Delta de aceite da fatia 5 (Diretor, 15:38).** Fonte: aceite do R&D-12 pelo Diretor (mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`, 15:39; registro `7416169895` do PR #144). Texto literal: "Slice5 acceptance delta: positive-to-zero supply transitions across CONTINUE/ALERT/END and partitions 1/5/30; initial zero silent, replenishment rearm, failed-use negative control; exact END trigger tick with no later rewards/progression and prefix replay parity; independent conservation/custody/start-guard negative controls; deterministic capacity alert dedup/rearm and death-induced zero tick; fix slot/mana reserve configuration in goldens; ammunition and mid-advance replenishment coverage required." É requisito de aceite da fatia 5 no GI ("Fold only missing acceptance requirements into current PR144 correction cycle"), não GO de implementação. O que muda nos testes acima:
  - END: além do tick exato, **nenhuma recompensa nem progressão depois do gatilho** e **paridade com a reexecução do prefixo** (o estado no fim do tick do gatilho é igual ao de uma corrida que só simula até ele; F-12-02);
  - deduplicação e **rearme** determinísticos dos alertas de capacidade (F-12-05), e o tick do ZERO causado pela queda de um membro (F-12-06);
  - goldens com a configuração dos slots e do piso de mana **fixa** (F-12-08);
  - **munição** e **reposição no meio do avanço** passam a ser obrigatórias (eram as hipóteses H1 e H2 do R&D-12).

## 18. Decisões de PO necessárias
**Nenhuma** desde 14:26. Fechadas: 18.1 OD-13r(b) pela PDR-6 (transição positivo → zero); 18.1b OD-13r(c) (snapshot da conta); 18.2 OD-2 e 18.3 OD-3 (regras individuais de Stamina e elegibilidade de hoje mantidas). Antes: OD-13r(a) pela PDR-3, PF-7 no solo pela PDR-2. Lista: `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0b. Ficam com o Architect/Validar: fronteira de parada (campo 11), deduplicação dos alertas, ordem dos portões de início.

*Histórico (13:51):* 18.1 OD-13r(b); 18.1b OD-13r(c); 18.2 OD-2; 18.3 OD-3.
*Histórico (12:40):* 18.1 OD-13r(a)(b); 18.1b; 18.1c PF-7 no solo; 18.2 OD-2; pergunta de aprovação.
*Histórico (02:11):* 18.1 OD-13r (a)–(d); 18.2 OD-3; 18.3 OD-2; 18.4 OD-14.

## 19. Complexidade de implementação
L: configuração, UI, testes e, se houver resposta que encerra, a forma do campo 11. Necessidade (AGENTS.md §12): o princípio foi aprovado pelo PO (regra 9). O tamanho depende das respostas que o PO definir e da forma técnica do Diretor.

## 20. Resultado da revisão independente
- R&D-08: Review HIGH rodada 3 READY (versão anterior, "Loot Capacity cheia").
- R&D-09: Review HIGH (`ccgs-code-reviewer`) do R&D-09: rodada 1 CHANGES_REQUIRED (4 MAJOR: regras inventadas na RIP-0021; portão coletivo no motor omitido; métrica do excedente mal atribuída; índice sem os achados que não viraram RIP; mais 13 MINOR), corrigidos; rodada 2 **READY** (3 MINOR e 3 NIT de texto, corrigidos antes da entrega). NECESSARY_CODE: PASS. Pendências: OD-2, OD-3, OD-13, OD-14 (PO); forma técnica de encerrar e F-09-11 (Diretor). Rodada 3 (regras finais de capacidade): CHANGES_REQUIRED (texto), corrigida; rodada 4 **READY**.
- R&D-10 (§5a e campo 18): Review HIGH (`ccgs-code-reviewer`) rodada 1 CHANGES_REQUIRED (2 MAJOR, 17 MINOR, 13 NIT; aqui: pendência do Diretor, item (e) movido, custo do padrão condicional, campos desatualizados), corrigida; rodada 2 CHANGES_REQUIRED (1 MAJOR fora desta RIP; aqui: rastreio de F-10-04/F-10-10, O(membros), OD-13r e introdução superada do §5), corrigida; rodadas 3 (momento de agir atribuído ao PO; ações adicionais como abertas) e 4 corrigidas, rodada 4 **READY**. NECESSARY_CODE: PASS.
- Alinhamento final (12:14): Review HIGH (`ccgs-code-reviewer`) rodada 1 CHANGES_REQUIRED (1 MAJOR: OD-13r(c) e OD-6r davam-se como decididas; 9 MINOR, 10 NIT), corrigida; rodada 2 **READY** (2 NIT de coerência, corrigidos antes da entrega). NECESSARY_CODE: PASS.
- R&D-12 (14:26, §5d e campos 7, 8, 11, 14): Review HIGH (`ccgs-code-reviewer`) rodada 1 CHANGES_REQUIRED (2 MAJOR fora desta RIP; aqui: campos 8, 11 e 14 desatualizados, linha de histórico corrompida), corrigida; rodada 2 **READY** (6 NIT, corrigidos antes da entrega). NECESSARY_CODE: PASS.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 23:58 | `DISCOVERED` | Laboratório | F-08-06, F-08-07 |
| 2026-12-03 23:58 | `RESEARCHED` | Laboratório | `DECISIONS.md` :46-49, :710-712, :933-936; `DOMAIN_MODEL.md` :601-603; nExBot e Canary (conceitos) |
| 2026-12-03 23:58 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-08-1 (`v0.tsv`) |
| 2026-12-04 00:18 | `REVIEWED` | Review HIGH (rodada 3 READY) | R&D-08 |
| 2026-12-04 00:20 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-08) | `studies/RD-08_REPORT.md` |
| 2026-12-04 01:20 | `RESEARCHED` | Laboratório | Retorno por mudança de semântica (protocolo §4), vinda da decisão do PO (fonte aceita, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv`): "RIP-0021 evolves into configurable progression-blocker automation"; regras 6, 9 e 10. O `main` ainda não mudou, por isso a transição é registrada aqui. As antigas perguntas 18.1/18.2 foram substituídas |
| 2026-12-04 01:20 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-09-1 (rodada 1) |
| 2026-12-04 01:50 | `EXPERIMENTALLY_VALIDATED` (mantido) | Laboratório | Evidência substituída pela rodada 2 do EXP-09-1 (correções da Review HIGH rodada 1); status mantido |
| 2026-12-04 02:00 | `REVIEWED` | Review HIGH (rodada 2 READY) | campo 20 |
| 2026-12-04 02:05 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-09) | `studies/RD-09_REPORT.md` |
| 2026-12-04 02:20 | `RESEARCHED` | Laboratório | Retorno por mudança de semântica (protocolo §4): regras finais de capacidade do PO, fonte aceita |
| 2026-12-04 02:20 | `EXPERIMENTALLY_VALIDATED` | Laboratório | Mudança material pelas regras finais de capacidade do PO (fonte aceita, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu`): o estado acima da capacidade é retido e o loot novo é rejeitado. A evidência não muda. Volta à revisão independente |
| 2026-12-04 02:33 | `REVIEWED` | Review HIGH (rodadas 3 e 4; rodada 4 READY) | campo 20 |
| 2026-12-04 02:35 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (reentrega R&D-09) | `studies/RD-09_REPORT.md` |
| 2026-12-04 02:11 | **`PENDING_PO_APPROVAL`** | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`: "RIP-0021: approved product direction, pending detailed PO configuration decisions." |
| 2026-12-04 02:11 | `PENDING_PO_APPROVAL` (mantido) | Laboratório | §5a e campo 18 atualizados pela ratificação do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`): ações e padrões decididos; restam OD-13r, OD-2, OD-3, OD-14, OD-15; revisada na Review HIGH do R&D-10 |
| 2026-12-04 02:16 | Correção de registro (laboratório) | Laboratório | **Erro de horário.** As linhas de 2026-12-04 a partir de "01:50" usaram horas estimadas, não o relógio. Pelas mensagens da thread (hora do servidor), o correto é: 01:50 → ~01:40 (correções da rodada 1); 02:00 e 02:05 → 01:45 (rodada 2 READY e entrega, mensagem de 01:45:57); 02:20 e 02:25 → ~02:00 (regras finais de capacidade e revalidação); 02:33 e 02:35 → 02:04 (rodada 4 READY e reentrega, mensagem de 02:04:55). A ordem das transições não muda; as linhas acima ficam como estavam (histórico só cresce) |
| 2026-12-04 03:03 | `PENDING_PO_APPROVAL` (mantido) | Laboratório | Correção da linha de 02:11: a OD-15 não está mais pendente (virou informação ao PO na Review HIGH rodada 1 do R&D-10). Restam OD-13r, OD-2, OD-3 e OD-14 (PO) e o campo 11 (Diretor). Campos 2, 5, 9 e 11 ajustados pela rodada 2 |
| 2026-12-04 03:11 | `PENDING_PO_APPROVAL` (mantido) | Review HIGH do R&D-10 (rodada 4 READY) | campo 20 |
| 2026-12-04 12:22 | `PENDING_PO_APPROVAL` (mantido) | Laboratório | §5b: contrato final do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, registro `7411129409`): OD-13r(d) e OD-14 fechadas, OD-3 na direção; início recusado, continuação configurada, filtros, solo com os mesmos padrões; campo 18 reduzido a confirmações. Status mantido (sem "APPROVED" explícito). Volta à Review HIGH |
| 2026-12-04 12:35 | `PENDING_PO_APPROVAL` (mantido) | Laboratório | Correções da Review HIGH: OD-13r(c) e PF-7 no solo viram leituras (I); prefixo PF-; campo 3 com a fonte de 12:14; campos 10 e 12 conciliados com o solo (RIP-0009); revalidação 12:35. Corrige a linha anterior, que dizia "OD-13r(c)(d) fechadas" |
| 2026-12-04 12:40 | `PENDING_PO_APPROVAL` (mantido) | Review HIGH do alinhamento final (rodada 2 READY) | campo 20; entregue ao Diretor e ao PO |
| 2026-12-04 12:54 | **`APPROVED`** | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`: "RIP-0021: APPROVED within the scope of the ratified PO contract. Not yet SCHEDULED." Registrado às 12:55 |
| 2026-12-04 13:09 | `APPROVED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`: "RIP-0021: APPROVED." Registro `7412325552`: "formally APPROVED within ratified PO scope, not scheduled." Registrado às 13:10 |
| 2026-12-04 13:51 | `APPROVED` (mantido) | PO (decisões ADR-027 via a mensagem id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM`) | §5c: PDR-3 (dois gatilhos de capacidade; Loot Pouch solo cheia), PDR-2 (recusa de início no solo só com END), F2 (Party Loot Policy da Game Account), PDR-1 (loot pendente). Registrado às 13:53 |
| 2026-12-04 14:26 | `APPROVED` (mantido) | PO (PDR-6 e reconciliação final, via a mensagem id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`) | §5d: gatilho de suprimento por transição positivo → zero (registro `7414220866`); snapshot da conta, OD-2 e OD-3 fechadas (registro `7414325253`); campos 16–18 atualizados; nenhuma pergunta de PO resta |
| 2026-12-04 14:49 | `APPROVED` (mantido) | Laboratório (R&D-12) | Campo 7: evidência do EXP-12-1/12-2 (F-12-01, F-12-02, F-12-03, F-12-05, F-12-08); nenhum item muda |
| 2026-12-04 15:00 | `APPROVED` (mantido) | Laboratório (correções da Review HIGH do R&D-12) | Campos 7, 8 (início dos bloqueios e consumo decididos), 11 (evidência F-12-02; segue ESCALATE_PRINCIPAL) e 14 (nenhuma pergunta de PO); nenhum item de teste muda |
| 2026-12-04 15:39 | `APPROVED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`, registro `7416169895`: "RIP-0018/0021 remain APPROVED"; campo 17 com o delta de aceite da fatia 5 |
