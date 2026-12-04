# R&D-10 — Scheduler e desempenho

**GO:** mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT` (2026-12-04 02:11:19 UTC), com a ratificação `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6` (02:11:38 UTC).
**Base do GI:** `main` `ed317a8b` (lido às 02:12 UTC, sem commits novos). PR #143 aberto, head `e418e549`, com 1 commit sobre o `main` que muda a liquidação de party, a Stamina, os testes da fatia 4 e também `hunt.ts` e `party-hunt.ts` do motor (o que o EXP-10-1 mede). Tudo foi lido no snapshot local `research-local/rd8/s4` (= `e418e549`). Os arquivos do scheduler e das transações (`run.ts`, `transaction/index.ts`, `apps/worker`, `GameWindow.tsx`) são iguais no `main`.
**Nada foi escrito no GI.** T8 e o HOLD de implementação do Game Studio seguem intactos.

## Leia primeiro: o que é medição de laboratório e o que é o GI
| Tipo | O que é | Onde |
|---|---|---|
| **VERIFICADO (leitura do GI)** | O que o código do GI faz, com arquivo e linha. Nenhum número de tempo. | §1 |
| **GI medido pelo próprio GI** | Só os números do D13 que o GI publicou (`PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` §13): Sewers autorado, 4 atores nível 20, Node 24, Xeon 2,1 GHz de 4 vCPU. | §1.5 |
| **Laboratório: motor puro** (EXP-10-1) | As funções reais do motor do PR #143, **sem banco, sem Prisma, sem API**, no conteúdo do rato (fixture espacial), Node 22, Xeon 2,1 GHz de 4 vCPU. Mede **forma** (como o custo muda com k, N, n), não o valor do GI. | §3 |
| **Laboratório: banco modelo** (EXP-10-2) | PostgreSQL 16 **local**, num esquema e em transações **escritos pelo laboratório** a partir da leitura do GI. Não é o esquema do GI, não usa Prisma, não há rede. Mede a **forma** do custo das travas e das escritas. | §4 |
| **INFERÊNCIA** | Extrapolação do laboratório para o GI. Sempre rotulada. | §5 |

**Regra deste estudo:** nenhum número de laboratório é apresentado como desempenho do GI. O conteúdo do rato custa por tick bem menos que o Sewers do D13. Num avanço de 90 ticks, o pior offset da party n4 do laboratório (2ª maior de 30 amostras, a estatística do D13) é 98 ms (§3.2), contra 287 ms do D13 na party autorada. O laboratório usa 40 offsets em 1 h; o D13, os offsets de 0 a 360. Então os valores absolutos do laboratório **subestimam** o GI.

## 0. Resumo
1. **O GI não tem um laço de ticks no servidor para as caçadas** (VERIFICADO).
   - A caçada avança **quando o cliente pede**: o `GameWindow` chama `POST …/hunt/advance` a cada 2 s.
   - Cada avanço é **uma transação** que trava os personagens, o run e os atores, simula do último checkpoint até `min(agora, lastSeenAt + 90 s)` e grava.
   - O worker só varre a carência de reconexão (30 s) e o purge (60 s).
   - O tempo sem cliente vivo não é simulado.
2. **A simulação roda dentro da transação, com as travas e a conexão seguradas, e é síncrona** (VERIFICADO). Num processo Node, ela também bloqueia o laço de eventos daquele processo inteiro.
   - Com o polling de 2 s, o span é de ~2 ticks e o custo é pequeno.
   - Num avanço de recuperação de 90 ticks, o custo é o do D13: 287–372 ms medidos pelo GI na party autorada, 340–430 ms no perfil de pior caso, e 504 ms na variante de troca de alvo de 1000 ms.
3. **Laboratório, motor:**
   - Há um custo fixo por avanço: com k = 1, o motor custa de 1,2 a 2,0× por tick o de k = 30 (de 1,7 a 2,7× somando a cópia do estado do laboratório).
   - A partição k ∈ {1, 5, 30, 90} dá o **mesmo resultado** em 18/18 casos do motor e em 20/20 casos da liquidação com bloqueios.
   - O checkpoint tem de 1,7 a 7 KB; uma caçada viva ocupa até ~25–32 KB (solo) e ~56–88 KB (n4) de heap no laboratório.
   - 4 processos rendem de 2,7 a 3,0× um processo em 4 vCPU.
4. **Laboratório, banco modelo:**
   - Segurar a transação durante a simulação limita o banco a cerca de **conexões ÷ (tempo de simulação + latência base da transação)**: 32 conexões com 400 ms dão 78 tx/s, contra ~1 300 tx/s sem segurar.
   - Avanços concorrentes **do mesmo run** se enfileiram.
   - Escrever **por queda**, como a forma de `placeInPouch`, custa de 2 a 14× (vazão com 8 conexões) mais que escrever **em lote**, com 5 a 60 quedas por transação.
5. **Pool compartilhado e bloqueios** (laboratório, memória):
   - o pool liquida de 1,2 a 11× mais rápido por queda que as bolsas por membro, porque some o fall-through;
   - avaliar 6 bloqueios num avaliador **sintético** custa ~20 ns por abate;
   - na liquidação do modelo, o STOP_HUNT por truncagem no ponto do abate é invariante à partição e descarta no máximo k − 1 ticks simulados (a prova não cobre o estado do motor nem 3 dos 6 bloqueios; §3.5).
6. **Proposta:** **RIP-0022** (Diretor). Antes da fatia 5, estender o portão D-4 para medir **no GI** quatro coisas que o D13 não mede: o tempo de trava e conexão por avanço, o atraso do laço de eventos, a curva de transações por segundo contra caçadas ativas e a distribuição de ticks por avanço (aba visível e oculta). Sem mudar código de jogo. Nenhuma mudança de arquitetura é recomendada antes dessas medidas.
7. **Contrato final do PO (12:14), §6a:** o solo do GI já lê a capacidade pelo nível do XP creditado até o abate (VERIFICADO, `run.ts` :1537). No EXP-10-3, ler o Base Level **gravado no fim do avanço** quebra a invariância à partição quando alguém sobe de nível com o armazenamento no limite (caso construído; 0 de 90 no conteúdo). A capacidade dinâmica não tem custo mensurável no laboratório (diferença na ordem do ruído).

## 1. Arquitetura do scheduler do GI (VERIFICADO, `e418e549` = `main` nos arquivos citados nesta seção; o `rewards.ts` do §6a.1 difere)
### 1.1 Quem faz o tempo andar
- **Cliente:**
  - `apps/web/app/_components/GameWindow.tsx` :43, `POLL_MS = 2000`;
  - :211-215, um `setInterval` chama o avanço a cada 2 s enquanto a janela está montada.
- **API:**
  - `apps/api/src/game/world.controller.ts` :308 expõe `POST characters/:id/hunt/advance`;
  - `advanceRun` (:377-398) abre `withTransaction` e chama `hunt.advance` com `now = new Date()`;
  - não há `cluster` nem `worker_threads` em `apps/api/src` (busca sem resultado).
- **Domínio:** `packages/domain/src/contexts/hunt/run.ts` `advance` (:879).
  - Trava os participantes em ordem crescente (`lockCharactersInOrder`, `SELECT … FOR UPDATE ORDER BY id`, `transaction/index.ts` :104-105), depois o run (`lockHuntRun`, :177-178) e depois o ator.
  - Lê o run. Só o span **provado vivo** é simulado (:1164-1172): `simulateTo = min(now, lastSeenAt + LIVENESS_WINDOW)`, com `LIVENESS_WINDOW = 90 000 ms` (:153), em ticks inteiros de `TICK_MS = 1000` (`hunt.ts` :73).
  - Reivindica a operação idempotente `(activity, sequence)` (`claimSettlement`, :1180).
  - Chama `simulateHunt(...)` **de forma síncrona** (:1287).
  - Grava consumo, XP, skills, Gold e loot e avança `checkpointSequence` (:1640-1650).
- **Worker:** `apps/worker/src/queues.ts` (BullMQ).
  - Faz só duas varreduras repetidas: carência de reconexão a cada 30 s (`GRACE_SWEEP_INTERVAL_MS`, `platform/jobs/index.ts` :18) e purge de Game Account a cada 60 s.
  - `sweepExpiredGrace` (`grace.ts` :134-144) usa **uma transação por run** vencido.
- **Transação:**
  - `withTransaction` (`transaction/index.ts`): `ReadCommitted`, `timeout` de 15 000 ms;
  - espera máxima por uma conexão: 2000 ms, o **padrão do Prisma**, porque `withTransaction` não passa `maxWait`. `TRANSACTION_MAX_WAIT_MS = 2000` (`platform/prisma/client.ts` :27-32) só anuncia esse valor na tag da conexão. Passado esse tempo, a transação **falha** com P2028; o teste de sensibilidade do S9 (`tests/integration/phase-4-r4-m10a-s9-load.test.ts` :770-782) prova isso no GI;
  - `new PrismaPg(config)` (:176) não define o tamanho do pool; vale o padrão do driver (INFERÊNCIA: 10 conexões);
  - nova tentativa só em `40001`/`40P01`, com backoff de 5 ms × 2ⁿ;
  - é uma transação interativa do Prisma, então cada comando é uma ida ao banco.

### 1.2 O que isso significa
- **Não há um "tick global".** O custo do servidor é proporcional ao número de caçadas **com cliente vivo** vezes a frequência de polling.
  - Na leitura do laboratório (INFERÊNCIA): transações de avanço por segundo ≈ caçadas ativas ÷ 2.
  - Com a aba visível, o span típico é de ~2 ticks; o máximo, de 90, depois de um intervalo sem polling dentro da janela de vida.
  - **HIPÓTESE (não medida):** `GameWindow.tsx` não trata `visibilitychange`, e navegadores limitam temporizadores de abas ocultas (no Chrome, a cerca de 1 por minuto depois de alguns minutos oculta). Num jogo idle, spans de ~60 ticks podem ser o caso **comum**. A medida 4 da RIP-0022 decide.
- **A recuperação é determinística e não depende de onde os spans são cortados** (PTY10 e PXP6 no SPEC; F-10-04 abaixo confirma no laboratório).
- **Caçadas e parties simultâneas:**
  - uma Activity por personagem (a ocupação);
  - os participantes de uma party são travados juntos, em ordem crescente (sem ciclo de travas entre parties, porque a ordem é global);
  - avanços concorrentes do mesmo run se serializam na trava do run;
  - o segundo encontra `simulatedThrough` já avançado e simula ~0 ticks;
  - a reivindicação idempotente impede aplicar o mesmo checkpoint duas vezes.
- **Ainda não existe caminho de liquidação de party no domínio.** `simulatePartyHunt` só é chamado no motor e nos testes (`grep` em `packages/domain` e `apps`, sem resultado). A party chega à API na fatia 5 (T8 HOLD).

### 1.3 A simulação dentro da transação
- Em `advance`, a ordem é: travas → leituras → `claimSettlement` → `simulateHunt` (síncrono) → escritas → commit.
- Por isso:
  - **as travas de linha e uma conexão do pool ficam seguradas** durante toda a simulação;
  - **o laço de eventos do processo da API fica parado** durante toda a simulação, inclusive para requisições de outros jogadores no mesmo processo.
- O comentário em :903-914 explica por quê: travar antes de ler impede que uma saída feche o run no meio da liquidação. É uma escolha de correção, não um descuido. A troca de correção por concorrência é do Diretor.

### 1.4 Escritas por queda
- O loot é colocado queda a queda por `items.placeInPouch` (`run.ts` :1551).
- `placeInPouch` (`items/move.ts` :459-545), **por queda**:
  - verifica a Game Account ativa;
  - verifica a escrita de carga (`assertCarriedWrite`);
  - trava o destino;
  - lê os espaços livres;
  - lê os itens carregados;
  - verifica a Capacity;
  - cria ou soma o item.
- São cerca de **10 comandos** por queda colocada (Game Account ativa 1; `assertCarriedWrite` 4 — trava do personagem, ocupação, transação corrente, run segurado, `verify.ts` :50-79; `lockDestination` 1; espaços livres 1; carregados 1; Capacity, que relê os carregados, 1; criar ou somar 1), e a leitura dos carregados cresce com o que já foi coletado. A RIP-0019 (estado das bolsas lido uma vez por liquidação) foi `REJECTED` às 02:11, com "reconsider only with measured evidence" (§4.3 traz evidência **de laboratório**, não do GI).

### 1.5 Requisitos de desempenho do D-4 (o que o GI já mediu, no próprio GI)
- **Tetos do D13** (`PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` §13), fora do CI:
  - (i) p95 por tick da party ≤ 3× o do solo com a mesma entrada;
  - (ii) maior p95 de um avanço de 90 ticks ≤ 500 ms em todo offset.
- **Medições do GI:**
  - 287, 372 e 322 ms na party autorada;
  - 340, 430 e 381 ms no pior caso;
  - na variante de troca de alvo de 1000 ms, 432, 504 e 504,4 ms (2 de 3 acima de 500 ms).
- **Validar ruling D-4** (:591-597):
  - antes da fatia 5, perfilar com `--cpu-prof`;
  - aplicar as otimizações sem semântica da C10;
  - remedir com a variante de 1000 ms como obrigatória;
  - `OPEN_QUESTIONS.md` :734.
- **O que o D13 não mede:** só o motor puro. Não mede a transação (travas, conexão, idas ao banco), nem o laço de eventos, nem a concorrência de muitas caçadas. É a lacuna da RIP-0022.

## 2. Referências externas (paráfrase; Canary `666a60f6` e TFS `1561fa9` são GPL-2.0; nExBot `19632d4` sem LICENSE, só conceitos)
- **Canary** (`src/game/scheduling/`, uma thread de despachante para o estado do mundo):
  - **Faixas e despacho:** as tarefas entram em **faixas** (entrada de protocolo, passo do jogador, ação, commit do mundo, conclusão de worker, monstros visíveis e de fundo, IA, adiado, manutenção; `dispatcher_types.hpp` :19-33). A faixa da vez é escolhida por um **round-robin ponderado por déficit**, com quantum que envelhece pela idade da tarefa pronta mais antiga contra um SLO (`dispatcher_wdrr.hpp` :22-40).
  - **Limites:** as faixas têm fila máxima de 16 384 e orçamento adaptativo. Uma tarefa expira em 2 000 ms, e o mínimo do agendador é de 50 ms (`dispatcher.hpp` :24-26).
  - **Pathfinding e IA:** o cálculo pesado de monstros vai para um **serviço de cálculo** num pool de threads, com prioridade visível ou de fundo e fila de 2 048. O resultado volta para ser **aplicado na thread do despachante** (`monster_compute_service.hpp`; fila de 2 048 em :55).
  - **Salvamento:** é agendado no pool, com ponteiro fraco para não salvar uma sessão errada (`save_manager.hpp` :20-45).
- **TFS:**
  - um despachante e um agendador de eventos com tempo;
  - as criaturas são checadas em **10 baldes**, um a cada 100 ms, então cada criatura pensa a cada 1 000 ms (`creature.h` :56-58, `game.cpp` :3863-3887).
- **nExBot:**
  - um tique mestre de 50 ms despacha manipuladores por prioridade, cada um no seu intervalo, com erro isolado por chamada;
  - não há orçamento de tempo (`core/unified_tick.lua` :34, :83-99, :160-235).
- **Leitura do laboratório:** os três são **servidores ou clientes de tempo real** com laço contínuo. O GI é **preguiçoso e determinístico**: só simula quando alguém pergunta, e simula o atraso de uma vez. Um despachante de tempo real não serve ao GI (INCOMPATIBLE). Duas ideias são transferíveis:
  - **tirar o cálculo pesado da thread que segura o estado e só aplicar o resultado nela.** No GI, seria simular fora da transação e só aplicar sob a trava; ver a alternativa (b) da RIP-0022;
  - **orçamento e telemetria por faixa.** No GI, seria medir o tempo de trava e o laço de eventos, que é a proposta da RIP-0022.

## 3. EXP-10-1 — motor puro no laboratório
**Código:** `experiments/EXP-10-1/`.
- `engine10.ts` é uma cópia do harness do EXP-08-1 com medidores e laços em gerador. O sha256 do resultado **inteiro** (JSON completo de `solo()`/`party()`, com os spans) é igual ao do harness original em 4 casos: n1 e n2, `synA` ×4, 600 ticks, semente `x`, k ∈ {1, 30} (`equiv.mjs` → `evidence/EXP-10-1/harness-equivalence.txt`). Prova complementar: o diff de `engine10.ts` contra `EXP-08-1/harness.ts` só acrescenta medidores e geradores.
- `bench10.mjs` roda os modos; `par.sh` testa o paralelismo entre processos.

**Evidência:** `evidence/EXP-10-1/` (sha256 em `HASHES.txt`).
- **Recorte determinístico:** `batch-partition.tsv` `11f85417…1b5a`, `batch-det.json` `4207e308…410f`, `blockers-partition.tsv` `c860ed03…34b4`, `blockers-det.json` `b44036d0…ceb1` (prefixo e sufixo do sha256 do arquivo).
- **Os tempos não são determinísticos.** Em rodadas anteriores do mesmo modo `batch` (sobrescritas, **não retidas** como evidência), a variação chegou a ~40%; a rodada retida dá 141,1 ms de p50 para n1 rato k = 1.

**Composições** (nível 20, as mesmas do EXP-08/09):
- n1 = Knight;
- n2 = Knight + Sorcerer;
- n4 = Knight, Paladin, Druid, Sorcerer.

**Conteúdo:**
- rato ×1 (autorado);
- `synA` ×4 (sintético; a party morre antes e simula menos ticks).

### 3.1 Tamanho do checkpoint (`batch.tsv`, 30 min, 3 sementes × 5 repetições; rodada 3, depois da Review HIGH)
O custo de cada avanço do laboratório tem duas partes: o **motor** (`simulateHunt`/`simulatePartyHunt`) e a **cópia JSON do estado**, que é um proxy do laboratório para serializar o checkpoint (o GI grava colunas no banco, outro custo).

| Comp. (rato) | só motor, µs por tick: k = 1 / 5 / 30 / 90 | só motor, k = 1 ÷ k = 30 | motor + cópia, k = 1 ÷ k = 30 | JSON do checkpoint (p50) |
|---|---|---|---|---|
| n1 | 52 / 46 / 44 / 38 | 1,2× | 1,7× | 1,8–2,0 KB |
| n2 | 191 / 132 / 97 / 91 | 2,0× | 2,7× | 3,2–3,7 KB |
| n4 | 230 / 163 / 148 / 157 | 1,6× | 2,0× | 5,0–6,1 KB |

- Há um custo fixo por avanço. No motor ele vai de 1,2 a 2,0× por tick com k = 1 contra k = 30, e a cópia do estado pesa mais (até 2,7× somando). Com `synA` (a party morre antes e simula menos ticks), as razões só do motor vão de 0,7 a 1,6×.
- **Ruído:** observação não retida: os tempos variaram ~20–40% entre rodadas. A rodada retida dá 78,4 µs por tick para n1 rato k = 1, motor + cópia.
- No GI, o span típico com a aba visível é de ~2 ticks (polling de 2 s), a região mais cara por tick. É INFERÊNCIA que a razão valha no Sewers.
- A cópia do estado custa p95 ≤ 0,23 ms por checkpoint (máximo 0,222 ms, n4 `synA` k = 90).

### 3.2 Um avanço de 90 ticks (`span90.tsv`, 1 h, 30 repetições, cada offset de 90 ticks)
Como o D13: por offset, a **2ª maior** de 30 amostras. O tempo inclui a cópia JSON do estado do laboratório (`bench10.mjs` :65), que o D13 não tem.

| Comp. | p95 de todos os spans | pior offset (2ª maior de 30) | máximo |
|---|---|---|---|
| n1 rato | 3,0 ms | 91 ms | 94 ms |
| n2 rato | 9,5 ms | 42 ms | 46 ms |
| n4 rato | 19,0 ms | 98 ms | 106 ms |

- O pior offset fica muito acima do p95 geral. A causa não foi medida (HIPÓTESE: pausa de GC ou o custo do primeiro span).
- **Não usar o valor como estimativa do GI diante dos 287–430 ms do D13; só a direção do erro (ver o início do estudo):** o conteúdo é outro.

### 3.3 Muitas caçadas num processo (`resident-*.tsv`, rodízio em spans de k = 30, 300 ticks)
O heap é lido **com as caçadas vivas** (GC no meio do rodízio). Inclui o vetor `spans` que o harness acumula, então é um **teto** do estado residente. A rodada 1 lia o heap depois do fim das caçadas e subestimava (corrigido depois da Review HIGH).

| Comp. | N | µs por caçada-tick | heap por caçada viva | heap por caçada depois do fim |
|---|---|---|---|---|
| n1 | 10 / 50 / 200 | 204 / 223 / 193 | 32 / 25 / 25 KB | 23 / 3 / 14 KB |
| n4 | 10 / 50 | 264 / 257 | 88 / 56 KB | 77 / 32 KB |

- N = 1 fica fora da tabela: com uma caçada, o custo fixo do processo domina (526 µs por tick; 474 KB vivo e 530 KB depois), e o valor não diz nada por caçada (`resident-n1.tsv`).
- O custo por caçada não piora com N até 200 (solo) e 50 (n4).
- O µs por tick é maior que em §3.1 porque os primeiros 5 min de uma caçada custam mais que a média de 30 min (HIPÓTESE: a aproximação ao primeiro alvo; não medida).
- O GI não guarda caçadas residentes (o estado está no banco), então isto só dimensiona um eventual scheduler residente. Não há proposta para tê-lo.

### 3.4 Paralelismo entre processos (`parallel-*.tsv`, carga fixa por processo, 4 vCPU)
| Comp. | W = 1 | 2 | 4 | 8 |
|---|---|---|---|---|
| n1 | 1,00 | 1,91 | 3,03 | 2,61 |
| n4 | 1,00 | 1,81 | 2,69 | 2,67 |

O motor escala com processos até o número de vCPU. Num processo só, uma simulação ocupa o laço inteiro (§1.3).

### 3.5 Invariância à partição (`batch-partition.tsv`, `blockers-partition.tsv`)
- **Motor:** as recompensas achatadas e as quedas dos atores são iguais para k ∈ {1, 5, 30, 90} em **18/18** casos (3 comp. × 2 conteúdos × 3 sementes).
- **Liquidação revisada:** o modelo do pool compartilhado com a contribuição de 100% (ratificação do PO), a elegibilidade coletiva no ponto do abate e os bloqueios no padrão (Stamina → STOP_HUNT; capacidade e morte → ALERT) dão o **mesmo** tick de parada, os mesmos alertas, Gold, XP, colocados e rejeitados em **20/20** casos (n2 e n4 × 2 conteúdos × 5 sementes).
- **Limites desta prova:** cobre só a **liquidação** do modelo. Não cobre o estado do motor depois da parada (suprimentos, Stamina, posições, XP e skill durante a corrida), que a truncagem descartaria, nem 3 dos 6 bloqueios (Health Potion, Mana Potion e munição), que dependem de contadores do motor que a testemunha não traz. O STOP_HUNT do modelo pressupõe OD-13r(d) = a Stamina de qualquer sobrevivente e o encerramento no tick do bloqueio (campo 11 da RIP-0021, do Diretor).

### 3.6 Pool compartilhado e bloqueios (`pool.tsv`, `blockers*.tsv`)
- **Liquidação em memória, 1 h, 20 repetições:**

  | Comp. e conteúdo | Por membro (contrato antigo, fall-through) | Pool compartilhado (`full`) |
  |---|---|---|
  | n4 `synA` | 33,8 µs por queda | 3,1 |
  | n4 rato | 8,6 | 4,9 |
  | n1 rato | 6,3 | 5,1 |

  O pool tem no máximo 8 chaves distintas (item, raridade, afixos), então o armazenamento sem slots não cresce em linhas na ordem das quedas.
- **Bloqueios:**
  - um avaliador **sintético** de 6 bloqueios para 4 membros custa 19,6 ns por abate, contra 2,0 ns da linha de base (`blockers-eval.tsv`). Ele lê contadores fixos e não consulta as ações configuradas: mostra só a ordem de grandeza de um teste O(membros) por abate;
  - a parada por Stamina saiu no tick 1 200–1 201 (o esgotamento aos 20 min);
  - truncar no ponto do abate descarta de 0 a k − 1 ticks já simulados: até 60 com k = 90 (`blockers.tsv`), e ≤ 1 com o polling de 2 s;
  - no `synA` ×4, a party morre antes dos 20 min. O alerta de capacidade sai na **primeira rejeição** de loot (`bench10.mjs` :150), não no encolhimento: em 6 de 10 casos ele sai até 3 ticks depois do primeiro membro caído; em n2 `seed3` sai antes de qualquer membro cair (tick 240, contra 282); em n4 `seed1`, `seed2` e `seed4` sai 179–317 ticks depois do primeiro membro caído (`blockers.tsv`). O alerta de morte sai a cada membro caído.

## 4. EXP-10-2 — banco modelo no laboratório
**Código:** `experiments/EXP-10-2/`.
- `run-db.sh` sobe um cluster PostgreSQL 16.15 descartável em `/var/tmp`, com socket unix.
- `schema.sql`: 50 000 personagens e 10 000 runs.
- `gen-scripts.mjs` gera os scripts do pgbench.
- `analyze-db.mjs` lê o log por transação.

**Evidência:** `evidence/EXP-10-2/db.tsv` `a01f0e23…18c1` (tempos; não determinístico). 10 s por cenário.

**Uma transação = um avanço do modelo**, nesta ordem:
1. trava os personagens em ordem, o run e os atores;
2. reivindica a operação;
3. espera `pg_sleep(H)`, que faz as vezes do motor simulando dentro da transação;
4. faz D quedas: por queda, 4 leituras e 1 INSERT ("por queda"), ou as leituras uma vez e um INSERT de D linhas ("em lote");
5. grava XP, ledger e o run.

### 4.1 Caçadas independentes (cada cliente no seu run, D = 5)
| H (simulação na transação) | 1 conexão | 8 | 32 | p95 com 32 |
|---|---|---|---|---|
| 0 ms | 285 tx/s | 1 334 | 1 309 | 43 ms |
| 20 ms | 40 | 289 | 805 | 56 ms |
| 100 ms | 9,4 | 73 | 294 | 115 ms |
| 400 ms | 2,5 | 19,5 | 78 | 422 ms |

- Com H > 0, a vazão é ≈ conexões ÷ (H + latência base da transação); a forma simples "conexões ÷ H" só vale para H ≥ 100 ms (com H = 20 ms, 8 conexões dão 289 tx/s, não 400). **A conexão do pool, e não a CPU do banco, é o limite.** No GI, passar de 2 s de espera por conexão vira erro (§1.1); o pgbench do modelo nunca falha.
- Uma party de 4 (4 travas de personagem e 4 updates de XP) custa ~12% a menos de vazão que o solo com H = 0 e 8 conexões (1 169 × 1 334 tx/s).

### 4.2 Mesmo run (aba dupla, heartbeat × comando; party de 4)
| H | 2 clientes, p95 | 8 clientes, p95 |
|---|---|---|
| 0 | 11,5 ms | 77 ms |
| 20 ms | 61 ms | 440 ms |
| 100 ms | 219 ms | 1 823 ms |
| 400 ms | 817 ms | 5 297 ms |

- Os avanços do mesmo run se enfileiram na trava. É o desenho correto (§1.2).
- **Limite superior:** o modelo cobra H de todos. No GI, quem espera encontra o span já simulado e cobra ~0, então só o primeiro paga H.

### 4.3 Por queda × em lote (solo, H = 0)
| Quedas por transação | p50 por queda | p50 em lote | tx/s com 8 conexões (por queda → em lote) |
|---|---|---|---|
| 5 | 3,3 ms | 1,6 ms | 1 278 → 2 737 |
| 20 | 9,4 ms | 1,6 ms | 474 → 2 768 |
| 60 | 25,4 ms | 1,9 ms | 181 → 2 588 |

- O modelo usa 5 comandos por queda, contra ~10 no GI (§1.4), e a leitura dos carregados do modelo é fixa (15 linhas), enquanto no GI ela cresce com o que já foi coletado. Então o modelo **subestima** o custo por queda nos dois sentidos (INFERÊNCIA).
- **Quantas quedas um avanço do GI escreve (INFERÊNCIA, conteúdo do rato):**
  - com o polling de 2 s, ~0,3 (solo) a ~0,5 (n4) quedas por avanço;
  - num avanço de recuperação de 90 ticks, ~11 (solo) e ~24 (n4, `pool.tsv`: 945 quedas por hora).
- O custo por queda pesa nas recuperações e no conteúdo mais rico, não no polling normal.

## 5. O que isso diz do GI (INFERÊNCIA, com a medição que decidiria)
1. **Escala:**
   - o custo do servidor cresce com caçadas ativas × 1/POLL_MS;
   - o banco faz ≈ caçadas ativas ÷ 2 transações de avanço por segundo, cada uma com ~60 pontos de `await` no caminho de `advance` (contagem de leitura, não de execução).
   - Decide: a curva de transações por segundo contra caçadas ativas medida no GI (RIP-0022, medida 3).
2. **Travas e conexão seguradas durante a simulação:**
   - pequenas no polling normal com a aba visível (~2 ticks), se a hipótese das abas ocultas (§1.2) não se confirmar;
   - relevantes numa recuperação de 90 ticks de party, que no GI vai a ~0,3–0,5 s (D13).
   - Decide: o tempo de trava por avanço medido no GI (RIP-0022, medida 1).
3. **Laço de eventos:** uma recuperação de party de ~0,5 s para a API daquele processo para todos os jogadores nele. Decide: o atraso do laço de eventos medido no GI durante a variante de 1000 ms do D-4 (RIP-0022, medida 2).
4. **Partição:** a liquidação revisada (pool, elegibilidade coletiva no ponto do abate e STOP_HUNT) pode ser invariante à partição, como no modelo; a prova do laboratório não cobre o estado do motor depois da parada nem os bloqueios de suprimentos (§3.5). Os testes já estão na RIP-0018 (itens 2b, 4 e 6) e na RIP-0021 (campo 16).
5. **Pool compartilhado:** tende a reduzir o trabalho por queda (sem fall-through), na memória e no número de destinos de escrita. É INFERÊNCIA que o mesmo valha no banco do GI.

## 6. Achados, propostas e o que não virou RIP
Achados F-10-01 a F-10-12 em `FINDINGS_INDEX.md`. Proposta nova: **RIP-0022**. As outras ideias ficam registradas, mas não recomendadas:
- **simular fora da transação** (com verificação otimista do `checkpointSequence` ao aplicar), **mover o motor para worker threads** ou **escrever o loot em lote:** são alternativas da RIP-0022. Só fazem sentido se as medidas dela mostrarem o problema no GI. A primeira mexe em concorrência e persistência (ESCALATE_PRINCIPAL se escolhida), e a terceira é o território da RIP-0019, rejeitada até haver evidência medida **no GI**;
- **mudar `POLL_MS`:** é um botão de escala, não um defeito. Fica como informação para o Diretor;
- **um scheduler residente** (laço de ticks no servidor): o GI não precisa; contraria o modelo preguiçoso e determinístico. INCOMPATIBLE.

## 6a. Continuação: o contrato final do PO (2026-12-04 12:14 UTC)
O PO mandou continuar o R&D-10 com o contrato final (mensagem id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, registro `7411129409`, itens PF-1..PF-11; texto literal em `CLAUDE.md`). Esta seção mede o que o contrato novo muda no escopo do R&D-10: capacidade dinâmica, bloqueios no solo, filtros, configuração fotografada, recusa de início e transferência para a conta. `main` do GI continua `ed317a8b`.

### 6a.1 O que o GI já faz (VERIFICADO, leitura do snapshot `e418e549`)
- **Capacidade com o nível do XP já creditado, na ordem do abate.** No solo, `advance` calcula, para cada abate com loot, `baseLevel = levelForXp(character.baseXp + settled.creditedThrough[occurrence.reward])` (`run.ts` :1537) e passa esse nível a `placeInPouch` (`items/move.ts` :459), que chama `assertCapacity` (:516), que usa `capacityFor(baseLevel)` (`items/custody.ts` :427). É a leitura "nível do XP acumulado na ordem do tick", com o XP creditado **até o próprio abate, inclusive** (`rewards.ts` :118-127 em `e418e549`; no `main` `ed317a8b` o arquivo difere e o trecho está em :106-115, com a mesma semântica: na ordem do tick, soma o XP do abate recompensado e só depois grava `creditedThrough[index]`). Portanto é a forma `kill-xp` abaixo. **Não** usa o `baseLevel` gravado no fim do avanço.
- **O filtro vem depois do sorteio.** No mesmo laço (:1538-1545), `rollIdentity` sorteia primeiro e `accepts` (a Loot Policy) decide depois; uma recusa não devolve nem pula o sorteio. É o que o Diretor pede para os filtros ("preserve RNG draw schedule").

### 6a.2 EXP-10-3 — ordem dos eventos da capacidade dinâmica (laboratório)
**Código:** `experiments/EXP-10-3/` (`dyncap.ts`, `run103.mjs`, `micro.mjs`). **Evidência:** `evidence/EXP-10-3/` (sha256 em `HASHES.txt`). É um **modelo do laboratório** sobre o motor real do PR #143 e `settlePartyRewards`: pool sem slots, contribuição 100% de cada vivo, a queda tira a contribuição, loot que não cabe é rejeitado; sem filtro (todos aceitam). Quatro leituras do "Base Level atual":
- `static`: nível fixo do início (o modelo do EXP-09-1);
- `checkpoint`: o nível gravado no fim de cada avanço;
- `kill-xp`: o nível do XP acumulado na ordem do tick, XP do abate antes do loot dele (a forma do solo do GI, §6a.1);
- `kill-loot`: idem, loot antes do XP do mesmo abate.

**Resultados:**
- **Conteúdo** (`dyncap.tsv`, `dyncap-partition.tsv`): n1, n2, n4 × rato e `synA` ×4 × nível inicial 2, 8 e 20 × 5 sementes, 1 h, k ∈ {1, 5, 30, 90}. **90/90 casos iguais em k nas quatro leituras.** As leituras dinâmicas diferem da estática em **18/90** casos: todos com nível inicial 2 ou 8 (no nível 20 ninguém sobe de nível em 1 h). Exemplo: n4 rato, nível 2, `seed0`: estática 410 colocados e 345 rejeitados; dinâmica 480 e 275. `checkpoint`, `kill-xp` e `kill-loot` deram o mesmo resultado nos 360 casos (90 × 4 valores de k).
- **Caso construído** (`dyncap-micro.tsv`, sintético, solo nível 1, armazenamento no limite):
  - **A:** sobe de nível no tick 101 sem loot; um queijo no tick 102. `kill-xp` e `kill-loot` colocam o queijo em todo k. `checkpoint` coloca com k = 1 e **rejeita** com k = 5, 30 e 90: **depende da partição.**
  - **B:** o próprio abate que sobe de nível traz o queijo. `kill-xp` coloca e `kill-loot` rejeita, em todo k: as duas são invariantes, mas dão resultados diferentes.
- **Custo:** **sem custo mensurável.** Médias de uma rodada: 3,69 (`static`), 3,49 (`checkpoint`), 3,90 (`kill-xp`) e 3,87 ms (`kill-loot`) por hora de liquidação; numa reexecução da Review HIGH, 4,34 / 4,15 / 4,64 / 4,64 ms. A diferença está na ordem do ruído (`checkpoint` sai mais rápido que `static`), e a ordem dos modos é fixa (`static` sempre primeiro, com o aquecimento).

**Leitura:**
- Ler o `baseLevel` gravado no fim do avanço **quebra a invariância à partição** quando alguém sobe de nível com o armazenamento no limite. É raro no conteúdo (0 em 90), mas é uma violação de PTY10/PXP6 e precisa de teste construído (RIP-0018 §5b item 4).
- `kill-xp` e `kill-loot` são invariantes, mas escolhem resultados diferentes no abate que sobe de nível. O solo do GI já usa a forma `kill-xp` (§6a.1). Qual ordem a party usa é do Architect/Validar ("dynamic capacity event ordering"); o laboratório só registra que manter a forma do solo evita uma diferença solo × party.

### 6a.3 Bloqueios no solo, configuração fotografada e recusa de início (laboratório e leitura)
- **Solo (PF-10):** o avaliador sintético do §3.6 é O(membros) por abate; com um membro, o custo é menor que os ~20 ns medidos para 4. O que custa no solo é **o fim por STOP_HUNT**, que segue o campo 11 da RIP-0021 (a truncagem descarta ≤ k − 1 ticks, ≤ 1 com o polling de 2 s).
- **Configuração fotografada no início (Diretor):** o avaliador lê a fotografia guardada com o run, não a configuração viva. Isso não acrescenta leitura ao banco por avanço se a fotografia vier junto da linha do run que `advance` já trava (INFERÊNCIA; a forma é do Architect).
- **Recusa de início (PF-7):** é uma leitura da Stamina de cada membro no início, que já lê os personagens. Custo de uma checagem por membro, uma vez por caçada (INFERÊNCIA).

### 6a.4 Transferência para o armazenamento da conta (PF-1; INFERÊNCIA)
- No fim da caçada, o armazenamento coletivo vai para o armazenamento compartilhado da conta. No EXP-10-1 (§3.6), o pool teve **no máximo 8 chaves distintas** em 1 h; uma transferência por chave é barata comparada com as ~10 consultas por queda do caminho atual (§1.4).
- **Contenção:** uma Game Account só tem uma caçada por vez (a ocupação, e a recusa de caçada solo de companion, GA-O5), então a trava do armazenamento da conta não deveria disputar com outra caçada da mesma conta. Pode disputar com operações de mercado, Depot ou Stash da mesma conta no mesmo instante (INFERÊNCIA; a ordem das travas é do Architect/Validar: "locks, purge/COOP").
- **Idempotência:** o ID de operação coletiva determinístico (Diretor) é a mesma forma de `claimSettlement` (§1.1): uma nova tentativa encontra a operação já reivindicada.

### 6a.5 O que isso muda nas propostas
- **RIP-0018 §5b item 4:** a partição com capacidade dinâmica precisa do caso construído do EXP-10-3.
- **RIP-0022:** sem mudança de escopo. A medida 1 (trava por avanço) já cobre a liquidação com capacidade dinâmica; acrescenta-se, como observação, medir também a transação de fim de caçada com a transferência para a conta quando ela existir.
- **Novo achado F-10-13** (capacidade lida do nível gravado quebra a partição) vai ao Architect/Validar como evidência para a ordem dos eventos; F-10-14 e F-10-15 são informação.

## 7. Limites
- Só o rato é autorado. `synA` e ×4 são sintéticos. Os atores são de nível 20 com kits fixos.
- O motor do laboratório é o do PR #143 (aberto), sem a liquidação de party no domínio (que não existe).
- O banco é um modelo: esquema, consultas e travas foram escritos pelo laboratório. Socket local, sem rede, sem Prisma, sem a latência de ida e volta de uma implantação. Os números absolutos não valem para o GI.
- A máquina é a mesma classe de CPU do D13 (Xeon 2,1 GHz, 4 vCPU), mas com Node 22 em vez de 24. Os tempos variam ~20–40% entre rodadas.
- Não se mediu o caminho real `advance` do GI (exigiria subir a API, o banco do GI e a migração: é a RIP-0022, no GI).
- **§6a (EXP-10-3):** modelo do laboratório, solo e party com nível inicial baixo para haver subida de nível; o caso construído é sintético. A leitura de `creditedThrough` (§6a.1) é de código, não medida no GI.
