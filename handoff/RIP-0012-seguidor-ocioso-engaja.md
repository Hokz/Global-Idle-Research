# RIP-0012 — Movimento dos seguidores em combate: o seguidor ocioso engaja (e segura enquanto luta)

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` — **decisões de produto do PO registradas** (2026-12-03 00:17 UTC, campo 18); falta a aprovação técnica do Diretor (desenho de custo que passe no D-4) |
| Prioridade | P1 — **grupo 1** do protocolo §6: o GI se comprometeu a mostrar o exemplo D7 ao PO antes da fatia 5, e a resposta decide o movimento da party |
| Natureza | **VERIFICADO** no modelo do laboratório (motor real + política do laboratório). O valor de produto é decisão do PO. O custo no GI é **HIPÓTESE**: o custo absoluto do laboratório fica cerca de 4–40× abaixo do GI, conforme o harness (3d-β ou 3d-α) |
| Revalidada em | `ea111dbd` (main do GI, 2026-12-03 ~00:40 UTC; a fatia 3d-β entrou às 00:11 UTC e não muda o movimento: mesmo sha em 42/42 corridas de party do motor base e em 126/126 com a política C, EXP-04-3) |

## 1. Identificador
RIP-0012

## 2. Achados de origem
- F-03-01, F-03-03, F-03-04, F-03-09.
- R-03-1, R-03-3.
- Evidência de determinismo: F-03-07.
- R&D-04 (validação da forma decidida): F-04-01..05; R-04-1..3.

## 3. Fontes e commits exatos
- **GI snapshot `112a753f`:**
  - `docs/DECISIONS.md` :885-887: a trilha (`LOCKED`). "Slot 1 leads, and each later slot steps onto the tile its predecessor just left … Once combat begins, each actor keeps its own targeting."
  - `party-hunt.ts` :332-353 (`followerStep`): o seguidor segue a trilha mesmo em combate. Ver também :376-401 (`beat`).
  - `hunt.ts` :1696-1724 (`chaseStep`): o líder segura enquanto tem criatura adjacente. Se não tem, faz uma busca por criatura, em ordem de índice, até achar passo.
  - `PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md`:
    - :165-180: o efeito previsto e o compromisso do D7 ("Repositioning would be a new product decision for a later slice");
    - :478-483: o portão D-4 (estouro de 500 ms no offset 90).
- **Referências (paráfrase):**
  - Canary S7 `f6b81a85` `monster.cpp` :2539 (`doFollowCreature`);
  - vBot 4.8 (S8 em S2 `aacfe3f1`) `targetbot/creature_attack.lua` :174-177 (perseguir);
  - nExBot `19632d41` `targetbot/movement_coordinator.lua` :63-73 (perseguir abaixo de seguir o líder).
- **Revalidação** em `ea111dbd`: `party-hunt.ts` e `hunt.ts` mudaram na fatia 3d-β, só no passo S5 (cura e suporte em party) e nas checagens de entrada. `beat`, `followerStep`, `chaseStep` e `stepToward` não mudaram (no main, só as linhas: `followerStep` `party-hunt.ts` :353, `beat` :397, `chaseStep` `hunt.ts` :1728). VERIFICADO: o motor do main dá o mesmo sha que o do snapshot em 42 de 42 corridas de party dos mapas do EXP-04-1 e nos 4 perfis do cenário do D-4 (`evidence/EXP-04-3/revalidate.json`, `equiv-041-main.json`). As notas da 3d-β (§3) dizem: "D7 (party movement in combat) is unchanged".

## 4. O problema no GI atual
- **VERIFICADO no modelo, exemplo D7:** esgotos, 4 cavaleiros sem kit, 90 ticks, 10 sementes.
  - Dano médio por membro: 399/109/24/7 (nível 20) e 301/77/28/9 (nível 8).
  - O 4º membro causa **zero** em 3 de 10 sementes.
  - Seguidores ociosos 86–87% do tempo.
- **Em 300 ticks, party 4:** seguidores ociosos 72–79% do tempo (esgotos e sala aberta).
- A trava de assento (RIP-0011) é o caso extremo.

## 5. Solução proposta (comportamento para o PO; implementação para o Diretor)
- **A — manter a trilha** (hoje).
- **B — ENGAGE_IF_IDLE:**
  - fora de combate, a trilha continua igual;
  - um seguidor **sem criatura viva ao alcance** anda para uma criatura e, se não houver passo, segue a trilha;
  - um seguidor com criatura ao alcance continua como hoje.
- **C — B + HOLD_WHEN_ENGAGED:** além de B, o seguidor com criatura ao alcance não anda.
- **Forma limitada de B ou C** (no laboratório, P1d4 e P1d4+P2):
  - o ocioso só persegue criatura a Chebyshev ≤ R de si, numa única busca;
  - sem criatura perto, segue a trilha sem buscar;
  - R é parâmetro (o laboratório mediu R = 4);
  - **escolhe a criatura de outro jeito que B/C:** a busca única leva todas as metas e anda para a mais próxima pela ordem total do `stepToward`, não para a primeira criatura alcançável em ordem de índice. O PO aprova esse comportamento na pergunta 3 do campo 18 (decidido em 00:17: a criatura alcançável mais próxima pela ordem do planejador).
- **Implementação:**
  - a versão ingênua (reusar o `chaseStep` a cada beat) **não** é aceitável: o custo está no campo 9;
  - a forma limitada com a RIP-0003 é o ponto de partida medido;
  - o desenho final passa pelo perfil do D-4.

## 6. Alternativas consideradas
- **Não fazer nada (A):** mantém a trilha `LOCKED` e a ociosidade medida.
- **Só segurar posição (P2):** rejeitada. −1% a +12% de mortes; 0/10 sementes melhores nos corredores.
- **B × C:**
  - C é melhor que B nos esgotos (+52% a +63% contra +35% a +40%), na sala aberta (+80% a +86% contra +53% a +59%) e no `corridor1` (+561% a +724% contra +196% a +233%).
  - B é melhor só no `corridor2` com party 4 (+764% a +1173% contra +668% a +914%): quem segura num corredor de 2 tiles bloqueia a passagem.
- **Perseguição numa única busca com todas as metas (P1g):** efeito misto no custo: −42% no `ct1000` (669 contra 1.159 ms) e +50% no `authored` (818 contra 544 ms). Sozinha não resolve.
- **Votação de intenções com histerese (nExBot) e dança sorteada (Canary):** rejeitadas (R-03-6).
- **"Cada ator vai até o próprio alvo":** foi a alternativa "not chosen" do 3d-α. B e C perseguem uma criatura alcançável, não o alvo da política de cada slot.

## 7. Evidência experimental
EXP-03-1, `evidence/EXP-03-1/` (sha256 de cada arquivo em `HASHES.txt`):
- `matrix.jsonl` (`106b7b56…`) e `matrix-p1d.jsonl`: 1.440 execuções de 300 ticks;
- `d7-90.jsonl` (`03b50e4a…`) e `d7-p1d.jsonl`;
- `cost-d13.jsonl` (`4fdfba57…`): custo no cenário do D-4;
- `ksplit.json`: partição, 192/192;
- `equiv-flags-off.txt`: motor com flags desligadas igual ao GI, 144/144.

- **EXP-04-1 (R&D-04), a forma decidida pelo PO:** `evidence/EXP-04-1/` (sha256 em `HASHES.txt`): `metrics-a.jsonl` e `metrics-b.jsonl` (2.100 corridas em 7 mapas, com 3 corredores novos sem trava), `regroup.json`, `audit.json`, `cost.jsonl`, `cost2.jsonl`, `cost2-summary.tsv`, `cost3.jsonl` e `cost3-summary.tsv` (corrida inteira, 3 processos), `lim128-traj.json`, perfis `--cpu-prof`, `equiv.json` (flags desligadas = base 42/42; partição 84/84). Revalidação no main: `evidence/EXP-04-3/revalidate-c.json` (C e C-lim64, 126/126 e 8/8).

## 8. Benefícios esperados (medidos no modelo)
- **Mortes em 300 ticks, party 4, contra A** (10/10 sementes em todos):

| Variante | Esgotos | Sala aberta |
|---|---|---|
| B | +35% a +40% | +53% a +59% |
| C | +52% a +63% | +80% a +86% |
| C limitado (R = 4) | +57% a +69% | +86% a +96% |

- **D7, nível 20, dano por membro:**
  - hoje: 399/109/24/7;
  - B: 311/233/148/98;
  - C: 290/211/243/177;
  - C limitado: 337/220/156/146.
  - Com qualquer opção, nenhum membro fica com zero.
- **Ociosidade dos seguidores, party 4, nível 20:**
  - esgotos: A 76%, B 64%, C 55%, C limitado 53%;
  - sala aberta: A 79%, B 54%, C 39%, C limitado 34%.
  - A ociosidade cai, mas não some.
- **Divisão do dano:** `minShare` de 0,10–0,11 para 0,19–0,22 nos esgotos com party 4.
- **Trava de assento:** B e C a quebram. O C limitado **não** quebra (`corridor1` +1% a +13%), então a RIP-0011 continua necessária.
- **Custos medidos:**
  - a formação se desfaz nos corredores (`spread` de 10 a 37 tiles em `corridor1`);
  - o tempo em combate do líder cai de 0,63–0,70 para 0,35–0,47 nos esgotos.
- **Corredores sem trava (EXP-04-1):** +10% a +65% de mortes; o seguidor ocioso parado com criatura perto cai 28–66% (metade ou mais com party 3–4); nenhuma trava nova (o maior trecho sem golpe sobe no máximo 3 ticks); 0 caídos em 2.100 corridas.
- **Custo não medido:** mortes por hora mudam XP, loot e supply. O balanceamento é do PO.

## 9. Complexidade computacional (custo medido; `cost-d13-summary.tsv`)
Janela de 90 ticks do cenário do D-4 (EXP-02-2, com kit), p50:

| Variante | Pico do laboratório (offset 0) | Offset 90 |
|---|---|---|
| B ingênuo (`chaseStep` reusado) | **18–29×** o P0 (544–1.159 ms) | 31,6 ms contra 11,6 ms |
| C ingênuo | 11–21× | 24,7 ms |
| C limitado | 5–12× | 13,8 ms |
| C limitado com o heap da RIP-0003 | **1,7–5×** o P0 do motor base (68–150 ms); 2,9–7,7× o P0 com heap | 12,1 ms |

- **Por que custa:** cada seguidor ocioso repete, a cada beat de 50 ms, buscas sem caminho até o teto de 4.096 nós.
- **INFERÊNCIA:** o GI mede cerca de 4–40× acima do laboratório, conforme o harness. B e C ingênuos estourariam o D-4 com folga.
- **As duas medidas:** a tabela acima é do R&D-03 (uma janela, p50). "C limitado" ali é o **C** do R&D-04, a forma decidida pelo PO. O EXP-04-1 refez a medida pela corrida inteira, porque uma janela isolada é instável.
- **Corrida inteira (EXP-04-1, `cost3-summary.tsv`; 5 janelas de 90 ticks, 3 sementes, 3 processos; × P0 do motor do laboratório sem heap; pior janela entre parênteses):**

| Perfil | C | C com heap | C com heap e teto de 64 nós | C com heap e teto de 128 nós |
|---|---|---|---|---|
| `authored` | 3,5× (7,0×) | 1,9× (3,7×) | 1,6× (3,1×) | 1,7× (3,1×) |
| `worst` | 1,7× (2,0×) | 1,1× (1,0×) | 0,9× (0,8×) | 1,1× (1,2×) |
| `ct1000` | 3,0× (7,0×) | 1,7× (3,3×) | 1,1× (1,3×) | 1,2× (1,8×) |
| `ct1000c100` | 2,3× (3,0×) | 1,3× (1,6×) | 1,0× (1,1×) | 1,1× (1,3×) |

- **Ruído:** entre processos, o total da mesma configuração varia até 58% (a maioria entre 6% e 33%). Diferenças abaixo de cerca de 30% não são resolvidas.
- **Onde o custo extra vai (perfil):** na busca do seguidor ocioso (72% inclusivo no `ct1000`) e na perseguição do líder, que passa de 4% para 24% no `authored`. INFERÊNCIA: com os seguidores segurando posição, as metas do líder ficam ocupadas e a busca dele falha mais.
- **Teto de nós (`audit.json`):** com ≥ 128 nós, 0 decisões mudam nos 11 cenários (trajetória igual à do C); com 64, até 0,11% (não exato). Com heap, 64 contra 128 não sai do ruído (sem heap, 64 sai mais barato no `worst` e no `ct1000`). Com 128 a trajetória é a mesma do C (12 de 12, `lim128-traj.json`). **O laboratório recomenda 128.**
- **O pico do `authored` no offset 0** fica em 2,7–3,7× do P0 em toda combinação medida com heap (4,7–7,9× sem heap). O portão D-4 mede o maior p95 de 90 ticks nos offsets 0–360, e o pico do GI também é no offset 0 (172,7 ms no `authored`, harness reconstruído da 3d-β, `PHASE_4_R4_SLICE3DB_IMPLEMENTATION_NOTES.md` §10 em `ea111dbd`). INFERÊNCIA, por perfil: com as razões do laboratório, o `authored` passaria de 500 ms (≈ 770 ms); o `worst` (≈ 140 ms) e o `change1000` (≈ 300 ms) não. Só o harness do GI decide.
- **Pergunta técnica ao Diretor:** como limitar o custo que sobra.
  - Medido: raio, heap e teto de nós na busca do ocioso (32 a 256).
  - Não medido:
    - o custo da perseguição do líder (limitar a busca dele, ou buscar todas as metas de uma vez): muda o comportamento do líder, compartilhado com o solo;
    - memória de falha entre beats (RIP-0005 (ii), adiada);
    - busca só no tick.

## 10. Compatibilidade com regras LOCKED
- **Toca a trilha `LOCKED`** (`docs/DECISIONS.md` :885-887): em combate, um seguidor deixaria de pisar no tile do predecessor.
- ⇒ **PRODUCT_DECISION_REQUIRED.** O laboratório não muda a regra e não recomenda implementar sem a decisão do PO.
- "Each actor keeps its own targeting" não muda: o alvo do ataque continua o da política do slot. Só o passo muda.

## 11. Determinismo e RNG
- Nenhum sorteio novo.
- Desempate:
  - B e C ingênuos: ordem de índice das criaturas (`chaseStep`); forma limitada: ordem total do `stepToward` sobre todas as metas;
  - ordem dos slots nas partidas;
  - ordem total do `stepToward`.
- Partição verificada no modelo: k = 1, 25 e 300, com B, C, as formas limitadas, party 2 e 4 — 192/192.
- **Não exata:** muda o rastro da party.

## 12. Risco de regressão solo e party
- **Solo:** nenhum, se a regra ficar só no ramo do seguidor em `party-hunt.ts` e o `chaseStep` não for alterado.
  - **Risco a declarar:** parte do custo que sobra está na perseguição do líder (`chaseStep`, campo 9), que é **compartilhada com o solo**. Otimizá-la de forma não exata muda o solo; de forma exata (o heap), não. O desenho deve dizer qual.
- **Party:**
  - muda os goldens de party (B25b, PTY*, o D2);
  - muda o custo do portão D-4 (campo 9).
- **RIP-0009 (`APPROVED`):** exige modelo de movimento versionado para mudança não exata.
  - **Leitura do laboratório**, não texto do Diretor: antes da fatia 5 não há corrida de party armazenada. A decisão é do Diretor.

## 13. Licença
- Conceitos (perseguir, segurar) parafraseados de:
  - Canary (GPL-2.0);
  - vBot (MIT de S2);
  - nExBot (só conceito).
- Nada copiado. As políticas do laboratório reusam funções do próprio GI.

## 14. Sistemas afetados e dependências
- **`party-hunt.ts`** (`beat`, ramo do seguidor).
- **RIP-0001** (ASSIST_FRONTLINE, R5): B e C perseguem uma criatura alcançável, não o alvo do Frontline. Perseguir o alvo do Frontline é a opção B′/C′, a perguntar.
- **RIP-0003:** necessária para o custo (campo 9).
- **RIP-0011:** continua necessária com a forma limitada.
- **Portão D-4:** o perfil deve ser refeito com a política escolhida.

## 15. Fase ou fatia recomendada
- **Decisão:** antes da fatia 5, com o exemplo D7 que o GI já prometeu, tirado do harness do GI e com kit.
- **Implementação, se aprovada:** na fatia que o Diretor indicar, **depois** de um desenho de custo que passe no D-4.

## 16. Critérios de aceite
- **D7:** nenhum membro com dano zero nas sementes de teste. O PO escolhe o limiar da menor fatia de dano.
- **Custo:** o portão D-4 passa com a política ligada, no harness do GI, no offset 90 e no pico.
- **Reagrupar:**
  - sem criatura viva, o seguidor que perseguiu volta à trilha atrás do predecessor dentro de N beats, com N definido no desenho;
  - **medido no EXP-04-1** (estudo §A.3): depois de sala finita limpa, mediana 0–4 ticks, p90 0–9, máximo 11 com party ≤ 3 e 62 com party 4; não fecha antes da próxima sala em até 30% das limpezas com party 4 e 0–3% com party 3. Em todo tick fora de combate, a formação fica fechada em 13–18% dos ticks com party 4 (P0 63–86%), e a maior distância ao predecessor chega a 8 tiles;
  - **proposta (R-04-2, INFERÊNCIA a partir disso):** com party ≤ 3, depois de uma sala finita limpa, a formação volta em N ≈ 12 ticks (240 beats) **ou** um seguidor engaja uma criatura nova a ≤ 4 antes; com party 4, nenhum seguidor a mais de 8 tiles do predecessor fora de combate. O "ou engaja" não foi medido caso a caso;
  - o `follow` é descartado quando o seguidor sai da trilha, como o `withoutFollow` atual.
- **Partição:** k=1 contra k=n na party com o mesmo sha.
- **Solo:** byte a byte igual.

## 17. Testes exigidos
- **Positivo:** o seguidor ocioso anda até uma criatura alcançável (dentro de R, na forma limitada).
- **Negativo:** sem criatura na sala, ou com criatura fora de R na forma limitada, o seguidor segue a trilha como hoje.
- **C:** o seguidor com criatura ao alcance não anda quando o predecessor anda.
- **Reagrupar:** depois da última morte, a formação volta à trilha.
- **Partição:** k=1 contra k=90.
- **Solo:** o golden de `hunt-simulation` e o `phase-4-r4-k1-solo-equivalence` iguais.
- **Custo:** o perfil do D-4 com a política ligada.

## 18. Decisões de PO necessárias
1. **Movimento dos seguidores em combate:** A (manter a trilha), B (o ocioso engaja) ou C (o ocioso engaja e segura enquanto luta)?
   - **Recomendação do laboratório: C.** Domina B em quase todos os mapas medidos. Na forma limitada, se o custo exigir.
2. **Na forma limitada, o raio R de engajamento.** É parâmetro de conteúdo ou tunable. O laboratório mediu R = 4.
3. **O ocioso persegue uma criatura alcançável (B/C) ou o alvo do Frontline (B′/C′, ligado à RIP-0001)?**
   - **Recomendação:** criatura alcançável. B′/C′ não foi medido.

### Decisões do PO (2026-12-03 00:17 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a`, transcrição literal)
> RIP-0012:
> * Option C: ENGAGE_IF_IDLE + HOLD_WHEN_ENGAGED.
> * Engagement radius: 4 tiles (Chebyshev).
> * Movement destination: nearest reachable creature according to deterministic planner ordering.
> * Preserve independent attack targeting policies.
> * Preserve trail fallback and regrouping outside combat.

Leitura do laboratório: as perguntas 1 (C), 2 (R = 4, Chebyshev) e 3 (criatura alcançável, não B′/C′) estão respondidas; o destino é o da forma limitada medida (P1d4+P2: uma busca, a mais próxima pela ordem total do `stepToward`). O PO também pede: "Validate computational cost, regrouping and corridor behavior" — feito no R&D-04 (EXP-04-1). `APPROVED` exige ainda a aprovação técnica do Diretor (protocolo §4).

## 19. Complexidade de implementação
- **M.** O patch do laboratório tem ~10 linhas mais um helper.
- O custo real está no desenho de custo, nos goldens de party e no perfil do D-4.
- **Necessidade:** ociosidade medida de 72–87% nos seguidores; compromisso D7 do GI.

## 20. Resultado da revisão independente
R&D-03 Review HIGH, rodada 1: **CHANGES_REQUIRED**. Correções:
- **B1** (custo não medido): medido e publicado no campo 9.
- **M5** (comparação B × C seletiva): agora completa, com o D7 de B e a redução real de ociosidade.
- **m7** (partição parcial): agora todas as políticas, com party 2 e 4.
- **m14** (critério de reagrupar): acrescentado.

Re-verificação HIGH (rodada 2, 2026-12-02 ~22:22 UTC): **READY**, sem BLOCKER nem MAJOR; 6 MINOR e NITs corrigidos às 22:24 UTC. NECESSARY_CODE: PASS.

R&D-04 Review HIGH (atualização com o EXP-04-1), rodada 1 (2026-12-03 ~00:58 UTC): **CHANGES_REQUIRED** — M1 (critério de reagrupar sem a medida fora de combate), M2 (ruído do custo), MINOR 1, 7, 8, 9, 12 e NIT neste arquivo. Corrigidos na revisão 2. Re-verificação HIGH (rodada 2, 2026-12-03 ~01:09 UTC): **READY**, sem BLOCKER nem MAJOR; 3 MINOR residuais e NITs corrigidos às 01:12 UTC. NECESSARY_CODE: PASS.

### Decisão do Diretor (2026-12-03 02:31 UTC, mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`, transcrição literal)
> RIP-0012: retain option C, radius 4. Prefer bounded deterministic planning with the exact heap candidate. Final implementation requires actual GI D-4 profiling and passing performance results.

Leitura do laboratório: o Diretor mantém a opção C com raio 4 e prefere o desenho limitado e determinístico com o heap exato (RIP-0003), como o R-04-1. **Não é `APPROVED`:** a implementação final depende do perfil real do D-4 no GI e de resultados que passem. O status fica `PENDING_DIRECTOR_APPROVAL` até essa aprovação.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 21:53 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-03-01, F-03-03 |
| 2026-12-02 21:53 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-03-1 |
| 2026-12-02 22:18 | `EXPERIMENTALLY_VALIDATED` (mantido; revisão 2) | Laboratório | Custo, forma limitada e partição completa, depois da Review HIGH |
| 2026-12-02 22:24 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `R&D-03_REVIEW_READY`; Review HIGH READY na rodada 2 |
| 2026-12-03 00:17 | `PENDING_DIRECTOR_APPROVAL` (mantido) | PO (transcrito pelo laboratório) | Opção C, raio 4 Chebyshev, criatura alcançável mais próxima pela ordem do planejador, alvo de ataque independente, trilha e reagrupar fora de combate; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a` |
| 2026-12-03 00:46 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | EXP-04-1 (custo da corrida inteira, reagrupar, corredores) e revalidação contra o main `ea111dbd` (EXP-04-3); campos 3, 7, 8, 9 e 16 |
| 2026-12-03 01:12 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | Entrega `R&D-04_REVIEW_READY`; Review HIGH do R&D-04 READY na rodada 2 |
| 2026-12-03 02:31 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Diretor (transcrito pelo laboratório) | "RIP-0012: retain option C, radius 4. Prefer bounded deterministic planning with the exact heap candidate. Final implementation requires actual GI D-4 profiling and passing performance results."; id `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC` |
