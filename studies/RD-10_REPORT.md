# R&D-10 — Relatório de entrega (`R&D-10_REVIEW_READY`, 2026-12-04 03:11 UTC)

**Mandato** (fonte aceita; texto literal em `CLAUDE.md`):
- GO do R&D-10 com as decisões do Diretor, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT` (02:11:19 UTC);
- ratificação do PO, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6` (02:11:38 UTC).

**Base:** `main` do GI `ed317a8b`, sem commits novos durante a fase; PR #143 head `e418e549`, lido só por snapshot e `gh api --method GET`. Nada foi escrito no GI. T8 e o Game Studio continuam em HOLD.

## Entregáveis
- **Decisões registradas:** RIP-0018 `APPROVED`; RIP-0019 `REJECTED`; RIP-0020 superada (`REJECTED` mantido); RIP-0021 `PENDING_PO_APPROVAL` (direção aprovada; configuração com o PO; forma de encerrar com o Diretor). O ponto da elegibilidade coletiva é o processamento determinístico do abate; a forma no motor segue ESCALATE_PRINCIPAL.
- **Perguntas do PO:** `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md`. Das 15, **restam 12**: OD-2, OD-3, OD-4, OD-5, OD-6r, OD-8, OD-9, OD-10, OD-11, OD-13r, OD-14, OD-16, cada uma com contrato, dependências e alternativas. A OD-15 virou **informação** ao PO (é consequência das regras A e 8 aprovadas). Nenhuma alternativa reabre regra aprovada; as que emendariam um contrato `APPROVED` anterior estão rotuladas.
- **Estudo:** `studies/RD-10_SCHEDULER_PERFORMANCE.md`, com uma tabela que separa leitura do GI, medidas do próprio GI (D13), laboratório (motor puro e banco modelo) e inferência.
- **Experimentos:** `experiments/EXP-10-1/` (motor puro) e `experiments/EXP-10-2/` (PostgreSQL 16 local, esquema modelo). Evidência em `evidence/EXP-10-1/` e `evidence/EXP-10-2/`, com sha256 em `HASHES.txt`.
- **Achados:** `FINDINGS_INDEX.md`, F-10-01..F-10-12.
- **RIP nova:** RIP-0022 (Diretor), em `RESEARCH_IMPLEMENTATION_INDEX.md`, com a tabela dos achados que não viraram RIP.

## Resultados
1. **Scheduler do GI (leitura):** não há laço de ticks no servidor. O cliente pede `advance` a cada 2 s; cada avanço é uma transação que trava personagens, run e atores, simula **de forma síncrona dentro da transação** até `min(agora, lastSeenAt + 90 s)` e grava. O loot é gravado queda a queda (~10 comandos por queda). O worker só varre carência e purge.
2. **GI medido pelo próprio GI (D13):** uma recuperação de 90 ticks de party custa 287–372 ms; no pior caso, 340–430 ms; na variante de 1000 ms, até 504 ms. O D13 mede **só o motor**.
3. **Laboratório, motor:** custo fixo por avanço (k = 1 custa 1,2–2,0× por tick o de k = 30); partição invariante em 18/18 (motor) e 20/20 (liquidação com bloqueios); 4 processos rendem 2,7–3,0×; uma caçada viva ocupa 25–88 KB de heap. O laboratório **subestima** o GI: no pior offset de 90 ticks, 98 ms contra 287 ms do D13.
4. **Laboratório, banco modelo:** segurar a transação durante a simulação limita a vazão a ≈ conexões ÷ (H + latência base): 32 conexões dão 78 tx/s com 400 ms, contra 1 309 sem segurar. Avanços do mesmo run se enfileiram. Escrever por queda custa 2–14× mais que em lote.
5. **Pool e bloqueios (laboratório):** o pool liquida 1,2–11× mais rápido por queda que as bolsas por membro; avaliar 6 bloqueios custa ~20 ns por abate; o STOP_HUNT por truncagem descarta ≤ k − 1 ticks (≤ 1 com o polling de 2 s), provado só na liquidação.
6. **Nenhuma mudança de arquitetura é recomendada antes de medir no GI.**

## Decisões por responsável
| Quem | O quê |
|---|---|
| **Diretor** | **RIP-0022:** no portão D-4 antes da fatia 5, medir no GI (reusando o D13 e o teste de carga S9) o tempo de trava por avanço, o atraso do laço de eventos, a curva de vazão com erros por código e a distribuição de ticks por avanço; a party com transação vira critério da fatia 5. **RIP-0021 campo 11:** forma de encerrar num tick. **F-09-11:** forma do portão coletivo no motor (ESCALATE_PRINCIPAL). **RIP-0018 §5a:** ciência do texto escrito depois do `APPROVED`. **F-10-08:** evidência de laboratório para a RIP-0019 (`REJECTED`); reabrir é do Diretor. **Emendas versionadas** do contrato (F-09-07) |
| **PO** | As 12 perguntas de `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md`; a RIP-0021 depende de OD-13r, OD-2, OD-3 e OD-14 |

## Revisão independente
Review HIGH (`ccgs-code-reviewer`, somente leitura), 4 rodadas:
- **Rodada 1:** CHANGES_REQUIRED (2 MAJOR: heap medido depois do fim das caçadas; OD-15 com alternativas que reabriam regras aprovadas; 17 MINOR, 13 NIT). Corrigida, com o EXP-10-1 refeito (rodada 3 do experimento).
- **Rodada 2:** CHANGES_REQUIRED (1 MAJOR: OD-8(c) reabria a regra 3; 11 MINOR, 15 NIT). Corrigida; `equiv.mjs` versionado e reproduzido.
- **Rodada 3:** CHANGES_REQUIRED (3 MINOR: quem decide o momento de agir; estatística da comparação laboratório × GI; histórico do índice). Corrigida.
- **Rodada 4:** CHANGES_REQUIRED (1 MINOR de uma linha), corrigida e confirmada **READY**.
- O revisor conferiu os sha256, reproduziu a equivalência do harness e as citações do GI no snapshot. NECESSARY_CODE: PASS.

## Limites
- **Conteúdo:** o laboratório usa o rato e `synA` sintético, não o Sewers do D13. Tempos não são determinísticos (variação observada de 20–40%).
- **Banco:** esquema e transações escritos pelo laboratório; não é o GI, não usa Prisma nem rede.
- **Party:** ainda não existe caminho de liquidação de party no domínio (fatia 5, T8 HOLD).
- **Hipótese não medida:** abas ocultas podem tornar spans longos o caso comum (medida 4 da RIP-0022).
- **Correção de registro:** horas estimadas em entradas anteriores foram corrigidas por errata (histórico só cresce).

Parado aguardando o Diretor e o PO.

---

# Adendo — contrato final do PO e continuação do R&D-10 (`R&D-10_REVIEW_READY`, 2026-12-04 12:40 UTC)

**Mandato:** mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ` (12:14:32 UTC), que adota como "Authoritative record" o comentário `7411129409` do PR #143 (autor `Hokz`, 12:13:04, sem edição; sha256 do corpo em `CLAUDE.md`). Itens PF-1..PF-11. `main` do GI continua `ed317a8b`; PR #143 `e418e549`. Nada foi escrito no GI.

## Entregáveis
- **Perguntas:** `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0. A direção das 12 está respondida. Ficam **12 detalhes** como leitura (I) do laboratório, a confirmar pelo PO, e os pontos técnicos com o Architect/Validar.
- **R&D-09:** `studies/RD-09_SHARED_PARTY_LOOT.md` §6b.
- **RIP-0018 §5b** (`APPROVED` mantido): testes conciliados (filtros sem mudar o calendário de sorteios, skill individual, solo com e sem bloqueio, partição com capacidade dinâmica, wipe, transferência idempotente para a conta, saída, Full Bless).
- **RIP-0021 §5b** (`PENDING_PO_APPROVAL` mantido): recusa de início sem Stamina, continuação configurada, filtros, mesmos padrões no solo, configuração fotografada, motivo explícito do fim; solo é mudança não exata (RIP-0009).
- **R&D-10:** estudo §6a, EXP-10-3 (`experiments/EXP-10-3/`, `evidence/EXP-10-3/`), F-10-13..F-10-15; RIP-0022 com nota, status mantido.

## Resultados
1. **O solo do GI já lê a capacidade pelo nível do XP creditado até o abate** (VERIFICADO, `run.ts` :1537) e filtra depois do sorteio (:1538-1545).
2. **EXP-10-3 (laboratório):** no conteúdo, 90/90 casos iguais em k nas quatro leituras do nível; a capacidade dinâmica muda o resultado em 18/90 casos contra o nível fixo. Num caso construído, ler o Base Level **gravado no fim do avanço** quebra a invariância à partição; ler o nível na ordem do tick não quebra. XP antes ou depois do loot do mesmo abate dão resultados diferentes. Sem custo mensurável.
3. **Custos** dos bloqueios no solo, da fotografia da configuração e da recusa de início são pequenos; a transferência para a conta é barata (≤ 8 chaves no pool em 1 h). Travas e ciclo de vida são do Architect/Validar.

## Decisões por responsável
| Quem | O quê |
|---|---|
| **PO** | Confirmar ou corrigir os 12 detalhes (I) (§0 do RD-09_OPEN); dizer se o contrato de 12:14 conta como aprovação da RIP-0021 |
| **Diretor** | Ciência dos §5a e §5b da RIP-0018 (escritos depois do `APPROVED`); RIP-0022; emendas versionadas |
| **Architect/Validar** (via Diretor) | Ordem dos eventos da capacidade dinâmica (F-10-13), ciclo de vida da custódia, travas, purge/COOP, semântica dos filtros, fronteira de parada dos bloqueios (RIP-0021 campo 11), forma de F-09-11 |

## Revisão independente
Review HIGH (`ccgs-code-reviewer`): rodada 1 CHANGES_REQUIRED (1 MAJOR: OD-13r(c) e OD-6r davam-se como decididas sem frase do registro; 9 MINOR; 10 NIT), corrigida; rodada 2 **READY** (2 NIT corrigidos antes da entrega). O revisor reproduziu o EXP-10-3 e conferiu o registro do PO e as citações do GI. NECESSARY_CODE: PASS.

Parado aguardando o Diretor e o PO.
