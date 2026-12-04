# Manifesto de publicação

Publicação do laboratório Global-Idle-Research como repositório privado `Hokz/Global-Idle-Research`, autorizada pelo PO e pelo Diretor (mensagem do PO de 2026-12-04 20:07 UTC, "DIRECTOR GO — RESEARCH REPOSITORY PUBLICATION").

- **Fonte:** `/mnt/project-files/Global-Idle-Research/`, no estado de 2026-12-04 (programa encerrado às 16:13 UTC; `RESEARCH_PROGRAM_CLOSED`).
- **Histórico Git:** o laboratório não tinha repositório Git. Este é o primeiro commit; o histórico do trabalho está em `RESEARCH_LOG.md`, `RESEARCH_IMPLEMENTATION_INDEX.md` (histórico do índice) e no campo 20 e no histórico de cada RIP.
- **Conteúdo não alterado:** nenhuma conclusão, status de RIP ou decisão foi mudada para a publicação. O único arquivo acrescentado é este manifesto.

## Excluído

| Arquivo | sha256 | Motivo |
|---|---|---|
| `evidence/RD-00/pathfinding_constants.txt` | `dfd41fa9e9a7faab16ff4f57ce4322444d1944b89d6b391bc851ab0cab475b3e` | Saída de `grep` com linhas literais do código C++ do Canary (GPL-2.0; S3/S7) e do GI. A regra do laboratório é "só paráfrase" para GPL-2.0. A paráfrase e as constantes estão em `studies/RD-00_ARCHITECTURE_MAP.md` e `studies/RD-02_PATHFINDING.md`. O arquivo continua em `/mnt/project-files/Global-Idle-Research/` (não publicado) |

## Auditoria antes da publicação (2026-12-04 20:10 UTC)

- **Segredos:** nenhum token, chave privada, senha, URL de banco ou arquivo `.env` (busca por padrões de tokens do GitHub, AWS, Slack, Google, OpenAI e JWT, chaves PEM, `password|secret|api_key|token = …`, `postgres://`).
- **E-mails:** nenhum endereço de e-mail.
- **Terceiros:**
  - nenhum bloco de código copiado de Canary, TFS, nExBot, vBot ou OTClient;
  - as referências são citadas por repositório, SHA, arquivo e linha, com paráfrase;
  - `evidence/RD-00/licenses.txt` cita só os cabeçalhos das licenças, para identificá-las;
  - `canary_baseline_drift.txt` é um `git diff --stat` (nomes de arquivos e contagens).
- **Código do Global Idle (mesmo dono, repositório privado):** os experimentos importam o motor do snapshot local em tempo de execução, sem copiá-lo. Duas exceções levam trechos derivados do GI, necessários para reproduzir o EXP-02-2:
  - `experiments/EXP-02-2/variants/instr.patch`: diff de instrumentação com linhas de contexto de `packages/game-engine/src`;
  - `experiments/EXP-02-2/variants/*.ts.txt`: variantes de laboratório do `stepToward`.

  Os bundles compilados do GI nunca entraram no laboratório.
