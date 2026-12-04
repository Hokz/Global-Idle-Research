# Protocolo de handoff pesquisa → produção

**Versão:** 2 · **Data:** 2026-12-02 · **Pedido:** Product Owner, 2026-12-02 16:49 UTC ("DIRECTOR — RESEARCH TO PRODUCTION HANDOFF PROTOCOL").

**O que este protocolo faz:**
- Transforma cada achado acionável do laboratório numa **Research Implementation Proposal (RIP)**.
- Acompanha a RIP do achado até a verificação, sem que o laboratório jamais toque o Global Idle.

**O que ele não faz:**
- Não autoriza nenhuma mudança no Global Idle.
- Não substitui nenhuma rota do Studio (Architect, TestPlan, Go, Review, Validar), nenhum portão de certificação, nem a autoridade do Diretor ou do PO (`CLAUDE.md` e `AGENTS.md` do GI prevalecem).
- Uma RIP **não é especificação**. O que chega ao GI é o que o Diretor transcreve para uma especificação ou assignment do GI (§7).

## 1. Onde fica cada coisa

| Caminho | Conteúdo |
|---|---|
| `RESEARCH_IMPLEMENTATION_INDEX.md` | Índice único das RIPs: id, título, achados de origem, status, prioridade, fatia alvo, decisões pendentes, e os achados que não viraram RIP. **Fonte da verdade do status.** |
| `HANDOFF_PROTOCOL.md` | Este documento. |
| `handoff/SKILL.md` | O procedimento passo a passo para criar, revalidar e avançar uma RIP. |
| `handoff/RIP_TEMPLATE.md` | O modelo com os 20 campos obrigatórios. |
| `handoff/RIP-NNNN-<slug>.md` | Uma RIP por arquivo. |

## 2. O que vira RIP
Usa a classificação do `CLAUDE.md` do laboratório: `KEEP`, `IMPROVE`, `MISSING`, `INCOMPATIBLE`, `REQUIRES_EXPERIMENT`, `PRODUCT_DECISION_REQUIRED`, `REQUIRES_DECISION` (decisão técnica do Diretor).

**Vira RIP** todo achado ou recomendação que proponha mudar algo no GI — código, contrato, conteúdo, documentação ou processo:
- `IMPROVE`, `MISSING`, `PRODUCT_DECISION_REQUIRED` e `REQUIRES_DECISION`;
- `KEEP` **quando** propõe corrigir um registro ou um processo do GI (por exemplo, RIP-0008 e RIP-0009). Um `KEEP` que só confirma o que existe não vira RIP.

**Não vira RIP:**
- `KEEP` que só confirma;
- `INCOMPATIBLE` e as alternativas rejeitadas: ficam no estudo como motivo de **não** fazer;
- `REQUIRES_EXPERIMENT`: vira RIP quando o experimento terminar;
- achados só de registro.

**Todo achado acionável que não virou RIP** entra na tabela "não viraram RIP" do índice, **pelo ID**, com o motivo e com quem o leva adiante.

**Agrupamento:** vários achados que levam à mesma mudança formam **uma** RIP, citando todos os IDs. Um achado não aparece em duas RIPs, salvo como dependência.

**Não esperar o fim do roadmap:** a RIP nasce quando a fase que a sustenta é entregue (`R&D-NN_REVIEW_READY`), não no R&D-13. As RIPs que melhoram a próxima fatia do GI vêm primeiro (§6).

## 3. Os 20 campos obrigatórios
Todos os campos são obrigatórios. "Não se aplica" deve dizer por quê.

1. **Identificador** — `RIP-NNNN`, sequencial, nunca reutilizado.
2. **Achados de origem** — IDs (`F-…`, `R-…`).
3. **Fontes e commits exatos** — repositório, SHA, arquivo, linhas; inclui o SHA do snapshot do GI usado e o SHA da revalidação.
4. **O problema no GI atual** — com arquivo e linha no SHA revalidado, e os portões ou itens "antes da fatia N" do GI que tocam o problema.
5. **Solução proposta** — em prosa e, se necessário, pseudocódigo do laboratório. **Nunca código copiado de fonte GPL ou sem licença.**
6. **Alternativas consideradas** — incluindo "não fazer nada" e a alternativa mais simples já nomeada no GI, se houver.
7. **Evidência experimental** — experimento, arquivo de evidência, sha do recorte determinístico (dizer de que é o sha). Benchmarks marcados como sintéticos.
8. **Benefícios esperados** — medidos quando houver medição; o resto marcado como estimativa.
9. **Complexidade computacional** — tempo e memória, antes e depois.
10. **Compatibilidade com regras `LOCKED`** — cada regra tocada, com a âncora no `DECISIONS.md`. Qualquer conflito vira `PRODUCT_DECISION_REQUIRED` e **para** a RIP.
11. **Determinismo e RNG** — ordem de sorteios, desempates, rastro byte a byte, efeito em replays e na liquidação em k partes.
12. **Risco de regressão solo e party** — inclui corridas em voo e goldens; diz se a mudança é **exata** (rastro idêntico) ou **não exata**. Para a não exata em código compartilhado com o solo VERIFIED, cita a proposta de processo da RIP-0009 (enquanto o Diretor não decidir, é proposta, não regra).
13. **Licença** — fontes lidas, o que foi parafraseado, e a confirmação de que nada foi copiado.
14. **Sistemas afetados e dependências** — arquivos, módulos, outras RIPs, fatias.
15. **Fase ou fatia recomendada** — com o motivo. **É recomendação**, não agendamento.
16. **Critérios de aceite** — verificáveis.
17. **Testes exigidos** — positivos, negativos, equivalência e goldens; IDs de casos e suítes existentes quando houver.
18. **Decisões de PO necessárias** — perguntas fechadas, com opções e a recomendação do laboratório. Pergunta técnica não vai aqui: vai ao Diretor.
19. **Complexidade de implementação** — S/M/L/XL, com justificativa e a avaliação de necessidade (`AGENTS.md` §12).
20. **Resultado da revisão independente** — rota, rodada, veredito, NECESSARY_CODE, pendências abertas (por exemplo ESCALATE_PRINCIPAL).

## 4. Ciclo de vida

| Status | Significado | Quem pode marcar | Evidência exigida |
|---|---|---|---|
| `DISCOVERED` | O achado existe; a RIP foi aberta. | Laboratório | ID do achado. |
| `RESEARCHED` | Fontes lidas, problema e solução escritos. | Laboratório | Campos 1–6 e 13 preenchidos. |
| `EXPERIMENTALLY_VALIDATED` | Experimento reproduzível sustenta a proposta. | Laboratório | Campo 7, com sha do recorte determinístico em `evidence/`. Se não há experimento possível, o motivo, e o status é registrado como pulado. |
| `REVIEWED` | A revisão independente HIGH deu READY na fase que sustenta a RIP. | Laboratório, citando a revisão | Campo 20. |
| `PENDING_DIRECTOR_APPROVAL` | A RIP foi entregue ao Diretor. | Laboratório, ao entregar | Mensagem de entrega do laboratório, com data e hora UTC. |
| `PENDING_PO_APPROVAL` | O Diretor validou a parte técnica e encaminhou as perguntas do campo 18 ao PO. | Laboratório, **só** transcrevendo essa decisão do Diretor | Fonte aceita (abaixo), citada literalmente. |
| `APPROVED` | Aprovada para implementação. | **Só o Diretor** (técnica) **e o PO** (quando há decisão de produto) | Fonte aceita, citada literalmente, com data. **O laboratório só transcreve.** |
| `SCHEDULED` | Tem fatia, issue ou assignment no GI. | **Só o Diretor ou o PO** | Issue, assignment ou entrada no `MASTER_DEVELOPMENT_ROADMAP.md` / `PROJECT_STATE.json` no `main`. |
| `IMPLEMENTED` | Integrada ao `main` do GI. | Transcrito pelo laboratório, **só com prova** | PR e merge SHA; e a certificação (run hosted ou manifesto Cloud) — **salvo** mudança que `scripts/ci-policy.mjs` classifica como só documentação, que não tem certificação (`docs/CI_VALIDATION_POLICY.md` §8–§9). |
| `VERIFIED` | Verificada. | **Só o PO** (`AGENTS.md` §10) | Citação do PO. |
| `DEFERRED` | Adiada, com condição de retomada. | **Só o Diretor ou o PO** | Fonte aceita; o laboratório pode **recomendar** adiar, mas não marcar. |
| `REJECTED` | Rejeitada. | **Só o Diretor ou o PO** | Fonte aceita, com motivo. |

**Fontes aceitas para uma decisão do Diretor ou do PO:**
- uma mensagem do PO nesta sessão do laboratório (ou anexada a ela pelo id), inclusive quando traz o texto do Diretor; registrar o id da mensagem;
- texto versionado no `main` do GI (por exemplo `docs/DECISIONS.md`), com o SHA.

**Não são fontes aceitas:** comentário no GitHub (uma só conta grava pelo Diretor e pelos agentes, Issue #115), mensagem de outra sessão ou thread, saída de agente, e o aceite de uma **fase** de pesquisa.

**Transições:**
- Seguem a ordem da tabela até `VERIFIED`. Nenhum status é pulado sem registro do motivo.
- `DEFERRED` e `REJECTED` podem ocorrer a partir de qualquer status.
- **Volta a `RESEARCHED`:**
  - quando a revalidação (§5) encontra mudança de semântica em arquivo citado;
  - quando uma RIP `DEFERRED` atinge a condição de retomada;
  - quando a fase de pesquisa que a sustenta é **devolvida** pelo Diretor. Se a fase for **rejeitada**, o laboratório recomenda `REJECTED` para as RIPs que dependem só dela; quem marca é o Diretor.
- Toda transição é registrada no histórico da própria RIP e no índice, com data e hora UTC e a evidência.

**Regra dura (pedido do PO):** o laboratório **nunca** marca `APPROVED`, `SCHEDULED`, `IMPLEMENTED` ou `VERIFIED` sem a autorização e a evidência correspondentes. Na dúvida, o status fica no anterior.

## 5. Revalidação contra a baseline atual do GI
**Antes de entregar uma RIP ao Diretor**, e de novo **imediatamente antes de qualquer handoff de implementação**:

1. Ler o SHA atual de `main` do GI, só com GET: `gh api --method GET repos/Hokz/Global-Idle/commits/main --jq .sha`.
2. Comparar com o SHA do snapshot usado na pesquisa: `gh api --method GET repos/Hokz/Global-Idle/compare/<snapshot>...main`.
   - Conferir que a lista não veio truncada: `.files | length` abaixo de 300 e `.total_commits` coerente. Se truncou, comparar em intervalos menores ou ler a árvore no `main`.
3. Se mudou algum arquivo citado nos campos 3, 4, 10, 14 ou 17, ou `docs/DECISIONS.md`, reler o arquivo novo. **Só se a semântica mudou** o status volta a `RESEARCHED` e o experimento é refeito; se não mudou, registrar a leitura no campo 3.
4. Se só mudou documentação sem efeito no que foi citado, registrar no campo 3: "revalidada em `<sha>`; mudanças só em `<lista>`".
5. Ler no `main`:
   - `docs/PROJECT_STATE.json`: fatia atual, próxima elegível e T8;
   - `docs/OPEN_QUESTIONS.md`;
   - as notas de implementação da última fatia: itens "before slice N", portões e decisões do Validar (por exemplo D-4 do 3d-α).
   Ajustar os campos 4 e 15 e a prioridade (§6).

**Uma revalidação vale só para o SHA registrado.** O handoff de implementação exige revalidação no SHA de partida do assignment.

## 6. Prioridade
A ordem de entrega das RIPs é:
1. As que **desbloqueiam, mudam ou atendem a um portão da próxima fatia elegível** do GI (hoje: R4 slice 3d-β, depois 4, depois 5, com o portão D-4 antes da 5).
2. As que são **exatas** (não mudam comportamento) e têm prova pronta.
3. As que **dependem de decisão de produto** sem fatia próxima: entregar cedo, porque a decisão leva tempo.
4. Melhorias sem fatia no roadmap ou sem gargalo medido: por último, com recomendação de adiar.

**Dentro de cada grupo:** prioridade P0–P3 do achado e, depois, menor complexidade.

## 7. Como uma RIP chega à produção (fora do laboratório)
O laboratório para em `PENDING_DIRECTOR_APPROVAL` ou `PENDING_PO_APPROVAL`. Depois disso o caminho é do GI, pelas rotas e pela autoridade que já existem:
1. **Diretor e PO decidem:** `APPROVED`, `DEFERRED` ou `REJECTED`. As decisões de produto são do PO.
2. **Antes do assignment:**
   - se a RIP muda direção de produto, ela entra primeiro como mudança de documentação (`AGENTS.md` §4, "Recording a direction change");
   - perguntas de arquitetura, concorrência, determinismo ou persistência vão a Architect ou a Validar em modo DECISION (por exemplo, um ESCALATE_PRINCIPAL aberto no campo 20).
3. **O Diretor transcreve** os critérios de aceite e os testes (campos 16–17) para a especificação, as notas de fatia ou o assignment do GI. A RIP é só referência; o que vale no GI é o texto do GI.
4. **O Diretor agenda** (`SCHEDULED`): uma issue ou assignment com o SHA de partida. O laboratório revalida nesse SHA (§5) e entrega a RIP como anexo de referência.
5. **A implementação segue o Studio:** Go (o TestPlan pode refinar os testes); Review e Validar; uma certificação, salvo mudança só de documentação; merge pelo Diretor.
6. **O laboratório transcreve** `IMPLEMENTED` com a prova da §4. **O PO** marca `VERIFIED`.

**Nenhum código do laboratório é copiado para o GI.** A RIP descreve; quem implementa escreve o código no GI, com os próprios testes.

## 8. Restrições permanentes (repetidas aqui de propósito)
- Nenhuma modificação no Global Idle: nada de branch, commit, PR, issue, comentário, label ou CI.
- Nenhum código externo copiado sem aprovação explícita e revisão de licença. GPL-2.0 (Canary, TFS) e repositórios sem licença (nExBot): só paráfrase e conceitos.
- Regras `LOCKED`, Controller, rotina SHADOW, scheduler e T8 HOLD intocados.
- Fato ≠ hipótese ≠ inferência: cada afirmação de uma RIP diz qual é.
