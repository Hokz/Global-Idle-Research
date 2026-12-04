# R&D-09 — Relatório de entrega (`R&D-09_REVIEW_READY`, 2026-12-04 01:45 UTC; reentregue 2026-12-04 02:04 UTC com as regras finais de capacidade do PO)

**Decisões do PO que governam a fase** (fonte aceita; texto literal em `CLAUDE.md`):
- id `cmsg_01XWsa6mSSiWGGnMLan9sMnXNFwDRxvL28x94sdDftGLD9` (01:10 UTC): contrato de recompensas revisado;
- id `cmsg_01XWsa6mSSiWGGnMLan9sMnX6oJAMo6N5UvASqT1PWi1Bv` (01:14 UTC): 10 regras de loot compartilhado e automação de bloqueios;
- id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQ8emuZuLB8eFe9zAepQCHu` (01:59 UTC): regras finais de capacidade (o loot coletado é preservado, o estado acima da capacidade fica retido, o loot novo que não cabe é rejeitado, os suprimentos são independentes).

**Base:** main do GI `ed317a8b`, sem mudança até 01:45; PR #143 aberto, head `e418e549`, lido só por snapshot. Nada foi escrito no GI, e o Game Studio não foi interrompido.

## Entregáveis
- **Estudo:** `studies/RD-09_SHARED_PARTY_LOOT.md`:
  - mapa de impacto no GI;
  - D1;
  - custódia, posse, distribuição e liquidação;
  - **15 decisões de gameplay em aberto, sem recomendação de regra** (a OD-7 foi fechada pelo PO e a OD-6 ficou reduzida).
- **Experimento:** `experiments/EXP-09-1/`; evidência em `evidence/EXP-09-1/` (sha256 em `HASHES.txt`).
- **Achados:** `FINDINGS_INDEX.md`, F-09-01..F-09-11.
- **RIPs:** em `RESEARCH_IMPLEMENTATION_INDEX.md`, seção R&D-09, com a tabela dos achados que não viraram RIP.

## Resultados
1. **D1 continua correto para o pool compartilhado.**
   - Paridade solo: 40/40.
   - Partição: 15/15, incluindo 4 corridas com bloqueio, queda e desbloqueio.
   - Conservação: 160/160.
   - Identidade: 0 diferenças em 16.100 comparações de itens elegíveis à raridade.
2. **A elegibilidade coletiva custa caro quando um sobrevivente esgota a Stamina.** Com o slot 0 esgotado aos 20 min:

   | | Coletivo | Por membro |
   |---|---|---|
   | Gold da hora | 28,7–34,0% | 49,8–60,4% |
   | XP da hora | 28,6–32,8% | 66,4–82,2% |

   Cada outro membro gasta de 37 a 40 min de Stamina durante o bloqueio. Um esgotado que cai deixa de bloquear (OD-15).
3. **Capacidade:**
   - sem queda, o pool coleta o mesmo que as bolsas por membro;
   - a regra 5 deixa um excedente já coletado de 170 a 988 oz, que o PO decidiu preservar (OD-7 fechada);
   - a forma de contar a contribuição de cada membro muda de 20 a 34% dos itens; os suprimentos não ocupam a capacidade compartilhada, e o resto (equipamento, reserva de suprimentos) segue aberto (OD-6, reduzida).
4. **O XP e as skills coletivos tocam o motor durante a corrida,** não só a liquidação (F-09-11, para o Diretor).

## Decisões por responsável
| Quem | O quê |
|---|---|
| **Diretor** | F-09-07: as emendas versionadas do contrato, com o mapa de impacto (estudo §1). F-09-11: portão coletivo de XP e skill no motor (ESCALATE_PRINCIPAL). RIP-0018: testes do contrato revisado. RIP-0021: forma determinística de encerrar a caçada. RIP-0019: recomendação `REJECTED` |
| **PO** | OD-1..OD-16 (estudo §5). Os principais: morte = queda? (OD-1); consumo de Stamina durante o bloqueio (OD-2); contribuição de capacidade de cada membro (OD-6, reduzida); custódia e destino ao fim da caçada (OD-9, OD-10); penalidade de morte sobre o pool (OD-12); respostas, padrões e disparo dos bloqueios (OD-13 = RIP-0021 18.1); solo (OD-14); incentivo de cair (OD-15); progresso de skill (OD-16) |
| **Decidido** | RIP-0020 `REJECTED` pelo PO ("superseded") |

## Revisão independente
Review HIGH (`ccgs-code-reviewer`):
- **Rodada 1:** CHANGES_REQUIRED (4 MAJOR, 13 MINOR), corrigida.
- **Rodadas 3 e 4** (regras finais de capacidade): a 3 pediu correções de texto (os invariantes fechavam a OD-12 e parte da OD-13); a 4 deu **READY**.
- **Rodada 2:** **READY**. O revisor reproduziu a evidência a partir dos arquivos do laboratório, sha256 a sha256. Os 3 MINOR e 3 NIT restantes foram corrigidos antes da entrega.
- NECESSARY_CODE: PASS.

## Limites
- **Conteúdo:** só o rato é autorado. Cargas, `synA`, ×4 e valores são sintéticos.
- **Modelo:** o pool é um modelo de laboratório sobre as funções reais do PR #143.
- **Motor:** roda com Stamina ampla. O portão coletivo foi aplicado só na liquidação.
- **Status das decisões:** as decisões do PO ainda não estão no `main`.

Parado aguardando o Diretor e o PO.
