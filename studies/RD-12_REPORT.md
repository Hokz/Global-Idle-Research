# R&D-12 — Relatório de entrega (`R&D-12_REVIEW_READY`, 2026-12-04 15:03 UTC)

**Mandato:** mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr` (14:26:48 UTC), com os registros `7414220866` (PDR-6) e `7414325253` (reconciliação final) do PR #143. Texto literal em `CLAUDE.md`.

**Base:** GI `main` `ed317a8b`; PR #143 head `e418e549` (14:30 UTC). Leitura só por `gh api --method GET` e pelo snapshot local. Nada foi escrito no GI. T8, o Game Studio e o Controller continuam em HOLD. Nenhum GO de implementação.

## 1. Reconciliação final registrada
- **RIP-0018:** `APPROVED` mantida; §5c aceito; novo §5d.
- **RIP-0021:** `APPROVED` mantida; novo §5d com a PDR-6.
- **Perguntas de produto:** todas fechadas (`studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0b):
  - OD-2 e OD-3: regras individuais de Stamina e elegibilidade de hoje;
  - OD-4: Premium por membro;
  - OD-6r: equipamento e suprimentos no `capacityFor` individual; pool = Σ `capacityFor` cheio dos vivos;
  - OD-8: saída voluntária depois da Fase 4;
  - OD-10: Gold no BANK;
  - OD-11: pendente fora da capacidade individual;
  - OD-13r(b): PDR-6;
  - OD-13r(c): snapshot da conta;
  - N1: pendente bloqueia novo início até o resgate completo.
- **Duas leituras do laboratório corrigidas pelo PO:**
  - OD-13r(b): o gatilho é a transição positivo → zero, não a tentativa de uso que falha;
  - N1: o início é recusado com pendente.
- **Interpretação do Diretor**, rotulada como tal ("subject to exact contract review"): guarda da conta inteira, atômica, com teste de concorrência.

## 2. Experimentos (laboratório; **nada disto é medida do GI**)
Estudo: `studies/RD-12_FINAL_EXPERIMENTS.md`; achados F-12-01..F-12-08 em `FINDINGS_INDEX.md`; evidência e sha256 em `evidence/EXP-12-1/` e `evidence/EXP-12-2/`.

- **PDR-6 no rastro real do motor (EXP-12-1):**
  - partição k ∈ {1, 5, 30}: ALERT 180/180, END 120/120;
  - zero inicial não dispara (o negativo dispara 120/120);
  - zero persistente não redispara;
  - reposição seguida de esgotamento redispara.
- **END no meio do span (F-12-02):** ressimular o span até o fim do tick do gatilho mantém estado do motor, XP e loot iguais com qualquer k. Detectar na fronteira do checkpoint termina até k − 1 ticks tarde (k = 30: 59/60 corridas, XP diferente em 56/60).
- **Convenção do tick (F-12-03):** o tick de um evento conta de 1; o fim do tick é `state.tick = t`.
- **Contrato final na liquidação (F-12-04):**
  - partição 1.200/1.200;
  - 8 controles negativos, cada um pego pelo seu oráculo (77/77 a 90/90);
  - **nenhum negativo muda a partição**: partição igual não prova conservação, custódia, idempotência nem guarda.
- **NOFIT bruto (F-12-05):** ≈ 685 por corrida de 1 h no modelo; precisa de deduplicação.
- **X15 (F-12-06):** o nível gravado muda a lista de gatilhos com k. Na queda de um membro, o modelo vê o ZERO no próximo abate.
- **Concorrência (F-12-07, modelo abstrato):** fechamento em duas escritas (2/10) e resgate "apaga e reinsere" (4/10) deixam passar um início com pendente. Fechamento atômico, resgate no lugar ou trava da conta dão 0.
- **Regras de mana (EXP-12-2, F-12-08):**
  - partição 1.920/1.920;
  - o mesmo ator nunca esgota HP e Mana no mesmo tick;
  - atores diferentes sim (1 caso);
  - o piso da RIP-0014 adia o esgotamento da Mana Potion no caster solo.

## 3. Riscos de implementação e hipóteses
- **Riscos R1–R9** (estudo §6):
  - END no meio do span;
  - convenção do tick;
  - deduplicação do NOFIT;
  - ZERO na queda;
  - corridas da guarda de início;
  - partição não prova conservação;
  - vários atores no mesmo tick;
  - configuração dos slots nos goldens;
  - pendente frequente (medir no GI pela RIP-0022).
- **Hipóteses H1–H7** (§7):
  - munição não medida;
  - reposição dentro do span;
  - custo da ressimulação no GI;
  - Depot real;
  - concorrência real;
  - conteúdo;
  - Loot Pouch.
- **Fora do alcance do laboratório:** os REQUIRES_EXPERIMENT de conteúdo e do GI (R&D-11 §9) continuam abertos.

## 4. Decisões por responsável
| Quem | O quê |
|---|---|
| **PO** | Nenhuma pergunta de produto aberta |
| **Diretor** | Aceite do R&D-12. O aceite do R&D-11 não foi citado. Emendas versionadas do ADR-027 e da matriz da fatia 5 ("Incorporate into ADR-027 and slice5 acceptance matrix", ação do GI) |
| **Architect/Validar** (via Diretor) | R1 (forma do END: ressimular ou parar no motor); R3/R7 (deduplicação de alertas); R4 (ZERO na queda); R5 (protocolo de travas da guarda e da custódia) |

## 5. Revisão independente
Review HIGH (`ccgs-code-reviewer`, somente leitura):
- **Rodada 1: CHANGES_REQUIRED**, com 2 MAJOR, 8 MINOR e 5 NIT. Os MAJOR:
  - a extensão "conta inteira" atribuída ao PO, quando é do Diretor;
  - cobertura da liquidação exagerada, com checks válidos por construção.
- **Correções:**
  - rótulos;
  - checks discriminantes (PDR-3 77/77);
  - liquidação refeita com tsv idênticos;
  - campos das RIPs;
  - retomada.
- **Rodada 2: READY**, com 6 NIT corrigidos antes da entrega.
- **Conferido pelo revisor:**
  - os 16 sha256;
  - a reprodução byte a byte de `conc`, `micro` e da liquidação;
  - a convenção do tick no código do motor.
- NECESSARY_CODE: PASS.

## 6. Limites
- Só o rato e a tabela sintética `synA`.
- Depot, BANK, resgate e concorrência em modelo.
- Munição não exercitada.
- Supply não reproduzido numa segunda rodada.
- Nenhuma transação real: as medidas do GI ficam com a RIP-0022 no D-4, antes da fatia 5.
