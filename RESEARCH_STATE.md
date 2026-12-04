# RESEARCH_STATE

**Atualizado:** 2026-12-04 (UTC; ver o log para a hora de cada passo)
**Fase atual:** **STANDBY — programa de pesquisa encerrado (RESEARCH_PROGRAM_CLOSED, 2026-12-04 16:13 UTC).** R&D-00..R&D-13 aceitos (último: R&D-13, registro `7416947489`, adotado pela mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXSnvnDaHixoBRhqRnCQfSEu`). Handoff final: `recommendations/RD-13_IMPLEMENTATION_HANDOFF.md`; lacunas de aceite: `recommendations/RD-13_ACCEPTANCE_GAP_REGISTER.md`. Aceite de pesquisa, não autorização de implementação; nenhuma medida do GI existe (a primeira é a RIP-0022). Status das 22 RIPs preservados. Proibido sem nova autorização: pesquisa, experimento, mudança no GI, agendamento. T8 HOLD; Controller pausado.
**R&D-11:** ACEITO (Diretor, 2026-12-04 15:53, registro `7416558359`), "not independent reproduction or inspection of the complete report".
**R&D-05:** `R&D-05_REVIEW_READY` (03:21); o aceite formal da fase não foi citado — status da fase mantido.
**R&D-05: `R&D-05_REVIEW_READY`** (2026-12-03 03:21 UTC, `studies/RD-05_REPORT.md`). Review HIGH: rodada 1 CHANGES_REQUIRED, rodada 2 READY. RIP-0015 (faixa morta da Mana Potion) e RIP-0016 ("at or below") em `PENDING_DIRECTOR_APPROVAL`; RIP-0001/0002 revalidadas em `ea111dbd`; RIP-0014 com evidência nova, status mantido. Parado aguardando o Diretor.
**R&D-04: ACEITO** (Diretor, 02:31 UTC). Entregue `R&D-04_REVIEW_READY` às 01:12 UTC (`studies/RD-04_REPORT.md`). RIP-0012, 0011 e 0014 mantêm o status (02:31: sem validação técnica explícita que permita mudar; ver as seções do Diretor nas RIPs).
**Decisões do PO de 00:17:** RIP-0012 opção C, raio 4 Chebyshev, criatura alcançável mais próxima pela ordem do planejador, alvo de ataque independente, trilha e reagrupar fora de combate (técnica com o Diretor); RIP-0013 `DEFERRED`; RIP-0006 segue `DEFERRED`.
**R&D-03 (anterior):** Positioning and Movement Intelligence, autorizado em 2026-12-02 21:27 UTC (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`).
**EXP-02-2: concluído** (21:41 UTC; revisão 2 às 22:18, `studies/EXP-02-2_RESULT.md`): o cenário do laboratório não reproduz o D13 (pico no offset 0, não no 90); só a RIP-0003 (`heap-module`, exata na party e no solo) reduz todas as janelas; RIP-0005 (i) com teto ≤ 11%; RIP-0010 por beat não medida; a escolha depende do perfil do GI no offset 90.
**R&D-03: `R&D-03_REVIEW_READY`** (22:24 UTC, `studies/RD-03_REPORT.md`). Review HIGH: rodada 1 CHANGES_REQUIRED, rodada 2 READY (6 MINOR corrigidos). RIP-0011..0013 em `PENDING_DIRECTOR_APPROVAL`. Entregue; o PO decidiu as RIP-0012/0013 em 2026-12-03 00:17.
**Aceitos:** R&D-00, R&D-01, R&D-02 e HANDOFF_PROTOCOL_READY (2026-12-02 21:27 UTC).
**Escopo do R&D-03:** posicionamento corpo a corpo e à distância; formação de party e movimento coordenado; posição do Frontline e comportamento dos companheiros; congestionamento em corredor, travas e atores ociosos; retirada tática e reposicionamento; eficiência de movimento e tempo em combate. Comparar referências com o GI, com experimentos reproduzíveis e benefício de jogo medível. Nada em produção; regras `LOCKED` e restrições do laboratório mantidas.
**Decisões do Diretor de 21:27 UTC:** RIP-0009 e RIP-0008 aceitas; heap experimental fica no laboratório; registrar o teto de 4096 separado das dimensões máximas de mapa; adiar cache entre beats; `ASSIST_FRONTLINE` em R5, pendente de decisões do PO e validação técnica. EXP-02-2: preferir a menor otimização exata; preservar determinismo, ordem do RNG e equivalência solo.
**Decisões do PO de 21:27 UTC:** `ASSIST_FRONTLINE` = alvo do Frontline no mesmo tick, *fallback* `FIRST_IN_REACH` com Frontline caído; `LOWEST_HEALTH_IN_REACH` = HP percentual restante; RIP-0006 `DEFERRED`, manter o comportamento atual de linha de visão.

## Decisões do Diretor em vigor
Ver `SOURCE_REGISTRY.md` § "Decisões do Diretor sobre fontes" (aceite do R&D-00, 2026-12-02 15:32 UTC):
S7 `Hokz/canary@f6b81a85` é a referência primária de regras; S3/S4 para divergências; regras `LOCKED`
do GI autoritativas; experimentos podem importar o motor puro do snapshot local (sem DB, rede ou
produção); vBot é fonte formal (S8); edubart/otclient só se necessário; nExBot só conceitos.

## Decisões do Diretor ao fechar o R&D-01 (2026-12-02 16:06 UTC)
- R&D-01 ACEITO e FECHADO.
- Preservar a arquitetura determinística de targeting existente.
- Não importar implementações de targeting do nExBot nem do vBot.
- Não introduzir histerese nem alvo persistido em produção.
- `ASSIST_FRONTLINE` e `LOWEST_HEALTH_IN_REACH` seguem pendentes de decisão do PO e validação técnica.
- Preservar a ordem contratual do RNG e a equivalência solo.
- Levar adiante R-01-5 (linha de visão) e o comportamento diante de alvo inalcançável (não medido no R&D-01).

## Como retomar (após reset de contexto ou limite de uso)
1. Ler `CLAUDE.md`, este arquivo, `RESEARCH_ROADMAP.md`, `FINDINGS_INDEX.md`.
2. Se `/home/user/research-local/` não existir: `bash sources/recompose.sh`; depois
   `bash experiments/EXP-01-1/build-bundle.sh` (bundle do motor do GI, **só no disco local**).
3. Reproduzir o EXP-01-1: `node experiments/EXP-01-1/run.mjs /home/user/research-local/lab-tools/gi-engine.bundle.mjs /home/user/research-local/exp01-out`
   e comparar o sha256 de `EXP-01-1_results_deterministic.json` com `evidence/RD-01/EXP-01-1_hashes.txt` (o bloco `bench` do outro arquivo varia por máquina).
4. Continuar da subtarefa pendente abaixo; nunca refazer uma marcada ✓.

## Checkpoints
### R&D-00 — ✓ COMPLETO (aceito pelo Diretor)
### R&D-01
- ✓ Decisões do Diretor registradas; vBot (S8) registrado.
- ✓ Código real lido: Canary S7 (primário), S3, TFS, vBot, nExBot, OTCv8; GI solo, party e spec R5.
- ✓ EXP-01-1 executado (7.200 pares, 0 divergências de determinismo).
- ✓ Estudo `studies/RD-01_TARGETING.md`, recomendações `recommendations/RD-01_RECOMMENDATIONS.md`, achados F-01-01..14.
- ✓ Revisão independente HIGH: 13 apontamentos corrigidos (EXP-01-1 revisão 2, 16.000 pares); re-verificação: 3 MINOR de texto corrigidos.
- ✓ Relatório `studies/RD-01_REPORT.md`.

### R&D-01 — ✓ ACEITO e FECHADO pelo Diretor
### R&D-02
- ✓ Decisões do Diretor registradas.
- ✓ Leitura do código real (S7, S3, S4, S5, S8, S1 conceitos) e do GI.
- ✓ EXP-02-1 rev. 1 e Review HIGH (CHANGES_REQUIRED, 17 itens).
- ✓ EXP-02-1 rev. 2: LoS reescrita do zero, ablação, mapa real dos esgotos, 128², latência por beat, controle negativo da memória (`memo_negative.mjs`), fragmentação (`PARTS`/`SCN` + `merge.mjs`).
- ✓ Rodada final 19:39–20:36 UTC, 4 fragmentos; recorte determinístico `ba21c2ef…`; evidência em `evidence/RD-02/`.
- ✓ Estudo rev. 2, recomendações rev. 2, achados F-02-01..18.
- ✓ Re-verificações: 2ª rodada CHANGES_REQUIRED (esgotos = geometria real, população sintética; cenário autorado `sewers_authored.mjs` acrescentado); 3ª rodada **READY** (5 NITs corrigidos).
- ✓ Relatório `studies/RD-02_REPORT.md`; entregue `R&D-02_REVIEW_READY`.
- ✱ Protocolo de handoff (tarefa enfileirada acima).

### Reproduzir o EXP-02-1
`bash experiments/EXP-02-1/build-bundle.sh` (bundle `gi-engine-02.bundle.mjs`, só no disco local); depois, em
`experiments/EXP-02-1/`, os comandos de `evidence/RD-02/EXP-02-1_hashes.txt` (4 fragmentos ≈ 1 h em 4 vCPU;
execução única > 2 h). Comparar o sha do recorte determinístico recomposto com o do arquivo de hashes.

## Subtarefa pendente
R&D-13 ACEITO (16:08). Programa encerrado; STANDBY. Não há subtarefa pendente.

### Retomar o R&D-12
- Cópia de trabalho em `/home/user/research-local/rd12/` (`EXP-08-1` copiado de `rd10/`, `EXP-12-1`, `EXP-12-2`). Se sumir: criar `rd12/`, copiar `experiments/EXP-08-1/` para `rd12/EXP-08-1/` e `experiments/EXP-12-1/` para `rd12/EXP-12-1/` (o `build.mjs` precisa de `../EXP-08-1` e do snapshot `rd8/s4`); nunca construir em `/mnt`.
- EXP-12-1: de dentro de `rd12/EXP-12-1/`, os comandos de `evidence/EXP-12-1/HASHES.txt`; comparar as saídas com os sha256 de lá.
- EXP-12-2: precisa do pacote `lab63` do EXP-06-1 (`/home/user/research-local/rd6/lab63.bundle.mjs`; reconstruir com `experiments/EXP-06-1/make.py` e `build.mjs` se sumir); comando em `evidence/EXP-12-2/HASHES.txt`.

### Retomar o R&D-10
- Cópias de trabalho em `/home/user/research-local/rd10/` (`EXP-08-1`, `EXP-09-1`, `EXP-10-1`, `EXP-10-2`); se sumirem, copiar de `experiments/` para uma pasta local nova (nunca construir em `/mnt`).
- EXP-10-1: de dentro de `EXP-10-1/`, `node ../EXP-08-1/build.mjs lab10.ts lab10.bundle.mjs` e os comandos de `experiments/README.md`; comparar `batch-partition.tsv`, `batch-det.json`, `blockers-partition.tsv` e `blockers-det.json` com `evidence/EXP-10-1/HASHES.txt` (o resto são tempos).
- EXP-10-2: `experiments/EXP-10-2/run-db.sh /var/tmp/rd10-pg <saída>` (PostgreSQL 16 local; `sudo -u postgres`).

## Locais
| O quê | Onde |
|---|---|
| Laboratório persistente | `/mnt/project-files/Global-Idle-Research/` |
| Clones (efêmero) | `/home/user/research-local/sources/` |
| Baseline S7 extraída | `/home/user/research-local/baseline/` (`git show f6b81a85:<arquivo>`) |
| Snapshot do GI (efêmero, somente leitura) | `/home/user/research-local/gi-snapshot` @ `112a753f` |
| Bundle do motor do GI (efêmero, privado) | `/home/user/research-local/lab-tools/gi-engine.bundle.mjs` |
- 02:31 UTC — DIRECTOR GO R&D-05 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`): R&D-04 aceito; R&D-05 (cura e suporte) autorizado; revalidar RIP-0001/0002 na 3d-β; RIP-0012 C, R = 4, heap exato, implementação final exige perfil D-4 do GI; RIP-0011 continua necessária; RIP-0014 aguarda o PO. Registrado nas RIPs 0011/0012/0014, índice, roteiro e estado (Procedimento B), sem mudar status.
- 03:08 UTC — R&D-05: RIP-0001/0002 revalidadas em `ea111dbd`; EXP-05-1 (solo, party e mana; controles em `equiv.json`); estudo `studies/RD-05_HEALING.md`, recomendações R-05-1..11, achados F-05-01..14; RIP-0015 e RIP-0016 novas; RIP-0014 com a interação (status mantido). Review HIGH em andamento.
- 03:21 UTC — Entrega `R&D-05_REVIEW_READY`. Aguardando o Diretor.
- 15:30 UTC — PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`): decisões de produto nas RIP-0014/0015/0016; R&D-06 autorizado com validação combinada. Procedimento B feito; status mantidos.
