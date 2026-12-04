# RIP-0001 — Definir o "alvo atual do Frontline" em `ASSIST_FRONTLINE`

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` — **decisões de produto do PO registradas** (abaixo); falta a validação técnica para R5 e a aprovação técnica do Diretor |
| Prioridade | P1 — **grupo 1** do protocolo §6: a definição é necessária **antes do GO da 3d-β** |
| Natureza | VERIFICADO (a ambiguidade e as medições); a escolha é de produto; a exclusão da leitura (c) é INFERÊNCIA |
| Revalidada em | **`ea111dbd`** (main do GI, fatia 3d-β; R&D-05, 2026-12-03 ~02:46 UTC); antes `d4c82a46` |

## 1. Identificador
RIP-0001

## 2. Achados de origem
F-01-03, R-01-1.

## 3. Fontes e commits exatos
- **GI snapshot `112a753f`:**
  - `PHASE_4_SPEC.md` §11.5 (:1661-1662, os valores de R5) e a tabela de §11.2 (linha *role*: "Slot 1 is the Frontline", por **posição**); PO-Q7 = A na tabela de decisões (:288);
  - `PHASE_4_SPEC.md` :2751, TAC11: "`ASSIST_FRONTLINE` attacks the Frontline's target in reach, else falls back";
  - `tests/integration/phase-4-tactics.test.ts` :434-435: os valores de R5 são só nomeados, não executados;
  - `party-hunt.ts`: `chooserFor` :312; chamada na etapa S2 :431; etapa S5 (`slotStep`) :522-529, chamada :525;
  - `tactics.ts:23` ("R5 adds `ASSIST_FRONTLINE`, `LOWEST_HEALTH_IN_REACH`");
  - `PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :198-199 (a reconciliação C11 do `ASSIST_FRONTLINE` é da 3d-β) e :160-182 (o texto ratificado da regra de trilha `LOCKED`: "if it is downed, the first surviving member leads").
- **Revalidação:** `compare/112a753f...d4c82a46` muda só `AGENTS.md`, `docs/DECISIONS.md`, `docs/DESIGN_INDEX.md`, `docs/MASTER_DEVELOPMENT_ROADMAP.md`, `docs/OPEN_QUESTIONS.md`, `docs/PROJECT_STATE.json` e uma tabela de ponteiros em `PHASE_4_R4_DESIGN_PROPOSAL.md`. Nenhum arquivo citado acima mudou. `PROJECT_STATE.json` confirma que a 3d-β é a próxima fatia elegível (só com GO do Diretor).
- **Referências:** Canary S7 `f6b81a85` e vBot (S8) — nenhuma tem "assistir o Frontline"; a política é do GI.

## 4. O problema no GI atual
- `ASSIST_FRONTLINE` foi aprovada pelo PO (PO-Q7 = A), mas o texto não diz o que é "o alvo atual do Frontline".
- No GI o ator **não tem alvo persistido**: `FIRST_IN_REACH` é recalculado a cada chamada. `chooserFor` é chamado duas vezes por tick, na etapa S2 (ataque, :431) e na S5 (Attack Spell, :525).
- Por isso "o alvo do Frontline" tem mais de uma leitura válida, e elas dão resultados diferentes.
- **Segunda lacuna:** o Frontline é o Slot 1 por posição. Pela regra de trilha `LOCKED`, quando o Slot 1 cai, "o primeiro membro sobrevivente lidera". O texto não diz se, nesse caso, "o Frontline" de `ASSIST_FRONTLINE` passa a ser esse líder temporário.
- O código ainda não implementa a política (`tactics.ts:23`; o teste só nomeia o valor): o defeito é de **especificação**, não de código.
- **Momento:** a C11 é a reconciliação dessa política com a especificação, e é da 3d-β. A definição precisa existir **antes do GO da 3d-β**, mesmo que a implementação fique para R5.

## 5. Solução proposta
O PO responde às duas perguntas do campo 18, e a C11 registra as respostas.
- **Pergunta 1 — qual escolha do Frontline:**
  - **(a)** a escolha que o Frontline fez **no mesmo tick e na mesma etapa** (S2 ou S5);
  - **(b)** a escolha que o Frontline fez **no tick anterior**.
- **Pergunta 2 — Slot 1 caído:** o seguidor usa `FIRST_IN_REACH`, ou o alvo do líder temporário da trilha?
- Nas duas leituras, se o Frontline (ou o líder escolhido na pergunta 2) está ausente, ou o alvo dele está fora do alcance do seguidor, o seguidor usa `FIRST_IN_REACH` (TAC11: "else falls back").
- **Leitura (c), "alvo persistido do Frontline": fora, por INFERÊNCIA do laboratório.** O Diretor decidiu em 2026-12-02 16:06 UTC "não introduzir histerese nem alvo persistido em produção". O laboratório lê essa decisão como cobrindo (c). **O PO pode reabrir (c)**, porque a decisão do Diretor tratava de histerese em geral, não desta política.

**Duas ramificações de implementação — as saídas possíveis da reconciliação C11:**
- O contrato adjudicado do R4 já põe `ASSIST_FRONTLINE` na 3d-β (comentário `6867305689` do PR do R4, linha α1: "3d-β = … `ASSIST_FRONTLINE` (D12)"). A C11 é "the D12 versus SPEC:288 / :1633-1634 reconciliation for `ASSIST_FRONTLINE`" (comentário `6867305949`); SPEC:288 põe os valores em R5.
- **Saída 1 — na 3d-β** (fronteira D12): a política é implementada na 3d-β.
- **Saída 2 — em R5** (SPEC:288, `tactics.ts:23`): a 3d-β registra só o texto.
- Nenhuma das duas é o "plano atual": quem escolhe é a C11. Os comentários do GitHub são citados só como **fonte do escopo** da C11, não como decisão (protocolo §4).

## 6. Alternativas consideradas
- **(c) alvo persistido:** excluída pela leitura do laboratório da decisão do Diretor (INFERÊNCIA; reabrível pelo PO).
- **Não definir agora:** deixa o caso indefinido até virar contrato público na fatia 5. Rejeitado.
- **Pontuação ou histerese do nExBot/vBot:** rejeitada no R&D-01 (R-01-4) e pelo Diretor.

## 7. Evidência experimental
EXP-01-1 revisão 2: `evidence/RD-01/EXP-01-1_results_deterministic.json`, sha256 do arquivo `76dd22ae…` (`evidence/RD-01/EXP-01-1_hashes.txt`). Sintético (atores parados).
- Com o Frontline em `FIRST_IN_REACH`, nem (a) nem (b) mostraram foco mensurável.
- Trocas de alvo: **+14% em (a)**; em (b), iguais à base, dentro do desvio.
- O caso do Slot 1 caído **não foi medido**.
- **(b) e a liquidação em k partes:** (b) lê a escolha do tick anterior. Se a liquidação partir a corrida entre dois ticks, o valor precisa atravessar a fronteira. O laboratório **não verificou** isso. Se o PO escolher (b), a questão vai como **ESCALATE_PRINCIPAL** (determinismo e persistência) ao Validar em modo DECISION.

## 8. Benefícios esperados
- Fecha dois casos indefinidos antes de virarem contrato.
- Não há ganho de jogo medido. O benefício é contratual: previsibilidade e testabilidade.

## 9. Complexidade computacional
O(n) por chamada, como hoje. Máximo medido: ~1,25 µs com 64 criaturas (F-01-14).

## 10. Compatibilidade com regras LOCKED
- Não toca fórmulas `LOCKED`.
- PO-Q7 = A está aprovado; esta RIP só pede a definição que falta.
- A pergunta 2 toca a regra de trilha `LOCKED` (o líder temporário) só como **leitura**: não a muda.

## 11. Determinismo e RNG
- Nenhuma das leituras sorteia nada.
- (a) não cria estado entre ticks.
- (b) cria dependência entre ticks: ver o campo 7 (liquidação em k partes, ESCALATE_PRINCIPAL se escolhida).

## 12. Risco de regressão solo e party
- **Solo:** nenhum; não há Frontline.
- **Party:** a política ainda não existe; a regressão é nula até ela ser implementada. Depois da fatia 5, mudar a leitura é mudança não exata (ver RIP-0009).

## 13. Licença
Nenhum código lido serve de base; a política é do GI. Nada copiado.

## 14. Sistemas afetados e dependências
- **Código:** `tactics.ts` (política), `party-hunt.ts` (`chooserFor`, S2 e S5).
- **Documentos:** C11 da 3d-β; `PHASE_4_SPEC.md` §11.5 e TAC11.
- **Depende de:** nenhuma RIP. Pode ser decidida junto da RIP-0002.

## 15. Fase ou fatia recomendada
- **Decisão:** **antes do GO da 3d-β**, para a C11.
- **Implementação:** na 3d-β ou em R5, conforme a saída da C11 (campo 5).
- É recomendação, não agendamento.

## 16. Critérios de aceite
- O texto da C11 nomeia a leitura escolhida, o caso do Slot 1 caído e o *fallback*.
- TAC11 passa pela leitura escolhida.
- Um teste cobre o Slot 1 caído pela resposta da pergunta 2.

## 17. Testes exigidos
- **TAC11** (`PHASE_4_SPEC.md:2751`), hoje só nomeado em `phase-4-tactics.test.ts:434-435`.
- **Positivo:** o seguidor ataca o alvo do Frontline ao alcance.
- **Negativo:** o alvo do Frontline está fora do alcance do seguidor, que cai em `FIRST_IN_REACH`.
- **Slot 1 caído**, pela pergunta 2.
- **Equivalência solo:** `phase-4-r4-k1-solo-equivalence`.

## 18. Decisões de PO necessárias
1. **"O alvo atual do Frontline" é (a) a escolha dele no mesmo tick e na mesma etapa, ou (b) a do tick anterior?**
   - Medido: (a) teve +14% de trocas; (b) ficou igual à base, dentro do desvio; nenhuma das duas mostrou foco.
   - **Recomendação do laboratório:** (a). É a mais simples e não cria dependência entre ticks (nem a questão de liquidação do campo 7). O custo é o aumento de trocas medido.
2. **Com o Slot 1 caído: o seguidor usa `FIRST_IN_REACH`, ou o alvo do líder temporário da trilha?**
   - **Recomendação do laboratório:** `FIRST_IN_REACH`. "Frontline" é posição; o líder temporário só conduz a trilha. INFERÊNCIA, sem medição.
3. (Opcional) O PO quer reabrir a leitura (c), alvo persistido? O laboratório a considera excluída pela decisão do Diretor.

## 19. Complexidade de implementação
S. Uma leitura da escolha já calculada e o caso de queda. Necessidade: fecha casos indefinidos de uma política aprovada.

## 20. Resultado da revisão independente
- R&D-01: Review HIGH com 13 apontamentos corrigidos; re-verificação com 3 MINOR de texto corrigidos (`studies/RD-01_REPORT.md`).
- O Diretor aceitou o R&D-01 em 2026-12-02 16:06 UTC e registrou que F-01-03 segue "pendente de decisão do PO e **validação técnica**". Por isso o status é `PENDING_DIRECTOR_APPROVAL`, e não `PENDING_PO_APPROVAL`.
- Revisão HIGH do protocolo de handoff (rodadas no `RESEARCH_IMPLEMENTATION_INDEX.md`).

## Decisões registradas
Fonte: mensagem do PO nesta sessão, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz`, 2026-12-02 21:27 UTC (traz o "DIRECTOR GO — EXP-02-2 + R&D-03" e as "PRODUCT OWNER — APPROVED GAMEPLAY DECISIONS").
- **PO, literal:** "ASSIST_FRONTLINE: same-tick Frontline target." e "Frontline down: FIRST_IN_REACH fallback." Respondem às perguntas 1 (leitura **(a)**) e 2 do campo 18. A pergunta 3 (reabrir (c)) não foi reaberta.
- **Diretor, literal:** "ASSIST_FRONTLINE implementation remains scheduled for R5, pending PO decisions and technical validation." A saída da C11 fica, portanto, **em R5**.
- **PO, literal:** "Validate technical feasibility and deterministic execution for R5."
- **Por que não `APPROVED`:** o Diretor condiciona à validação técnica. O laboratório entrega a validação abaixo; a aprovação técnica continua do Diretor.
- **Por que não `SCHEDULED`:** não há issue nem assignment de R5 no GI; "remains scheduled" se refere ao plano de SPEC:288, não a um assignment.

**Validação técnica do laboratório para R5 (leitura do snapshot `112a753f`):**
- **Ordem:** S2 (`attackStep`) e S5 (`slotStep`) percorrem `run.units` em ordem de índice (`party-hunt.ts` :428-435, :522-529). O Slot 0, o Frontline, escolhe antes dos seguidores no mesmo tick e na mesma etapa. VERIFICADO.
- **Como ler o alvo do Frontline:** na S5 a escolha é preguiçosa (`choose` só roda se o slot usar Attack Spell), então o Frontline pode não ter escolha registrada. A forma viável é **recalcular a política do Frontline, sobre o alcance do Frontline, na hora em que o seguidor escolhe**. Todas as políticas de R5 são puras e não sorteiam (`selectTarget`, `tactics.ts:274-283`), então o recálculo não consome RNG nem cria estado. INFERÊNCIA de implementação; precisa de teste.
- **Consequência do recálculo:** se o golpe do Frontline matou o alvo na S2, o seguidor não o vê mais e cai em `FIRST_IN_REACH`. É coerente com "same-tick".
- **Queda:** usar `!isActive(run, 0)` (`party-hunt.ts` :269-271) para o *fallback* em `FIRST_IN_REACH`.
- **Caso novo, técnico:** o próprio Frontline com `ASSIST_FRONTLINE` se referiria a si mesmo. Proposta: tratá-lo como `FIRST_IN_REACH` (o mesmo *fallback*). Decisão técnica do Diretor; não muda a escolha do PO.
- **Determinismo:** sem sorteio, sem estado entre ticks; a liquidação em k partes não é afetada. **Viável.**

## Revalidação no main `ea111dbd` (fatia 3d-β) — R&D-05, 2026-12-03
Pedida pelo Diretor às 02:31 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`): "Revalidate RIP-0001 and RIP-0002 against the integrated 3d-beta engine, preserving approved PO decisions."

**O que a 3d-β registrou sobre esta RIP** (`PHASE_4_R4_SLICE3DB_IMPLEMENTATION_NOTES.md` §7, VERIFICADO):
- Decisão sob o portão do Diretor: **opção A**, adiar `ASSIST_FRONTLINE` inteiro para R5 (valor do enum, decodificador, migração e TAC11 juntos). Nenhum código; `tactics.ts` intocado; `phase-4-tactics.test.ts`:435 ainda recusa o valor.
- A reconciliação C11 diz que o texto não conflita (PO-Q7 §11.5 :1660, TAC11, §9.6 :1378-1380); o conflito era de autoridade e de etapa, e ficou com R5.
- **Leitura aberta, registrada e não decidida no GI:** "o alvo atual do Frontline" pode ser (1) a escolha do Slot 0 na S2 deste tick, ou (2) um alvo reavaliado na vez do assistente.
- A decisão do PO de 21:27 UTC ("same-tick Frontline target"; "Frontline down: FIRST_IN_REACH fallback") **não está no main do GI**. Só existe nesta sessão. Transcrevê-la é do Diretor.

**O que mudou no código citado** (`compare/d4c82a46...ea111dbd`; linhas em `ea111dbd`):
- `chooserFor` :333 (antes :312), S2 `attackStep` :449-456, S5 `slotStep` :591-611, `isActive` :291-292. A ordem continua por índice de slot: o Slot 0 escolhe antes dos seguidores em S2 e em S5. VERIFICADO.
- A S5 agora também cura (SELF/ALLY) e lança Exeta Res antes do Attack Spell. O taunt muda o alvo **das criaturas**, não o do ator; a cura não mexe em alvo. Nenhuma das duas interage com a política. VERIFICADO.
- Tick da queda: S4 (queda) roda antes da S5. Se o Slot 0 cai na S4, `isActive(run, 0)` é falso na S5 e o seguidor usa `FIRST_IN_REACH`, como o PO decidiu. VERIFICADO na leitura do código.
- `tactics.ts` não mudou: `selectTarget` :274 continua puro e sem sorteio.

**As duas leituras "no mesmo tick" diferem, e a validação de 21:40 UTC as misturou.**
- A validação de 21:40 propôs recalcular a política do Frontline na vez do seguidor (é a leitura (2) da 3d-β). Mas ela também disse que, se o golpe do Frontline matou o alvo na S2, o seguidor "não o vê mais e cai em `FIRST_IN_REACH`". **Isso descreve a leitura (1), não a (2).** Na (2), o recálculo devolve o **próximo** alvo do Frontline; o seguidor só cai em `FIRST_IN_REACH` se esse próximo alvo estiver fora do alcance dele. Correção registrada aqui.
- **Medição (EXP-05-1, braços `assist-r1` e `assist-r2`):** o laboratório implementou as duas leituras numa cópia do motor `ea111dbd` (`experiments/EXP-05-1/make.py`, flag `assist`). A auditoria calcula as duas escolhas em toda chamada do seguidor.
  - Magic Level 0 do fixture (KDS, KDsS e KDDS; ×3, ×4 e ×5; 20 sementes; 600 ticks): em 636.938 chamadas as leituras escolheram criaturas diferentes **16 vezes** (0,0025%); em 4 de 180 pares de corridas o sha final difere.
  - Magic Level ilustrativo (×5, ×6 e ×8): **6** diferenças em 726.367 chamadas; 3 de 180 pares diferem.
  - O seguidor usou o alvo do Frontline em só **3–5%** das chamadas: nas duas etapas (S2 e S5) o alcance usado na escolha é a **adjacência** (`chooserFor`, `party-hunt.ts:333-339`, chama `inReachOf`, `hunt.ts:1679-1683`; o alcance do feitiço não entra, como o F-04-10 já registrou), e o seguidor raramente está adjacente ao alvo do Knight. (Corrigido depois da Review HIGH; a primeira versão dizia que a S5 usava o alcance de 3 tiles do Attack Spell, o que é falso.)
  - Partição k = 1, 5, 30: mesmo sha nas duas leituras (54/54 junto com os outros braços, `evidence/EXP-05-1/equiv.json`). Controle negativo: as duas leituras mudam o resultado contra a base (6/6).
- **Custo de cada leitura:** (1) precisa guardar a escolha S2 do Slot 0 durante o tick (estado transitório, nunca cruza tick nem fronteira de liquidação) e definir o que vale na S5. (2) não guarda nada: chama `selectTarget` com o alcance do Slot 0. As duas são deterministas e não sorteiam.
- **Ressalvas** (Review HIGH):
  - Nenhuma das duas leituras é literalmente a (a) do campo 5 ("a escolha que o Frontline **fez** no mesmo tick e na mesma etapa"): (2) recalcula a política do Frontline em vez de usar a escolha que ele fez; (1) usa a escolha da S2 também na S5. O literal do PO ("same-tick Frontline target") comporta as duas; por isso as decisões do PO ficam preservadas, mas o desvio do campo 5 fica declarado aqui.
  - Um Frontline sem Attack Spell (o Knight dos kits medidos) não faz escolha na S5; a (1) precisa dizer o que vale nesse caso (a escolha S2 do tick).
  - A medição foi feita só com o Frontline em `FIRST_IN_REACH`. Com `LOWEST_HEALTH_IN_REACH` (RIP-0002) a divergência entre (1) e (2) pode ser maior (H, não medido).
- **Recomendação técnica do laboratório: (2)**, a reavaliação na vez do seguidor. Motivo: a diferença de jogo medida é desprezível (≤ 0,0025% das escolhas), e (2) não cria estado nem regra extra para a S5. Cabe ao **Diretor**; se ele ler a escolha entre (1) e (2) como produto, ela vai ao PO como pergunta fechada, com esta medição.

**Decisões do PO preservadas:** mesmo tick e *fallback* `FIRST_IN_REACH` com o Frontline caído. **Status mantido** (`PENDING_DIRECTOR_APPROVAL`).

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~15:40 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-01-03 no R&D-01 (`RESEARCH_LOG.md` 15:40) |
| 2026-12-02 ~16:00 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-01-1 rev. 2, `76dd22ae…` |
| 2026-12-02 16:06 | `REVIEWED` | Laboratório | R&D-01 Review HIGH resolvida; fase aceita pelo Diretor |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:27 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório, transcrevendo | Decisões do PO (a) e *fallback* `FIRST_IN_REACH`; Diretor: R5, pendente de validação técnica; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` |
| 2026-12-02 ~21:40 | — | Laboratório | Validação técnica para R5 entregue (acima) |
| 2026-12-03 ~02:46 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Revalidada em `ea111dbd` (R&D-05): leitura aberta da 3d-β §7; leituras (1) e (2) medidas (16 em 636.938 e 6 em 726.367 chamadas divergem); validação de 21:40 corrigida; recomendação técnica (2) |
| 2026-12-03 03:21 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Seção R&D-05 revisada pela Review HIGH (READY na rodada 2); entrega `R&D-05_REVIEW_READY` |
