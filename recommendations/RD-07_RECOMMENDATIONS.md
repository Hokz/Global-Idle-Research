# R&D-07 — Recomendações (IA de monstro e efeito da ordem da party)

São propostas ao Diretor e ao PO, **nunca** PR.

**Evidência:** `studies/RD-07_MONSTER_AI.md`, `experiments/EXP-07-1/`, `evidence/EXP-07-1/` (hashes em `HASHES.txt`).

**Avisos:**
- Modelo de laboratório sobre o motor real do main `ed317a8b` (motor igual a `ea111dbd`): só ratos (autorado e ×3 a ×8), mapa do fixture, níveis 18 (Knight sem Exeta Res, como o contrato manda) e 20, composições de 3 atores do R&D-06, só a troca dos slots 1 ↔ 2.
- Perfis de alvo de laboratório são **conteúdo** (o `TargetingProfile` já é configurável por criatura, PO-Q5), não regra.
- Sorteio por papel e agendamento por fase são **instrumentos de medida**: não existem no GI e não se propõe que existam.
- O **Magic Level ilustrativo** é escolha do laboratório (R&D-06).
- Nenhuma recomendação autoriza mudança no GI nem reabre contrato `LOCKED` ou decidido (PO-Q5; `OPEN_QUESTIONS.md` :225-229; SPEC §9.6).

| ID | Recomendação | Classe | Prioridade | Confiança | Complexidade | Risco | Evidência / necessidade (AGENTS.md §12) |
|---|---|---|---|---|---|---|---|
| R-07-1 | **Manter os contratos da IA de monstro:** sem aggro/ameaça (PO-Q5 `LOCKED`, SLT18), taunt como único override, perfil por criatura, empate para o slot mais baixo, trilha atrás do Slot 1. Os dados não pedem regra nova. | KEEP | — | ALTA | — | — | Completude 48/48 + 48/48 (troca 1 ↔ 2, party de 3); nenhum caminho de ameaça; cura não gera alvo (`recordDamage`). |
| R-07-2 | **R-06-7 respondido em parte: o efeito da ordem vem da formação (F) e do desempate (T) juntos, não da ordem de ação nem da cura.** Trocar só um deles derruba os wipes; trocar os dois, no KDsS, só muda quem cai por último, e no KDS também ajuda porque o feiticeiro (que se cura) fica exposto no lugar do druida; o efeito aparece **depois da queda do Knight**. O mecanismo pós-queda é hipótese. Separar os dois canais seria mudar contrato decidido (empate ou trilha): **informação ao PO**, sem proposta; só vira pergunta se o PO quiser reabrir a ordem da party. | KEEP (informação ao PO) | — | ALTA (resultado V); BAIXA (mecanismo H) | M | ALTO (contrato) | F só ou T só: KDsS ML real 20: 30 → 3 e 30 → 4; KDS ML0 20: 25 → 2 (F). "c/ caído" quase igual entre as células, salvo no KDS ML real. |
| R-07-3 | **Pergunta ao PO (RIP-0017): a tela de party deve orientar o assento?** Com um druida de cura de aliado e um feiticeiro, sentar o feiticeiro no Slot 2 (índice 1; o Slot 1 é o Frontline) reduziu os wipes no ML0. **Recomendação do laboratório: não agora** — o efeito só é firme no ML0 com ratos, fica perto do ruído no ML real e o mecanismo é hipótese; reavaliar com criaturas reais. Orientação de experiência do jogador é do PO. | PRODUCT_DECISION_REQUIRED (RIP-0017) | P3 | MÉDIA no ML0; BAIXA no ML real | S | BAIXO | KDS → KSD: 19 → 3 e 25 → 7 (ML0); 12 → 4 e 11 → 6 (ML real, perto do ruído). KDsS: sem efeito. |
| R-07-4 | **Prioridade de cura: nada a mudar.** `lowestHealthAlly` decide pelo percentual; a ordem só desempata percentuais exatamente iguais (controle positivo). Com aliados iguais (party de 4) pode importar: não medido. | KEEP | — | ALTA (party de 3) | — | — | 480/480 pares idênticos com S antes de K; `healpos.ts`. |
| R-07-5 | **Agendamento S5 por ator (PO-Q7): manter.** Por fase não mudou nada relevante nesta amostra, mas existe caminho estrutural (Health Potion × cura de aliado); com o sorteio compartilhado mudaria todos os replays sem ganho. | KEEP | — | MÉDIA | — | — | Sorteio por papel: 479/480 desfechos idênticos; compartilhado: 60/480, Δwipes −2 a +3 por 120. |
| R-07-6 | **Taunt (Exeta Res) e perfis de criatura: balanço de conteúdo a medir com as criaturas reais**, quando houver conteúdo além do rato. No nível 20, com o rato do GI (nearest, sem troca) o taunt tende a reduzir wipes; com random e MIX tende a aumentar e custa abates. Nenhuma mudança de regra. | REQUIRES_EXPERIMENT | P3 | MÉDIA | — | BAIXO | `taunt-pairs.tsv` (nível 20): parcela do Knight sobe em 27/28; wipes só com × só sem taunt: N100c0 15 × 29, R100c0 10 × 3, MIX 20 × 11; abates −25,6 a +12,2. |
| R-07-7 | **Ordem de processamento no KDS ML real: separar o mecanismo** (quem golpeia primeiro em S2 decide qual rato morre antes?). | REQUIRES_EXPERIMENT | P3 | BAIXA (mecanismo H) | — | BAIXO | c/ caído −8 a −12 por 60, nos dois sorteios; wipes −4 a +2. |
| R-07-8 | **Seleção de ataque, distância, fuga, dança e volta ao spawn (Canary): não propor.** São regras novas de criatura; só entram por decisão de produto, com fase dona. | KEEP (não propor) | — | ALTA | L | ALTO (regra nova) | Leitura: Canary `monster.cpp` :2104-2149, :2452-2560; GI tem um golpe e só aproximação. |
| R-07-9 | **Critério de teste para R4/R5:** os testes de party devem fixar que o desempate e a trilha seguem a ordem de slot (hoje implícito) e repetir os controles do EXP-07-1 (identidade, partição, solo igual, sem violação PO-Q7). Uma mudança futura na ordem fica visível. Vai na RIP-0017. | IMPROVE (critério de teste; RIP-0017) | P3 | ALTA | S | BAIXO | `equiv.json`: identidade 96/96, 48/48, solo 48/48, partição 84/84. |

## Não viraram RIP
- R-07-1, R-07-4, R-07-5, R-07-8: KEEP que só confirma; nada a mudar no GI.
- R-07-2: KEEP; é informação ao PO — mudar o desempate ou a trilha reabriria contrato decidido, fora do GO ("Preserve … existing approved gameplay contracts").
- R-07-6 e R-07-7: REQUIRES_EXPERIMENT; viram RIP só com medida conclusiva.
- R-07-3 e R-07-9: **RIP-0017** (agrupadas: as duas tratam a ordem da party na fase dona R4/R5).
