# R&D-07 — Relatório de entrega (`R&D-07_REVIEW_READY`, 2026-12-03 20:32 UTC)

**Autorização:** GO do Diretor, 2026-12-03 19:22 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX4SF7aKQwYgKKh6qTt3iE58`).
**Motor:** main do GI `ed317a8b` (revalidado às 20:25 UTC; `packages/game-engine` igual a `ea111dbd`), cópia local, só leitura. Nada foi escrito no GI. T8 HOLD respeitado.
**Revisão:** Review HIGH independente, somente leitura. Rodada 1 CHANGES_REQUIRED (5 MAJOR: Knight com Exeta Res no nível 18, fora do contrato; agendamento chamado de nulo estrutural; mecanismo afirmado além dos dados; números do taunt; falta de RIP). Rodada 2 CHANGES_REQUIRED (1 MAJOR de escopo, 7 MINOR). Rodada 3 **READY**; 2 NITs corrigidos. NECESSARY_CODE: PASS.

## Entregáveis
- Estudo: `studies/RD-07_MONSTER_AI.md` (§6 responde ao GO).
- Recomendações: `recommendations/RD-07_RECOMMENDATIONS.md` (R-07-1..9).
- Achados: `FINDINGS_INDEX.md`, F-07-01..12.
- Experimento: `experiments/EXP-07-1/`; evidência `evidence/EXP-07-1/` (17.280 corridas válidas; sha256 e comandos em `HASHES.txt`; a primeira rodada do nível 18, fora do contrato, em `fora-do-contrato/`).
- RIP nova: **RIP-0017** (testes que fixam a ordem da party em R4/R5; pergunta 18.1 ao PO), `PENDING_DIRECTOR_APPROVAL`.

## Resultados principais (modelo: ratos, ML ilustrativo do laboratório; nível 18 sem Exeta Res, como o contrato manda)
1. **Separação da ordem da party:** formação (F), processamento (P), prioridade de cura (H) e desempate das criaturas (T) explicam toda a troca dos índices 1 ↔ 2 (Slots 2 e 3) numa party de 3 (completude 48/48 + 48/48). Determinismo e solo preservados (partição 84/84; identidade 96/96, 48/48; solo 48/48).
2. **F e T:** trocar só um deles derruba os wipes (até 30 → 3); o efeito aparece depois da queda do Knight; antes dela o Knight recebe 78–92% dos golpes. Mecanismo pós-queda é hipótese. Separar os dois seria mudar contrato decidido: só informação ao PO.
3. **H:** sem efeito (480/480 pares idênticos) — a cura de aliado escolhe por percentual; a ordem só desempata igualdade exata.
4. **Agendamento:** sem efeito relevante (479/480), mas há caminho estrutural (Health Potion × cura de aliado). **P:** pequeno.
5. **IA de monstro:** sem aggro (contrato `LOCKED`), sem seleção de ataque, só aproximação. O desempate decide 3–97% das escolhas conforme a estratégia; a estratégia random (não a troca periódica) aumenta a perseguição e reduz wipes. Taunt no nível 20: sempre aumenta a parcela do Knight; com o rato do GI tende a reduzir wipes; com random/MIX custa abates.

## Decisões por responsável
- **Diretor:** RIP-0017 (técnica: testes de R4/R5 que fixam desempate e trilha em ordem de slot); aceite do R&D-07.
- **PO:** RIP-0017 pergunta 18.1 (a tela de party deve orientar o assento? recomendação do laboratório: não agora). Pendentes de antes: RIP-0015 perguntas 3 e 4.
