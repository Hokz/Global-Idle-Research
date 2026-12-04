# RIP-0022 — Medir no GI o tempo de trava, o laço de eventos, a vazão e os ticks por avanço no portão D-4, antes da fatia 5

| Campo | Valor |
|---|---|
| Status | **`APPROVED`** pelo Diretor (2026-12-04 13:09 UTC, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`, texto literal: "RIP-0022: APPROVED. Mandatory measurement scope at D-4 before Slice 5 activation."). Não `SCHEDULED`. Escopo do registro `7412325552` adotado pela mensagem, literal: "APPROVE RIP-0022 measurement scope: extend D13/S9 outside CI in isolated environments before slice 5 activation; measure transaction/lock/connection duration separated by engine and DB, event-loop delay and concurrent request latency, throughput/p95/errors at 10/100/500 hunts, visible/hidden browser advance sizes, normal polling and 90-tick recovery." Condições do mesmo registro: declarar candidato exato, máquina, conteúdo, seeds, **pool e timeout reais** ("do not assume inferred pool size"), método de carga e reprodutibilidade; evidência da transação real de party antes da ativação; limiares de aceite pelo contrato D-4 e revisão do Diretor, "not invented from laboratory results"; nenhuma mudança de arquitetura autorizada. Alternativas (b) fora da transação, (c) worker threads e (e) polling: "deferred". Antes: `PENDING_DIRECTOR_APPROVAL` desde 03:11 |
| Prioridade | P2. As parties ainda não chegam à API (T8 HOLD, fatia 5). O portão D-4 já obriga a perfilar e remedir antes da fatia 5; esta RIP acrescenta quatro medidas ao mesmo portão |
| Natureza | VERIFICADO: a simulação roda dentro da transação, com as travas e a conexão seguradas, de forma síncrona (leitura); o D13 só mede o motor puro; a espera por conexão é o `maxWait` padrão do Prisma, 2000 ms (leitura). VERIFICADO no laboratório, em banco modelo: a vazão cai para ≈ conexões ÷ (tempo de simulação + latência base da transação). HIPÓTESE: abas em segundo plano tornam os spans longos o caso comum. INFERÊNCIA: o tamanho desse efeito no GI |
| Revalidada em | `main` `ed317a8b` (2026-12-04 ~02:12 UTC, sem commits novos); PR #143 head `e418e549` (1 commit; não toca os arquivos citados, salvo `hunt.ts` e a liquidação de party, que não mudam a ordem trava → simulação → escrita) |

## 1. Identificador
RIP-0022

## 2. Achados de origem
F-10-02, F-10-03, F-10-07 (`FINDINGS_INDEX.md`, R&D-10). O F-10-08 (escrita por queda) tem outro destino: evidência ao Diretor sobre a RIP-0019; aqui só aparece como alternativa (d).

## 3. Fontes e commits exatos
- **GI**, snapshot `e418e549`; `main` `ed317a8b`; os arquivos abaixo são iguais nos dois:
  - `apps/web/app/_components/GameWindow.tsx` :43 (`POLL_MS = 2000`), :211-215;
  - `apps/api/src/game/world.controller.ts` :308, :377-398;
  - `packages/domain/src/contexts/hunt/run.ts` :153 (`LIVENESS_WINDOW`), :879 (`advance`), :903-914 (porque trava antes de ler), :1164-1172 (span vivo), :1180 (`claimSettlement`), :1287 (`simulateHunt`, síncrono), :1551 (`placeInPouch` por queda), :1640-1650 (gravação do run);
  - `packages/domain/src/platform/transaction/index.ts` :24, :46-85 (`ReadCommitted`, 15 s, novas tentativas em 40001/40P01), :104-105 e :177-178 (as travas);
  - `docs/specs/phase-4/PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` §13 e :591-597 (D13 e Validar ruling D-4);
  - `docs/OPEN_QUESTIONS.md` :734;
  - `tests/integration/phase-4-r4-m10a-s9-load.test.ts` (teste de carga S9; sensibilidade do P2028 em :770-782) e `packages/domain/scripts/p4m10/provision.mjs` (provisionador), que o §5 reusa;
  - o harness do D13 descrito nas mesmas notas do 3d-α §13.
- **Referência externa** (paráfrase): Canary `666a60f6`, `src/game/scheduling/monster_compute_service.hpp` (:55) e `dispatcher_wdrr.hpp` (:22-40). O cálculo pesado sai da thread do estado e só o resultado é aplicado nela; há telemetria e orçamento por faixa.

## 4. O problema no GI atual
- **Como o avanço roda.** Cada avanço trava os personagens, o run e o ator (:903-929) e então chama `simulateHunt` de forma síncrona (:1287), dentro da transação interativa. Enquanto o motor roda:
  - as travas de linha e uma conexão do pool ficam seguradas;
  - o laço de eventos do processo da API fica parado para todas as requisições daquele processo.
- **No polling normal o custo é pequeno:** 2 s dão ~2 ticks por avanço.
- **Numa recuperação de 90 ticks ele é grande:** o D13 mediu 287–372 ms na party autorada, 340–430 ms no perfil de pior caso e 504 ms em 2 de 3 rodadas da variante de troca de alvo de 1000 ms.
- **O que o portão D-4 cobre hoje.** Ele pede perfilar, otimizar sem semântica e remedir essa variante antes da fatia 5. Mas o D13 mede **só o motor puro**. Não mede:
  - quanto tempo a transação segura as travas e a conexão;
  - quanto o laço de eventos atrasa as outras requisições;
  - como a vazão de avanços (≈ caçadas ativas ÷ 2 por segundo) se comporta com muitas caçadas e parties.
- **O que o laboratório mostrou (EXP-10-2, banco modelo).**
  - Com a simulação dentro da transação, a vazão cai para ≈ conexões ÷ (H + latência base da transação): 32 conexões e H = 400 ms dão 78 tx/s, contra 1 309 tx/s com H = 0. A forma simples "conexões ÷ H" só vale para H ≥ 100 ms.
  - Avanços do mesmo run se enfileiram: p95 de 5,3 s com 8 clientes e H = 400 ms. É um limite superior, porque no GI quem espera simula ~0 ticks.
- **Constantes reais do GI que mudam a leitura** (VERIFICADO salvo onde dito):
  - a espera por conexão é o `maxWait` **padrão do Prisma**, 2000 ms: `withTransaction` não passa nenhum, e `TRANSACTION_MAX_WAIT_MS = 2000` (`packages/domain/src/platform/prisma/client.ts` :27-32) só anuncia o valor na tag da conexão. No GI, esperar mais de 2 s vira **erro de transação** (P2028), não só latência; o teste de sensibilidade do S9 (:770-782) prova isso. O pgbench do modelo nunca falha;
  - `new PrismaPg(config)` (:176) não define o tamanho do pool, então vale o padrão do driver (INFERÊNCIA: 10 conexões).
- **HIPÓTESE (não medida):** `GameWindow.tsx` não trata `visibilitychange`. Navegadores limitam temporizadores de abas ocultas (no Chrome, depois de alguns minutos oculta, a cerca de 1 por minuto). Num jogo idle, spans de ~60 ticks dentro da janela de 90 s podem ser o caso **comum**, não a recuperação.
- **O que o laboratório não sabe:** quanto disso acontece no GI, com o esquema, o Prisma e a rede reais.

## 5. Solução proposta
No mesmo portão D-4, antes da fatia 5, **medir no GI** (reusando o que o GI já tem: o harness do D13 e o teste de carga S9, `tests/integration/phase-4-r4-m10a-s9-load.test.ts`, que já usa o cliente real — `withTransaction` sobre o papel da aplicação, com pool P e C = P e 3P —, conta os erros por SQLSTATE e código do Prisma e mede a janela de trava, com o provisionador `packages/domain/scripts/p4m10/provision.mjs`), fora do CI e sem mudar código de jogo, com o banco real do GI e o caminho real `POST …/hunt/advance`:
1. **Tempo de trava e de conexão por avanço:** do primeiro `FOR UPDATE` ao commit.
   - Separar o tempo do motor e o das idas ao banco.
   - **Antes da fatia 5:** no polling normal (~2 ticks) e numa recuperação de 90 ticks **solo**, pelo caminho real.
   - **Na fatia 5** (quando houver caminho de party no domínio): a recuperação de 90 ticks de party, na variante de 1000 ms.
2. **Atraso do laço de eventos do processo da API** (por exemplo, o p99 do atraso de um temporizador de 10 ms) e a latência de uma requisição leve concorrente no mesmo processo.
   - **Antes da fatia 5:** durante uma recuperação de 90 ticks solo pelo caminho real; e, para a party, o tempo de `simulatePartyHunt` de 90 ticks no motor (variante de 1000 ms), que é a **cota inferior** do bloqueio do laço, porque a simulação é síncrona.
   - **Na fatia 5:** o mesmo durante uma recuperação de party pelo caminho real.
3. **Curva de vazão:** avanços por segundo, latência p95 e **erros por código** (SQLSTATE e código do Prisma, incluindo o esgotamento do `maxWait` de 2 s) contra o número de caçadas ativas simultâneas (por exemplo 10, 100, 500), com `POLL_MS = 2000` e o tamanho do pool declarado, até a latência passar de um alvo que o Diretor fixar.
4. **Distribuição real dos spans por avanço** (ticks simulados por chamada), com a aba visível e oculta, para saber se 2 ticks ou ~60–90 ticks é o caso comum.

**Nota (contrato final do PO, 12:14):** a liquidação com capacidade dinâmica e bloqueios no solo cabe na medida 1, sem mudar o escopo. Quando a transferência para o armazenamento da conta (D1) existir, a medida 1 inclui também a transação de fim de caçada (F-10-15).

O resultado decide se alguma das alternativas (b)–(d) do §6 é necessária. Sem a medida, o laboratório não recomenda nenhuma.

## 6. Alternativas consideradas
- **(a0) A alternativa mais simples já nomeada no GI:** estender o harness do D13 e o teste de carga S9 em vez de escrever um harness novo. É a forma recomendada da própria proposta (§5).
- **(a) Não fazer nada:** o D13 continua só no motor puro. O risco é a fatia 5 abrir as parties sem saber o efeito da transação no resto da API. Rejeitada: o custo da medida é pequeno e o portão já existe.
- **(b) Simular fora da transação.** Ler o checkpoint sem trava, simular, depois travar, conferir que o `checkpointSequence` não mudou e aplicar; repetir em caso de conflito.
  - Ganho: tira o motor de dentro das travas.
  - Contra:
    - troca a correção pessimista (:903-914) por uma otimista;
    - pode simular à toa quando há conflito.
  - É concorrência e persistência: ESCALATE_PRINCIPAL (Validar DECISION) **se** as medidas mostrarem necessidade. Não recomendada agora.
- **(c) Motor em `worker_threads` ou num processo à parte**, como o serviço de cálculo do Canary.
  - Ganho: libera o laço de eventos.
  - Contra: a transação continua segurando a trava enquanto espera, salvo se combinado com (b).
  - Mais código. Só com as medidas.
- **(d) Escrever o loot em lote** (o banco modelo mostra de 2 a 14× na vazão com 8 conexões com 5 a 60 quedas). É o território da RIP-0019, `REJECTED` com "reconsider only with measured evidence". A medida 1 dá essa evidência no GI. A decisão de reabrir é do Diretor.
- **(e) Mudar `POLL_MS`:** é um botão de escala, não uma correção. Fica como informação.

## 7. Evidência experimental
- **EXP-10-1, motor puro** (`evidence/EXP-10-1/`, sha256 em `HASHES.txt`):
  - `batch.tsv` `a2363cdc…0527`: custo por tick contra k;
  - `span90.tsv` `1fbb0a80…a65a`: um avanço de 90 ticks;
  - `parallel-n1.tsv` `6f0e820c…e053` e `parallel-n4.tsv` `fb7d06d3…e614`: escala com processos.
- **EXP-10-2, banco modelo:** `db.tsv` `a01f0e23…18c1`.
- São tempos de laboratório, não determinísticos, e **não são o GI**: o conteúdo é o rato, e o banco é um modelo do laboratório. O recorte determinístico do R&D-10 é a partição (`batch-partition.tsv` `11f85417…1b5a`), que não sustenta esta RIP: ela pede medidas no GI.

## 8. Benefícios esperados
- **Medidos (só no laboratório):** os efeitos do §4.
- **No GI:** uma decisão informada antes da fatia 5, sobre se o caminho do avanço precisa de (b), (c) ou (d), ou de nada. Não há ganho de desempenho estimado: esta RIP só mede.

## 9. Complexidade computacional
Nenhuma mudança no jogo. A medição é fora do CI.

## 10. Compatibilidade com regras LOCKED
Nenhuma regra tocada. As medidas não mudam comportamento. As alternativas (b) e (c) teriam de preservar a autoridade do servidor e o determinismo (PTY10, PXP6).

## 11. Determinismo e RNG
- As medidas não sorteiam nada.
- Qualquer alternativa futura tem de manter a invariância à partição. O laboratório mostrou que o motor e a liquidação revisada a mantêm em 38/38 casos (F-10-04), mas isso não prova nada sobre (b) ou (c), que mudam quando e onde a simulação roda.

## 12. Risco de regressão solo e party
Nenhum: só medição, fora do CI. Os critérios do §16 pedem, além disso, a declaração **exata** da máquina, do commit, do conteúdo e das sementes.

## 13. Licença
- Canary (GPL-2.0) e TFS: lidos e parafraseados.
- nExBot (sem LICENSE): só conceitos.
- Nada copiado.

## 14. Sistemas afetados e dependências
- **Afetados:** só o processo de medição do portão D-4 (Validar ruling D-4; `OPEN_QUESTIONS.md` :734).
- **Depende de:** a medida de party depende do caminho de party no domínio (fatia 5); antes dele, só o solo.
- **Conversa com:** a RIP-0019 (rejeitada; evidência) e a RIP-0021 (o STOP_HUNT por truncagem descarta até k − 1 ticks simulados; com o polling de 2 s, ≤ 1).

## 15. Fase ou fatia recomendada
O portão pré-fatia 5 (Validar ruling D-4), junto com a remedição do D13, para as medidas solo e a cota inferior da party no motor. As medidas de party com transação viram critério de aceite da própria fatia 5.

## 16. Critérios de aceite
Um relatório no GI, fora do CI, com:
- (1) o tempo entre trava e commit por avanço, p50/p95/máximo, no polling normal e na recuperação de 90 ticks solo, separado em motor e banco;
- (2) o atraso do laço de eventos e a latência de uma requisição concorrente durante essa recuperação solo, e o tempo de `simulatePartyHunt` de 90 ticks no motor como cota inferior para a party;
- (3) a curva de vazão, latência e erros por código contra caçadas ativas, com o tamanho do pool;
- (4) a distribuição dos ticks por avanço, com a aba visível e oculta;
- a máquina, o commit, o conteúdo e as sementes declarados, como no D13.

**Critério da fatia 5** (não deste portão): (1) e (2) repetidos para a party pelo caminho real, na variante de 1000 ms.

## 17. Testes exigidos
Nenhum teste de CI novo (as medidas não são asserções de tempo, como o D13). Se uma alternativa for escolhida depois, ela traz os seus testes: PTY10/PXP6 com a partição, concorrência do mesmo run e idempotência do checkpoint.

## 18. Decisões de PO necessárias
Nenhuma: é engenharia e processo (Diretor).

## 19. Complexidade de implementação
- S–M: estender o harness do D13 e o teste de carga S9 que o GI já tem, fora do CI.
- Necessidade (AGENTS.md §12): o portão D-4 já exige perfilar antes da fatia 5. As quatro medidas cobrem a única parte do custo da fatia 5 que nenhum documento mede. Nada de código de jogo.

## 20. Resultado da revisão independente
Review HIGH (`ccgs-code-reviewer`) do R&D-10: rodada 1 CHANGES_REQUIRED (2 MAJOR, 17 MINOR, 13 NIT); rodada 2 CHANGES_REQUIRED (1 MAJOR, 11 MINOR, 15 NIT); rodada 3 CHANGES_REQUIRED (3 MINOR, 5 NIT); rodada 4 CHANGES_REQUIRED (1 MINOR, 3 NIT), corrigida e confirmada **READY** pelo mesmo revisor. Todas as correções aplicadas. NECESSARY_CODE: PASS. O revisor reproduziu `harness-equivalence.txt` com `equiv.mjs`, conferiu os sha256 da evidência e as citações do GI no snapshot.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-04 02:36 | `DISCOVERED` | Laboratório | F-10-02, F-10-03 |
| 2026-12-04 02:36 | `RESEARCHED` | Laboratório | leitura de `run.ts`, `transaction/index.ts`, `world.controller.ts`, `GameWindow.tsx`, notas do 3d-α §13 e :591-597 |
| 2026-12-04 02:36 | `EXPERIMENTALLY_VALIDATED` (pulado) | Laboratório | A RIP pede medidas **no GI**, que o laboratório não pode fazer. A evidência de laboratório (EXP-10-1 e EXP-10-2) é de tempo, não determinística, e só sustenta a existência do efeito num modelo |
| 2026-12-04 03:11 | `REVIEWED` | Review HIGH (rodada 4 READY) | campo 20 |
| 2026-12-04 03:11 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-10) | `studies/RD-10_REPORT.md` |
| 2026-12-04 12:24 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Nota do §5 pelo contrato final do PO (12:14): escopo igual; a medida 1 cobre a liquidação com capacidade dinâmica e, quando existir, a transferência de fim de caçada (F-10-15) |
| 2026-12-04 13:09 | **`APPROVED`** | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`: "RIP-0022: APPROVED. Mandatory measurement scope at D-4 before Slice 5 activation." Condições do registro `7412325552` no status. Registrado às 13:10 |
| 2026-12-04 15:39 | `APPROVED` (mantido) | Diretor (via mensagem do PO, fonte aceita) | id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`: "Preserve RIP-0022 as a mandatory pre-activation measurement requirement."; registro `7416169895`: "RIP0022 actual GI D4 measurements mandatory before activation." Nenhuma evidência de laboratório substitui essas medidas |
