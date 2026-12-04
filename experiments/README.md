# experiments/

Um diretório por experimento (`EXP-<fase>-<n>/`) com: objetivo, hipótese testada (ID do achado), código do laboratório, entradas, semente, comando e resultado em `evidence/`. Nunca executar código ou binário das referências. Cada experimento roda só com GO do Diretor para a sua fase.

## EXP-05-1 — cura e suporte no motor da 3d-β (R&D-05)
- **Objetivo:** limiares de cura (própria e de aliado), excesso de cura, poção × feitiço, faixa morta da Mana Potion, segundo slot de cura, coordenação, Exeta Res, interação com a RIP-0014 e as duas leituras de "same-tick" da RIP-0001.
- **Código:** `EXP-05-1/make.py` copia o motor do main `ea111dbd` (cópia local, fora do GI) e aplica flags do laboratório desligadas por padrão; `harness.ts`, `build.mjs` (esbuild), `run.mjs` (modos `solo`, `party`, `mana`; `ML=real` para o Magic Level ilustrativo), `equiv.mjs` (controles), `analyze.mjs` (resumos TSV).
- **Controles:** flags desligadas = motor base (solo 72/72, party 54/54, ML ilustrativo 34/34 sha idênticos); liquidação em k ∈ {1, 5, 30} partes 54/54; controle negativo por braço (cada flag muda o resultado).
- **Sementes e escala:** 20 sementes, 600 ticks, nível 20, ratos (autorado e sintéticos ×2 a ×8), mapa do fixture.
- **Evidência:** `evidence/EXP-05-1/` (sha256 e comandos em `HASHES.txt`); dois builds independentes dão os mesmos 8.880/8.880 sha.
- **Limites:** só ratos; Magic Level ilustrativo (druida e feiticeiro 15, paladino 8, knight 4) é escolha do laboratório; sem custo de CPU (o perfil D-4 é do R&D-04).
- **Resíduos (NIT da Review HIGH):** `make.py` grava `__s2pick` sempre, sem flag (inerte: a identidade com o motor base o prova); os campos `manaBy`, `downedMax` e `maxMana` são coletados e não usados; o caminho `sec` dentro de `reserve` nunca é combinado nas corridas. No modo `mana`, `minHp` e `deathTick` são marcadores.

## EXP-07-1 — efeito da ordem da party decomposto e perfis de alvo das criaturas (R&D-07)
- **Objetivo:** separar o efeito da ordem de assento (F-06-10) em formação física (F), ordem de processamento (P), prioridade de cura (H), desempate das criaturas (T) e agendamento das ações, com as mesmas sementes; medir alvo, troca, perseguição, proteção do Frontline e taunt com perfis de alvo de laboratório (GO do Diretor, 2026-12-03 19:22 UTC).
- **Código:** `EXP-07-1/make.py` (cópia do motor do main `ea111dbd` = `ed317a8b` com flags `trail`, `proc`, `heal`, `tie`, `sched`, `rng: 'role'`, `audit`; desligadas por padrão, só reordenam o que o motor já faz), `harness.ts` (do EXP-06-1, com assento inicial permutado e perfil de rato configurável), `build.mjs` (do EXP-06-1), `run.mjs` (modos `order`, `profiles`, `heal`; `NO_TAUNT`, `ML`, `ONLY_*`; métrica `hitsPreK`), `equiv.mjs`, `analyze.mjs` (`order`, `profiles`, `effects`, `taunt`), `pairs.mjs` (comparações pareadas), `healpos.ts` (controle positivo da prioridade de cura), `rerun.sh`/`rerun2.sh` (rodada pós-Review).
- **Controles:** identidade (party 96/96, ordens explícitas 48/48, solo inalterado 48/48); completude da troca 1 ↔ 2 (48/48 e 48/48); partição k ∈ {1, 5, 30} 84/84; controle negativo por fator (o de H com `[0,2,1]` é nulo por construção para o druida); controle positivo de H (`healpos.json`); reprodução do nível 20 em 5.760/5.760 sha; 0 violações da ordem PO-Q7.
- **Sementes e escala:** 20 sementes, 600 ticks, níveis 18 (Knight sem Exeta Res, contrato) e 20, ML0 e ML ilustrativo; 11.520 corridas `order`, 6.240 `profiles` (com o braço R100c0), 960 `heal` (18.720).
- **Evidência:** `evidence/EXP-07-1/` (sha256 e comandos em `HASHES.txt`); a primeira rodada do nível 18 com o taunt fora do contrato fica em `fora-do-contrato/`, só como registro.
- **Limites:** só ratos; perfis de alvo de laboratório; sorteio por papel e agendamento por fase são instrumentos, não propostas; composições de 3 atores e só a troca 1 ↔ 2; mecanismo pós-queda do Knight, de P e do custo do taunt não isolados.
- **Resíduos:** `run.mjs` coleta `taken`, `dmgBy` e `healedOn` sem usá-los no estudo; `make.py` grava `tieWin` na auditoria sem uso; as colunas "1º caído D/S" do resumo só aparecem no texto como apoio; as linhas de `heal-*-20.jsonl` (rodada anterior) não têm `hitsPreK`.

## EXP-06-1 — as decisões de 15:30 juntas, solo e party (R&D-06)
- **Objetivo:** validar juntas a RIP-0014 B (piso ofensivo configurável, padrão 0%), a RIP-0015 C (Mana Potion para permitir a cura necessária, com inventário, elegibilidade e cooldown) e a RIP-0016 ("at or below"), em sobrevivência, eficiência de dano e consumo, preservando determinismo e ordem das ações (pedido do PO, 2026-12-03 15:30 UTC); ordem de assento e Mana Potion no aliado como hipóteses de coordenação.
- **Código:** `EXP-06-1/make.py` (cópia do motor do main `ea111dbd` com flags `manaPotRule` = `healCost`/`C-a`/`C-b`/`C-g`, `cGapS`, `reserve`, `reserveBy`, `manaPotAlly`, `audit`; desligadas por padrão), `harness.ts` e `build.mjs` (iguais aos do EXP-05-1, cabeçalho trocado), `run.mjs` (modos `solo`, `party`, `ally`, `cg`, `cgp`; `ML=real`, `STOCK`, `ONLY_*`), `equiv.mjs`, `analyze.mjs`.
- **Controles:** flags desligadas = motor base (solo 192/192, party 144/144); piso 0 = motor (120/120); partição k ∈ {1, 5, 30} 200/200; controle negativo por braço; 0 violações da ordem PO-Q7 por ator e tick em todas as corridas.
- **Sementes e escala:** 20 sementes, 600 ticks; solo níveis 8/13/20, party níveis 18/20; 21.120 corridas principais, 1.680 do modo `ally` (840 `MPally` + 840 `C-a` de referência), 18.480 `C-g`/estoque, 3.240 + 1.620 de reprodução.
- **Evidência:** `evidence/EXP-06-1/` (sha256 e comandos em `HASHES.txt`).
- **Limites:** só ratos; ML ilustrativo do laboratório; estoque de poções como entrada; elegibilidade e `C-g` são leituras do laboratório; sem custo de CPU; ordem de assento sem separar o mecanismo.
- **Resíduos:** `make.py` herda do EXP-05-1 o `__s2pick` sem flag e grava `__healPool` sempre (inertes, provado pela identidade); caminhos herdados `second`, `supportReserve` e `assist` não usados; `run.mjs` coleta `taken`, `manaPotBy`, `dmgBy`, `lowTicks`, `lowActorTicks` e `deathTick` sem usá-los no estudo; o lote principal foi gerado com versões intermediárias do `make.py` (`lab61`, `lab62`), reproduzidas pelo final (`lab63`) nos subconjuntos `repro63-*`.

## EXP-08-1 — loot de party: D1, ordem de slot, Capacity, overflow, Gold e custo (R&D-08)
- **Objetivo:**
  - avaliar D1 e a fatia 4 de R4 (PR #143) sem tocar no GI: determinismo, paridade solo, conservação, distribuição, quedas e Stamina zero, overflow e valor, Loot Policy, economia e desempenho;
  - comparar com alternativas de **laboratório**: D2, D3, rodízio, "mais Capacity livre" e um oráculo pooled.
- **Código** em `EXP-08-1/`:
  - `harness.ts`: importa, sem cópia, o motor e as funções puras do snapshot `e418e549`;
  - `settle.ts`: modelo de liquidação; a Loot Pouch e a Capacity em memória espelham `placeInPouch`;
  - `lab.ts` e `build.mjs`: entrada do bundle e esbuild com três shims em `shim/`;
  - `run.mjs`: modos `grid`, `parity`, `partition` e `bench`;
  - `analyze.mjs`: gera os TSVs; `killfrac.mjs`: fração do Gold depois dos 20 min.
- **Controles:**
  - paridade solo: 40/40 (réplica de `run.ts` × `placeDrop` com 1 ator);
  - partição k ∈ {1, 5, 30}: 10/10;
  - conservação: 1760/1760;
  - negativo de D1: D2 muda a identidade em 58/80 corridas e D3 muda a posição do fluxo em 10/40.
- **Sementes e escala:** 160 corridas de grade (n1–n4 × dano ×1/×4 × loot rat/synA × 10 sementes, 3600 ticks), cada uma liquidada em 11 variantes mais o oráculo; 40 de paridade; 30 de partição (10 × 3 k, 2400 ticks).
- **Evidência:** `evidence/EXP-08-1/` (sha256 e comandos em `HASHES.txt`).
- **Limites:**
  - só o rato é autorado; `synA`, ×4, as cargas iniciais, os parâmetros de combate do harness (herdados do EXP-07-1) e os valores (exceto o queijo) são sintéticos;
  - todas as corridas ×4 terminam em wipe; o "colocado" ignora a penalidade de queda, e o retido sem bênção está em `retention.tsv`;
  - o nível fica fixo na corrida e o consumo de poções não é descontado;
  - o modelo não foi comparado com o banco (pendente da decisão C1);
  - o custo de banco é estimativa de leitura estática;
  - o snapshot é de um PR aberto.
- **Resíduos:** `smoke.mjs` ficou só no disco local; `bench` mede tempo de relógio do planejador do laboratório, não a produção; `grid.json` e `bench.json` têm tempos e não são reprodutíveis (o recorte determinístico é `grid-det.json` e os TSV).

## EXP-09-1 — loot compartilhado da party, elegibilidade coletiva e capacidade que encolhe na queda (R&D-09)
- **Pergunta:** o que o contrato revisado do PO (2026-12-04 01:10 e 01:14 UTC) muda em D1, na paridade solo, na partição, na conservação, no custo de um bloqueio por Stamina e na capacidade; quanto pesam as decisões ainda abertas.
- **Código** em `EXP-09-1/`: `shared.ts` (modelo do pool), `run9.mjs` (grid, parity, partition), `analyze9.mjs` (TSVs), `lab.ts` (importa `../EXP-08-1/harness.ts` e `../EXP-08-1/settle.ts`, inalterados).
- **Comandos** (numa **cópia local** de `EXP-08-1/` e `EXP-09-1/`, por exemplo `research-local/rd9/lab/`, **nunca** em `/mnt`: o bundle embute código do snapshot privado do GI; de dentro de `EXP-09-1/`, com o snapshot do PR #143 e o esbuild nos caminhos de `EXP-08-1/build.mjs`): `node ../EXP-08-1/build.mjs lab.ts lab.bundle.mjs`; `node run9.mjs ./lab.bundle.mjs out grid 10 3600`; `… parity 10 3600`; `… partition 5 3600`; `node analyze9.mjs out`.
- **Parâmetros (não regras):** contribuição `net`/`full`, regra 5 ligada/desligada, excedente mantido, penalidade de morte não aplicada, política do slot 0 (todos iguais, salvo `pol0`), tudo ou nada por queda, consumo de Stamina por tempo. O motor roda com Stamina ampla: o portão coletivo só é aplicado na liquidação.
- **Evidência:** `evidence/EXP-09-1/` (sha256 em `HASHES.txt`; `grid9-det.json` idêntico byte a byte em duas execuções).

## EXP-10-1 — motor puro: tamanho do checkpoint, avanço de 90 ticks, caçadas residentes, paralelismo, pool e bloqueios (R&D-10)
- **Código** em `EXP-10-1/`: `engine10.ts` (cópia do harness do EXP-08-1 com medidores e laços em gerador; resultado byte a byte igual ao original), `lab10.ts` (entrada; reusa `../EXP-08-1/settle.ts` e `../EXP-09-1/shared.ts`, inalterados), `bench10.mjs` (modos `batch`, `span90`, `resident`, `unit`, `pool`, `blockers`), `par.sh` (paralelismo entre processos).
- **Comandos** (numa **cópia local** de `EXP-08-1/`, `EXP-09-1/` e `EXP-10-1/`, nunca em `/mnt`: o bundle embute código do snapshot privado do GI): de dentro de `EXP-10-1/`, `node ../EXP-08-1/build.mjs lab10.ts lab10.bundle.mjs`; `node bench10.mjs lab10.bundle.mjs out batch 1800 5 3`; `… span90 30`; `node --expose-gc bench10.mjs … resident n1 1,10,50,200 300`; `… resident n4 1,10,50 300`; `… pool 20`; `… blockers 3600 5`; `./par.sh lab10.bundle.mjs out n1` e `n4`.
- **Determinístico:** `batch-partition.tsv`, `batch-det.json`, `blockers-partition.tsv`, `blockers-det.json`; `harness-equivalence.txt` (gerado por `node equiv.mjs lab10.bundle.mjs ../EXP-09-1/lab.bundle.mjs`) mostra que `engine10.ts` dá o mesmo resultado inteiro que o harness original em 4 casos (n1, n2; k 1 e 30; `synA` ×4, 600 ticks). A evidência de `batch`, `span90` e `resident` é da rodada 3 (depois da Review HIGH: heap lido com as caçadas vivas, motor separado da cópia, `span90 30` com a 2ª maior de 30 amostras). Os tempos não são determinísticos (variam ~20–40 % entre rodadas). **Não é o desempenho do GI.**

## EXP-10-2 — banco modelo: travas seguradas durante a simulação, mesmo run, escrita por queda × em lote (R&D-10)
- **Código** em `EXP-10-2/`: `run-db.sh` (cluster PostgreSQL 16 local e descartável), `schema.sql` (esquema **modelo** do laboratório), `gen-scripts.mjs` (scripts do pgbench), `analyze-db.mjs`.
- **Comando:** `./run-db.sh /var/tmp/rd10-pg <saída>` (precisa de `sudo -u postgres` e dos binários em `/usr/lib/postgresql/16/bin`). Sem rede e sem dados do GI.
- **Não é o esquema nem o desempenho do GI**: mede a forma do custo.

## EXP-10-3 — ordem dos eventos da capacidade dinâmica (R&D-10, continuação pelo contrato final do PO de 12:14)
- **Código** em `EXP-10-3/`: `dyncap.ts` (modelo do laboratório: pool coletivo com `capacityFor` do Base Level atual em quatro leituras: `static`, `checkpoint`, `kill-xp`, `kill-loot`), `lab103.ts` (pacote com o motor do EXP-10-1), `run103.mjs` (conteúdo), `micro.mjs` (casos construídos A e B).
- **Reproduzir** numa pasta local (nunca em `/mnt`), ao lado de `EXP-08-1/` e `EXP-10-1/`: `node ../EXP-08-1/build.mjs lab103.ts lab103.bundle.mjs`; `node run103.mjs lab103.bundle.mjs out 3600 5` (níveis iniciais 2, 8 e 20 por `LEVELS`, padrão "2,8,20"); `node micro.mjs lab103.bundle.mjs out`.
- **Evidência:** `evidence/EXP-10-3/` (`dyncap.tsv`, `dyncap-partition.tsv`, `dyncap-summary.json`, `dyncap-micro.tsv`; sha256 em `HASHES.txt`). Determinístico, salvo a coluna `settle_ms` de `dyncap.tsv` (por isso o sha256 desse arquivo não se reproduz); compare `dyncap-partition.tsv`, `dyncap-summary.json` e `dyncap-micro.tsv`.

## EXP-12-1 — contrato final: PDR-6 no motor, liquidação, X15 e concorrência (R&D-12)
- **Objetivo:** determinismo, partição, conservação e interações das RIPs aprovadas no contrato final (GO de 2026-12-04 14:26 UTC), sem refazer o que já estava validado.
- **Código:** `engine12.ts` (cópia do `engine10.ts` do EXP-10-1, sem mudança no que existia, mais `run12`: detector de transição da PDR-6 lido do rastro de eventos, reposição entre spans, END por ressimulação do span; detectores negativos 'edge-boundary' e 'level-boundary'), `settle12.ts` (modelo da liquidação final com 9 controles negativos), `lab12.ts`, `run12.mjs` (modos `supply`, `settle`, `micro`, `conc`). Empacotar com `node ../EXP-08-1/build.mjs lab12.ts lab12.bundle.mjs` numa cópia local que tenha `../EXP-08-1`.
- **Controles:** partição k ∈ {1, 5, 30} (supply 300/300 corretas; settle 1.200/1.200); negativos pegos; a liquidação, o `micro` e o `conc` reproduzidos byte a byte com o pacote final.
- **Sementes e escala:** supply: 3 composições × 2 multiplicadores × 15 combinações de estoque, detector e resposta (a reposição só com ALERT) × 10 sementes × 3 k = 2.700 corridas do motor, 1.800 ticks; settle: 90 casos (3 composições × 3 níveis × 10 sementes) × 13 variantes, mais 30 da `pouch`, × 3 k = 3.600 liquidações sobre 270 corridas do motor de 3.600 ticks (3 composições × 3 níveis × 10 sementes × 3 k), reaproveitadas pelas 13 variantes.
- **Evidência:** `evidence/EXP-12-1/` (sha256 e comandos em `HASHES.txt`).
- **Limites:** só rato e `synA`; nível 8 no supply; munição não exercitada; Depot, BANK, resgate e concorrência em modelo; nenhuma transação real.

## EXP-12-2 — gatilhos de suprimento sob as regras de mana (R&D-12)
- **Objetivo:** X6 do R&D-11: a PDR-6 sob a RIP-0015 (C-g20) e a RIP-0014 (piso 30).
- **Código:** `run122.mjs` sobre o pacote `lab63` do EXP-06-1 (local, não copiado).
- **Controles:** partição 1.920/1.920; zero inicial 1.280/1.280.
- **Sementes e escala:** 20 sementes × 4 braços × 3 estoques × 8 casos × 3 k, 600 ticks.
- **Evidência:** `evidence/EXP-12-2/` (`HASHES.txt`).
- **Limites:** só ratos; níveis 13 (solo) e 18 (party); estoque pequeno (3) para forçar o esgotamento.

