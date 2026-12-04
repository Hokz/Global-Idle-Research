# R&D-08 — Relatório de entrega (`R&D-08_REVIEW_READY`, 2026-12-04 00:20 UTC)

**GO:** mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy` (2026-12-03 23:38 UTC).
**Base:** main do GI `ed317a8b` (sem commits novos); PR #143 aberto, head `e418e549`, lido só por snapshot. Nada foi escrito no GI, e o Game Studio não foi interrompido.

## Entregáveis
- **Estudo:** `studies/RD-08_LOOT_INTELLIGENCE.md`.
- **Recomendações:** `recommendations/RD-08_RECOMMENDATIONS.md` (R-08-1 a R-08-9).
- **Achados:** `FINDINGS_INDEX.md` (F-08-01 a F-08-15).
- **RIPs novas**, todas em `PENDING_DIRECTOR_APPROVAL`: RIP-0018, RIP-0019, RIP-0020 e RIP-0021.
- **Experimento:** `experiments/EXP-08-1/`, com evidência em `evidence/EXP-08-1/` (sha256 em `HASHES.txt`; o recorte determinístico é `grid-det.json`, `parity.json`, `partition.json` e os TSV).
- **Índice:** `RESEARCH_IMPLEMENTATION_INDEX.md`, seção R&D-08.

## Resultado em uma frase por tema
1. **RNG e D1:** manter. Só D1 é invariante a política, Stamina e bolsas (D2 muda a identidade em 58/80 corridas) e preserva a posição do fluxo do solo (D3 diverge em 10/40). Paridade solo 40/40, partição 10/10, conservação 1760/1760.
2. **Distribuição:** manter a ordem de slot. A concentração no slot 0 é temporária. As alternativas mudam de 0% a +3,7% em ×1. Com queda do Frontline, a ordem de slot coloca mais e, sem bênção, retém um pouco menos.
3. **Caídos e Stamina zero:**
   - as regras A e D funcionam como aprovadas;
   - sem 7 bênçãos, o caído perde a Loot Pouch e o Gold Pouch, e todas as corridas ×4 terminam em wipe sem nada retido;
   - o resto do Gold concentra 60–70% do Gold do rato no slot 0;
   - com o slot 0 sem Stamina, a party perde 50% do Gold, em vez de 17%.
4. **Filtro:** a Loot Policy basta como ferramenta do jogador.
5. **Capacidade:** a Capacity enche antes dos 20 espaços. O fall-through por candidato já é o orçamento pooled (+0 a +1 item por hora no oráculo).
6. **Overflow:**
   - domina uma caçada de 1 h: só com queijo, um Knight solo enche em cerca de 17 min;
   - uma troca por valor ficaria na ordem de 11% do valor perdido (valores sintéticos).
7. **Economia:** a party de 4 rende 1,87 × o solo de Gold para a conta. O valor real do loot depende de conteúdo que ainda não existe.
8. **Desempenho:**
   - o motor custa cerca de 0,6 s de relógio por caçada-hora;
   - com tudo cheio, o fall-through faz cerca de 35 idas ao banco por queda (estimativa de leitura).

## Decisões por responsável
| Quem | O quê |
|---|---|
| **Diretor** | RIP-0018: estender PTY9, PXP6 e PXP3 na fatia de ligação (técnica, P3). RIP-0019: ler as bolsas uma vez por liquidação, só depois de medir no banco (técnica; Validar para as guardas). RIP-0021: a forma determinística de encerrar no tick em que as bolsas enchem, se o PO escolher a opção (b). F-08-14: observação sobre o peso de não empilháveis. |
| **PO** | **RIP-0020 18.1**: para onde vai o resto do Gold quando o slot mais baixo está sem Stamina. A recomendação é (b), o slot mais baixo recompensado. A opção muda a leitura de uma regra `LOCKED` e do design §6.2. **RIP-0021 18.1/18.2** (Design Stress Test): o que fazer com a Loot Capacity cheia. A recomendação é (b), uma condição de parada opcional "nenhuma bolsa aceita a próxima queda", possivelmente uma emenda `LOCKED`; a troca por valor fica adiada. |
| **Pendências do PO** | A validação da RIP-0017 (criaturas, níveis, vocações, ML) continua `REQUIRES_EXPERIMENT`: só há ratos. |

## Revisão independente
Review HIGH (`ccgs-code-reviewer`):
- **Rodada 1:** CHANGES_REQUIRED, com 5 MAJOR e 10 MINOR/NIT, todos corrigidos.
- **Rodada 2:** CHANGES_REQUIRED, com 3 MINOR e 5 NIT, todos corrigidos.
- **Rodada 3:** **READY**. O revisor reproduziu os TSV, o `grid-det.json` e o `killfrac.tsv` byte a byte. NECESSARY_CODE: PASS.

## Limites
- Só o rato é autorado. `synA`, ×4, as cargas, os parâmetros de combate e os valores são sintéticos.
- O modelo de bolsa e Capacity em memória não foi comparado com o banco (pendente da decisão C1).
- O custo de banco é estimativa.
- O snapshot é de um PR aberto.

Parado aguardando o Diretor e o PO.
