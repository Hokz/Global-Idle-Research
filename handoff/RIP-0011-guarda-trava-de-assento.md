# RIP-0011 — Guardar contra a trava de assento (o líder cercado pelos próprios seguidores)

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` |
| Prioridade | P1 — **grupo 1** do protocolo §6: atinge o caminho da party antes da fatia 5 (primeira corrida de party armazenada) |
| Natureza | VERIFICADO no modelo (motor real, mapas sintéticos); o risco nos mapas futuros é INFERÊNCIA |
| Revalidada em | `d4c82a46` (main do GI, 2026-12-02 ~21:53 UTC) |

## 1. Identificador
RIP-0011

## 2. Achados de origem
F-03-02, R-03-2.

## 3. Fontes e commits exatos
- **GI snapshot `112a753f`:**
  - `party-space.ts` :168-198 (`seatParty`, a resolução do §6.4): o Slot 1 fica na `entry`; os slots 2–n ocupam os tiles de menor custo do planejador a partir da `entry`, com desempate por linha e depois coluna. A ordem não olha para onde fica a sala 1.
  - **m11, a verificação de conteúdo da entrada de party** (`PHASE_4_R4_SLICE3B_IMPLEMENTATION_NOTES.md` :62-80; `tests/fixtures/phase-4-r4-party-entry-content.test.ts`):
    - um teste de CI chama `seatParty(map, ACTIVE_PARTY_MAX, () => false)` em todo mapa *party-capable*, isto é, um mapa de Hunt cuja região tem `requiresVocation: true`;
    - verifica só que a party **cabe**, não que o líder **anda**.
  - `party-hunt.ts` :376-401 (`beat`): o líder anda por `chaseStep`; o seguidor, por `followerStep` (:332-353).
  - `hunt.ts` :1696-1724 (`chaseStep`): sem passo, o líder fica parado.
  - `PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :183-184 (F10): os assentos dos esgotos são encadeados, sem efeito ali.
- **Revalidação** em `d4c82a46`: só documentação mudou desde o snapshot. Nenhum desses arquivos mudou.

## 4. O problema no GI atual
- **VERIFICADO no modelo:** quando a `entry` fica num beco, os seguidores assentados ocupam todos os vizinhos do líder que levam às criaturas.
  - O `chaseStep` do líder não acha passo.
  - Os seguidores já estão adjacentes ao predecessor e não andam.
  - O líder não sai do lugar: visita **1 tile** em 300 ticks em `corridor1` (party 2 e 4) e em `corridor2` (party 4).
  - A party só mata o que vem até ela: 8–16 mortes em 300 ticks, com sequências de 32–34 ticks sem acerto.
  - O avanço de sala não foi testado: os mapas do laboratório têm uma sala só, sem fim.
- **Hoje:** não existe mapa *party-capable*. O único mapa de Hunt, os esgotos, fica em Rookgaard (`requiresVocation` falso; m11 (c)). No modelo, os esgotos não travam: o líder tem um passo livre e visita 48–59 tiles.
- **Risco (INFERÊNCIA):** está em todo mapa *party-capable* futuro com entrada em beco ou em corredor. O m11 e o `PARTY_ENTRY_BLOCKED` recusam só a entrada **sem** assento, não a que prende o líder.

## 5. Solução proposta
Duas partes. A (i) é independente; a (ii) é escolha técnica do Diretor.
- **(i) Estender o m11, exato.** No mesmo teste de CI e no mesmo escopo *party-capable*, para party de 2, 3 e 4:
  1. assentar com `seatParty(map, n, () => false)`;
  2. com os seguidores como ocupados, exigir que um `stepToward` do líder ache passo para as metas de algum spawn autorado da sala 1;
  3. se não achar, reportar pelo id do mapa e pelo tamanho da party, como o m11 já faz.
  - Não muda nenhum comportamento: só impede publicar um mapa que trava.
  - Reusa o teste, o escopo e o mecanismo do m11 (`AGENTS.md` §12).
- **(ii) Alternativa não medida, para o Diretor:** em vez de recusar o mapa, assentar o **Slot 1 à frente**, no assento mais perto da sala 1, e os seguidores atrás.
  - Mudar só a ordem dos seguidores **não** resolve os casos mostrados: num beco não há tile mais longe da sala 1 que a `entry`.
  - Assentar o Slot 1 fora da `entry` muda a resolução do §6.4 ("Slot 1 on `entry`"), que é técnica do Diretor.
  - É não exata para a party. Pela leitura do laboratório da RIP-0009, antes da fatia 5 não há corrida de party armazenada; o texto literal do Diretor não traz essa exceção, e a decisão é dele.

## 6. Alternativas consideradas
- **Não fazer nada:** aceitável enquanto só existirem os esgotos. O primeiro mapa com entrada em beco trava a party sem erro.
- **Deixar o líder atravessar ou trocar de lugar com os seguidores:** muda regra de movimento. Mexe na trilha `LOCKED` e no solo (`chaseStep` é compartilhado). Rejeitada aqui; se desejada, é decisão de produto.
- **Seguidor ocioso que engaja (RIP-0012):** também quebra a trava, mas é decisão de produto. A guarda (i) vale com qualquer resposta.

## 7. Evidência experimental
EXP-03-1, `evidence/EXP-03-1/seatlock.json` (sha256 do arquivo em `HASHES.txt`) e `matrix-summary.tsv`. Motor do snapshot sem alteração (`base.bundle.mjs`). Mapas sintéticos.

## 8. Benefícios esperados
- **(i):** impede publicar um mapa *party-capable* em que o líder assentado não anda (o avanço de sala não foi testado). Benefício de correção, não de desempenho.
- **(ii):** com os assentos certos, o líder anda. Isso não foi medido com uma ordenação nova, porque o laboratório não implementou (ii).

## 9. Complexidade computacional
- **(i):** uma busca por mapa e por tamanho de party, no teste de conteúdo. Zero em tempo de jogo.
- **(ii):** igual ao `seatParty` atual, mais uma distância por candidato.

## 10. Compatibilidade com regras LOCKED
- **(i):** nenhuma regra tocada.
- **(ii):** muda a resolução de assento do §6.4, que é técnica do Diretor, não regra `LOCKED`. A trilha não muda.

## 11. Determinismo e RNG
Nenhum sorteio. A (ii) mantém desempate fixo.

## 12. Risco de regressão solo e party
- **(i):** nulo, porque é só teste.
- **(ii):** só party. Muda os assentos (B25a e o exemplo do `seatParty`). O solo não usa `seatParty`.

## 13. Licença
Nada copiado. É comportamento do próprio GI.

## 14. Sistemas afetados e dependências
- `tests/fixtures/phase-4-r4-party-entry-content.test.ts` (m11) para (i); `party-space.ts` (`seatParty`) só para (ii).
- **Sem dependência.** Combina com a RIP-0012.

## 15. Fase ou fatia recomendada
- **(i):** antes do primeiro mapa *party-capable*, ou antes da fatia 5, o que vier primeiro.
- **(ii):** só se o Diretor preferir assentar a recusar.

## 16. Critérios de aceite
- O m11 estendido reporta um mapa sintético *party-capable* com entrada em beco (como `corridor1`) e aceita um mapa que assenta e anda.
- **Se (ii):** o líder anda em `corridor1` e `corridor2` com party 2–4.

## 17. Testes exigidos
- **Positivo:** um mapa sintético *party-capable* que assenta e anda passa.
- **Negativo:** um mapa de beco é reportado pelo id e pelo tamanho da party.
- Os controles do m11 continuam valendo.
- **Se (ii):** B25a atualizado, com a justificativa, e um caso novo de beco.

## 18. Decisões de PO necessárias
Nenhuma para (i) e (ii). Se o Diretor preferir deixar o líder atravessar os seguidores, vira pergunta ao PO.

## 19. Complexidade de implementação
- **(i):** S.
- **(ii):** S–M.
- **Necessidade:** uma falha de correção demonstrada no modelo; os esgotos não a mostram.

## 20. Resultado da revisão independente
R&D-03 Review HIGH, rodada 1: CHANGES_REQUIRED (M6: estender o m11 em vez de duplicá-lo; a (ii) original não resolvia os casos mostrados; m3, m4, m10). Corrigido na revisão 2. Re-verificação HIGH (rodada 2, 2026-12-02 ~22:22 UTC): **READY**, sem BLOCKER nem MAJOR; 6 MINOR e NITs corrigidos às 22:24 UTC. NECESSARY_CODE: PASS.

### Decisão do Diretor (2026-12-03 02:31 UTC, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`, transcrição literal)
> RIP-0011 remains required.

Leitura do laboratório: o Diretor confirma a necessidade; não há aprovação de implementação no texto. O status fica `PENDING_DIRECTOR_APPROVAL`.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 21:53 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-03-02 |
| 2026-12-02 21:53 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-03-1 `seatlock.json` |
| 2026-12-02 22:18 | `EXPERIMENTALLY_VALIDATED` (mantido; revisão 2) | Laboratório | Correções da Review HIGH |
| 2026-12-02 22:24 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `R&D-03_REVIEW_READY`; Review HIGH READY na rodada 2 |
| 2026-12-03 02:31 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Diretor (transcrito pelo laboratório) | "RIP-0011 remains required."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC` |
