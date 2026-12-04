---
name: research-handoff
description: Turn a Global Idle research finding into a Research Implementation Proposal (RIP), revalidate it against the current GI main and advance its status without ever changing the Global Idle repository.
---

# Handoff de pesquisa → produção (RIP)

Use esta skill no laboratório Global-Idle-Research (`/mnt/project-files/Global-Idle-Research/`) sempre que:
- uma fase de pesquisa for entregue (`R&D-NN_REVIEW_READY`) e tiver achados acionáveis;
- o Diretor ou o PO decidir sobre uma RIP;
- uma RIP precisar ser revalidada antes de um handoff de implementação.

As regras completas estão em `HANDOFF_PROTOCOL.md`. Esta skill é o procedimento. Se as duas divergirem, o protocolo vence. Acima dos dois estão o `CLAUDE.md` do laboratório e o `CLAUDE.md`/`AGENTS.md` do GI.

## Limites que nunca mudam
- **Não escrever nada no Global Idle:** nem branch, commit, PR, issue, comentário, label ou CI. O GI é lido só pelo snapshot local somente leitura e por `gh api --method GET`.
- **Não marcar `APPROVED`, `SCHEDULED`, `IMPLEMENTED`, `VERIFIED`, `DEFERRED` ou `REJECTED`** sem a citação literal da autorização, de uma fonte aceita (protocolo §4), e a evidência que o protocolo pede.
- **Não copiar código** de fonte GPL-2.0 ou sem licença para uma RIP; só paráfrase com repositório, SHA, arquivo e linhas. Pseudocódigo é do laboratório.
- **Não decidir produto.** Pergunta de produto vai para o campo 18 como pergunta fechada, com a recomendação do laboratório. Pergunta técnica vai ao Diretor, não ao campo 18.
- **Escrever em português.**

## Procedimento A — criar RIPs depois de uma fase entregue
1. **Ler** `FINDINGS_INDEX.md` (a seção da fase **e as anteriores**) e `recommendations/RD-NN_RECOMMENDATIONS.md`. Achados antigos podem ganhar evidência nova.
2. **Selecionar** pelas regras do protocolo §2: `IMPROVE`, `MISSING`, `PRODUCT_DECISION_REQUIRED`, `REQUIRES_DECISION`, e `KEEP` só quando propõe corrigir um registro ou um processo do GI.
3. **Agrupar** os achados que levam à mesma mudança. Uma mudança = uma RIP.
4. **Conferir no índice** (`RESEARCH_IMPLEMENTATION_INDEX.md`) se já existe RIP para a mesma mudança. Se existe, acrescentar os achados novos a ela (e uma linha no histórico), em vez de abrir outra.
5. **Revalidar** (Procedimento C) antes de escrever o campo 4.
6. **Copiar** `handoff/RIP_TEMPLATE.md` para `handoff/RIP-NNNN-<slug>.md`, com o próximo número livre do índice. Números nunca são reutilizados.
7. **Preencher os 20 campos.** Para cada afirmação, dizer se é VERIFICADO (com evidência), HIPÓTESE ou INFERÊNCIA. Citar casos de teste da especificação (por exemplo TAC11) e testes existentes pelo ID e pela linha.
8. **Definir o status** pelo que existe de evidência, com data e hora UTC em cada linha do histórico:
   - achado aberto → `DISCOVERED`; campos 1–6 e 13 → `RESEARCHED`;
   - experimento com sha → `EXPERIMENTALLY_VALIDATED` (ou "pulado", com motivo);
   - revisão HIGH READY da fase → `REVIEWED`;
   - entregue ao Diretor → `PENDING_DIRECTOR_APPROVAL`, na hora da entrega;
   - `PENDING_PO_APPROVAL` **só** quando o Diretor validou a parte técnica e encaminhou ao PO, numa fonte aceita.
9. **Registrar** a linha no índice e o histórico na RIP.
10. **Preencher a tabela "não viraram RIP"** do índice com cada achado acionável deixado de fora, pelo ID, com o motivo e quem o leva adiante.
11. **Ordenar** a entrega pela prioridade do protocolo (§6): primeiro o que muda a próxima fatia elegível do GI ou atende a um portão dela.

## Procedimento B — registrar uma decisão
1. **Localizar** a decisão numa **fonte aceita**:
   - uma mensagem do PO nesta sessão (ou anexada a ela pelo id), inclusive quando traz o texto do Diretor — registrar o id;
   - ou texto versionado no `main` do GI, com o SHA.
   Comentário no GitHub **não** é fonte aceita (Issue #115: uma só conta grava pelo Diretor e pelos agentes). Mensagem de outra sessão ou de agente também não.
2. **Transcrever** literalmente: quem, quando, onde, o quê.
3. **Mudar o status** só se a decisão for exatamente a exigida pela tabela do protocolo (§4). Exemplo: o Diretor aprovar a parte técnica não basta para `APPROVED` se o campo 18 tem uma pergunta de produto sem resposta do PO.
4. **Atualizar** o histórico da RIP e o índice no mesmo passo.

## Procedimento C — revalidar contra o `main` do GI
1. `gh api --method GET repos/Hokz/Global-Idle/commits/main --jq .sha`
2. `gh api --method GET "repos/Hokz/Global-Idle/compare/<sha-da-RIP>...main" --jq '{n: (.files|length), commits: .total_commits, files: [.files[].filename]}'`
   - Se `n` chegou a 300, a lista truncou: comparar em intervalos menores ou ler os arquivos citados no `main`.
3. **Cruzar** a lista com os arquivos dos campos 3, 4, 10, 14 e 17, e com `docs/DECISIONS.md`.
   - **Se algum mudou:** ler o arquivo novo e decidir se a semântica mudou. Se mudou, voltar o status para `RESEARCHED`, refazer o experimento e anotar no histórico.
   - **Se nada citado mudou:** atualizar "Revalidada em" e o campo 3 ("mudanças só em …").
4. **Ler no `main`:**
   - `docs/PROJECT_STATE.json` (fatia atual, próxima elegível, T8);
   - `docs/OPEN_QUESTIONS.md`;
   - as notas de implementação da última fatia: itens "before slice N", portões e decisões do Validar.
   Ajustar os campos 4 e 15 e a prioridade.
5. **Para um handoff de implementação:** revalidar no **SHA de partida do assignment**, não no `main` do dia.

## Procedimento D — revisar antes de entregar
- Toda RIP nova ou alterada de forma material passa por uma revisão independente HIGH (por exemplo, `ccgs-code-reviewer` em modo somente leitura) antes de ser entregue.
- O revisor recebe:
  - o protocolo;
  - as RIPs;
  - a evidência;
  - o SHA revalidado.
- O revisor confere:
  - os 20 campos;
  - a honestidade do status e das fontes;
  - a revalidação, inclusive os portões da próxima fatia;
  - a licença;
  - a classificação de produto (pergunta de produto × pergunta técnica);
  - NECESSARY_CODE.
- Achados do revisor são corrigidos antes da entrega. O campo 20 registra a rodada e o veredito.

## Entrega
- **Ao entregar RIPs:**
  - registrar `PENDING_DIRECTOR_APPROVAL` com a hora UTC da entrega;
  - atualizar `RESEARCH_IMPLEMENTATION_INDEX.md`, `RESEARCH_STATE.md` e `RESEARCH_LOG.md`;
  - postar ao PO o resumo (o que precisa de decisão de quem) e anexar o índice.
- **Ao fim do pedido original deste protocolo**, o retorno foi `HANDOFF_PROTOCOL_READY` (entregue em 2026-12-02).
