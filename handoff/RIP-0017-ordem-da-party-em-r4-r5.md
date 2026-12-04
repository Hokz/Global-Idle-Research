# RIP-0017 — Fixar a ordem da party em testes e decidir a orientação de assento (R4/R5)

| Campo | Valor |
|---|---|
| Status | **`APPROVED`** (2026-12-03 23:38 UTC; não `SCHEDULED`) — técnica do **Diretor** (cobertura de regressão determinística em R4/R5) e produto do **PO** (pergunta 18.1: recomendações de formação **opcionais** na UI). O **conteúdo** das recomendações depende da validação que o PO pediu (criaturas, níveis, vocações, ML), ainda não feita |
| Prioridade | P3 — nenhuma mudança de comportamento; party sem partida (T8 HOLD) |
| Natureza | VERIFICADO (contratos e controles); INFERÊNCIA (o efeito do assento fora do ML0); HIPÓTESE (o mecanismo depois da queda do Knight) |
| Revalidada em | `ed317a8b` (main do GI, 2026-12-03 20:25 UTC; motor igual a `ea111dbd`; compare `ed317a8b...main` = 0 commits) |

## 1. Identificador
RIP-0017

## 2. Achados de origem
F-07-01, F-07-02, F-07-03; R-07-3, R-07-9.

## 3. Fontes e commits exatos
- GI `ed317a8b` (nenhum arquivo de `packages/game-engine` mudou desde `ea111dbd`):
  - `party-targeting.ts` :180-181 (`bySlot`) e :234-278 (`chooseByStrategy`, empate para o primeiro em ordem de slot);
  - `party-space.ts` :260-270 (`trailPredecessor`) e `party-hunt.ts` :506-524 (`relink`), :938-966 (`seatParty`);
  - `PHASE_4_SPEC.md` §9.6 :1325, :1340 ("Ties go to the lower slot — ADAPT"), :1374 (trilha); `OPEN_QUESTIONS.md` :225-229 (consequências da ordem da party: decididas em 2026-09-28).
- Referências: Canary `f6b81a85` `monster.cpp` :905-1063 (empate para o primeiro da lista de alvos) — só paráfrase, GPL-2.0.

## 4. O problema no GI atual
- A trilha e o desempate das criaturas seguem **a mesma** ordem de slot. Isso está decidido, mas é **implícito** no código: nenhum teste nomeia essa coincidência, e o EXP-07-1 mostra que ela tem consequência grande (trocar só uma das duas ordens derruba os wipes de 30 para 3 no laboratório).
- Uma refatoração futura em R4/R5 (party com partida) poderia separar as duas ordens sem querer, e o comportamento mudaria sem nenhum teste falhar.
- A tela de party ainda não existe (R4/R5). Se ela vai orientar o jogador sobre o assento é pergunta de experiência do jogador, do PO.

## 5. Solução proposta
1. **Testes (técnico, para o Diretor):** no assignment de R4/R5, exigir testes que fixem que (a) o desempate das criaturas e (b) a trilha seguem a ordem de slot, e repetir os controles do EXP-07-1: identidade da party com o motor, partição k ∈ {1, 5, 30}, solo inalterado e zero violações da ordem PO-Q7.
2. **Orientação de assento (produto, para o PO):** pergunta 18.1.

Nenhuma regra de jogo muda.

## 6. Alternativas consideradas
- **Não fazer nada:** a coincidência continua só implícita; risco de regressão silenciosa em R4/R5.
- **Separar trilha e desempate (reduz wipes no laboratório):** rejeitada aqui — muda contrato decidido; o GO do R&D-07 pede para preservá-lo. Fica como informação ao PO (R-07-2).
- **Orientação de assento específica por vocação:** não recomendada agora (pergunta 18.1).

## 7. Evidência experimental
EXP-07-1, `evidence/EXP-07-1/` (sha256 em `HASHES.txt`): `equiv.json` (identidade 96/96 e 48/48, solo 48/48, completude 48/48 + 48/48, partição 84/84); `order-*-summary.tsv` e `effects.tsv` (F/T); `healpos.ts` (controle positivo da prioridade de cura). Só ratos; ML real ilustrativo.

## 8. Benefícios esperados
Medido: nenhum ganho de jogo (não muda comportamento). Estimado: uma regressão silenciosa da ordem da party passa a falhar em teste.

## 9. Complexidade computacional
Nenhuma mudança em tempo de execução; só testes.

## 10. Compatibilidade com regras LOCKED
PO-Q5 (`LOCKED`, `DECISIONS.md` :875-896) intacto; empate e trilha (SPEC §9.6; `OPEN_QUESTIONS.md` :225-229) **fixados**, não mudados. Sem conflito.

## 11. Determinismo e RNG
Os testes só observam; nenhum sorteio novo. A orientação de UI não toca a simulação.

## 12. Risco de regressão solo e party
Nenhum: só testes e, se o PO quiser, texto de UI. O solo VERIFIED não é tocado.

## 13. Licença
Canary lido e parafraseado; nada copiado.

## 14. Sistemas afetados e dependências
Testes de `packages/game-engine` (party), tela de party de R4/R5. Depende do assignment de R4/R5; independe das RIP-0014/0015/0016.

## 15. Fase ou fatia recomendada
R4 (party com partida) para os testes; a fatia que especificar a tela de party para a pergunta 18.1.

## 16. Critérios de aceite
- Um teste falha se o desempate das criaturas deixar de seguir a ordem de slot.
- Um teste falha se a trilha deixar de seguir a ordem de slot.
- Os controles de identidade, partição e solo do EXP-07-1 têm equivalente na suíte de R4/R5.

## 17. Testes exigidos
Positivos (empate → slot mais baixo; trilha atrás do slot anterior), negativo (uma ordem trocada é detectada), partição (k ∈ {1, 5, 30}), solo igual. IDs: os de §9.6 (SLT18 já cobre a ausência de ameaça).

## 18. Decisões de PO necessárias
**18.1 — A tela de party deve orientar o assento?**
- (a) Sim, com texto específico (ex.: "com um druida de cura de aliado e um feiticeiro, sente o feiticeiro no Slot 2").
- (b) Sim, com texto genérico ("a ordem dos slots decide a formação e quem as criaturas preferem em empate").
- (c) Não agora; reavaliar com criaturas reais.

**Recomendação do laboratório: (c).** O efeito é firme só no ML0 com ratos (19 → 3 e 25 → 7 wipes), perto do ruído no ML real (12 → 4, 11 → 6) e nulo no KDsS; o mecanismo depois da queda do Knight é hipótese.

### Decisão do Diretor e do PO — 2026-12-03 23:38 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy`)
> "Director accepts the reported R&D-07 results and independent HIGH READY verdict."
>
> "RIP-0017 receives technical approval for deterministic regression coverage in R4/R5. UI formation recommendations remain pending PO decision."
>
> "GO — PO DECISION RATIFIED: RIP-0017. The Product Owner approves optional party formation recommendations in the UI.
> * Recommend positions without enforcing them.
> * Preserve manual slot selection.
> * No automatic rearrangement.
> * No new formation bonuses or penalties.
> * Validate recommendations across different creatures, levels, vocations and Magic Levels.
> * Preserve deterministic targeting, slot-order trail and solo compatibility.
> Director approves R4/R5 regression coverage."
>
> "Official approval: https://github.com/Hokz/Global-Idle/pull/141#issuecomment-7395798229" (citado como referência; a fonte aceita é a mensagem do PO nesta sessão)

- **Transcrição:** pergunta 18.1 → recomendações **opcionais** de posição na UI (uma forma de (a)/(b); a recomendação do laboratório era (c), e o PO decidiu de outro modo). Restrições: sem imposição, seleção manual preservada, sem rearranjo automático, sem bônus ou penalidade de formação, alvo determinístico, trilha em ordem de slot e solo preservados.
- **Pendência de pesquisa (do PO):** validar as recomendações com outras criaturas, níveis, vocações e Magic Levels antes de fixar o texto. Hoje só há ratos no GI, então essa validação fica `REQUIRES_EXPERIMENT` até existir conteúdo; o laboratório não fixa nenhuma recomendação específica por vocação antes disso.
- **Testes (campo 16/17):** aprovados como estão.
- **Status:** `PENDING_DIRECTOR_APPROVAL` → **`APPROVED`** (protocolo §4: técnica do Diretor + produto do PO). Não `SCHEDULED`.

## 19. Complexidade de implementação
S. Necessidade (AGENTS.md §12): os testes fixam um contrato já decidido cuja quebra o EXP-07-1 mostrou ter efeito grande; sem código de produção novo.

## 20. Resultado da revisão independente
Review HIGH (`ccgs-code-reviewer`) do R&D-07: rodada 1 CHANGES_REQUIRED (MAJOR-5 pediu esta RIP); rodada 2 CHANGES_REQUIRED (status adiantado e nome do slot, corrigidos); rodada 3 **READY**. NECESSARY_CODE: PASS. Pendências: nenhuma.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-03 20:25 | `DISCOVERED` | Laboratório | F-07-01..03, R-07-3, R-07-9 |
| 2026-12-03 20:25 | `RESEARCHED` | Laboratório | leitura de `party-targeting.ts`, `party-space.ts`, `party-hunt.ts`, SPEC §9.6, `OPEN_QUESTIONS.md` :225-229 |
| 2026-12-03 20:25 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-07-1 (`evidence/EXP-07-1/`) |
| 2026-12-03 20:31 | `REVIEWED` | Review HIGH (rodada 3 READY) | este campo 20 |
| 2026-12-03 20:32 | `PENDING_DIRECTOR_APPROVAL` | Laboratório (entrega R&D-07) | `studies/RD-07_REPORT.md` |
| 2026-12-03 23:38 | **`APPROVED`** | Diretor (técnica: regressão R4/R5) e PO (18.1: recomendações opcionais na UI), transcrito pelo laboratório | mensagem `cmsg_01XWsa6mSSiWGGnMLan9sMnX8YNLq7KAv9FQ5Tn2qAfUzy` |
