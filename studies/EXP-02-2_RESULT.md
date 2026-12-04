# EXP-02-2 — Perfil da variante D-4 de 1000 ms e escolha da otimização exata

Autorização: DIRECTOR GO, mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` (2026-12-02 21:27 UTC): "profile the binding D-4 1000 ms variant using –cpu-prof. Determine which of RIP-0003, RIP-0005 and RIP-0010 addresses the actual bottleneck. Prefer the smallest exact optimization."

Concluído em 2026-12-02 ~21:40 UTC. Revisão 2, depois da Review HIGH, ~22:30 UTC. Nada foi escrito no GI.

## 1. Resposta curta
**Revisão 2, depois da Review HIGH:** as conclusões foram reescritas para valer só no que o laboratório mediu.

- **O cenário reconstruído pelo laboratório não reproduz o D13 do GI, nem na escala nem na forma.**
  - O GI estoura o D-4 no **offset 90**, com p95 de 432, 504 e 504,4 ms nas três medições (`PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :478-483).
  - No laboratório, o offset 90 é **barato**: `ct1000@90` tem p50 de 12,6 ms e p95 de 17,1 ms. O pico do laboratório fica no offset 0.
  - A resposta abaixo vale para o cenário do laboratório. **Qual RIP ataca o gargalo real do GI só o perfil do próprio GI no offset 90 diz.**
- **Offset 0** (pico do laboratório; `ct1000`): o `stepToward` tem **69–76%** do tempo próprio. Ele é o gargalo.
- **Offset 90** (a janela que estoura no GI; `ct1000`): o `stepToward` tem **39,7%** do tempo próprio e ~50% inclusive, com o `startStep`. Continua o maior item isolado, mas o custo se espalha:
  - `followerStep` e a trilha: 26% inclusivo;
  - passos das criaturas: 26%;
  - seleção de alvo: 12%.
- **Em todas as janelas medidas, só a RIP-0003 (heap com a mesma ordem total) reduz o tempo.**
  - O `heap-module` (rascunho no módulo) é exato.
  - Reduz a janela em 37–46% no offset 0 e em **11–22% nos offsets 90–360**. No `ct1000@90`, a redução é de −14%.
  - A variante pura (`heap-pure`) fica **10–56% mais lenta** fora do offset 0.
- **RIP-0005 (i)** (memória de falha dentro do beat): as chamadas idênticas dentro do mesmo beat são 0–23 de ~4.200 por janela, no máximo 6,1 ms e **≤ 11%** do tempo do `stepToward`. Teto de ganho pequeno; recomendação: não fazer no D-4.
- **RIP-0010:** foi medida **só uma versão por chamada** (`occset`, um `Set` montado a cada `takenBy`). Essa versão é exata e fica de 0% a 22% mais lenta.
  - O índice **por beat** que a RIP-0010 e a C10 propõem (por exemplo, um bitmap tipado atualizado a cada passo) **não foi medido**.
  - O predicado de ocupação pesa cerca de 19% do tempo próprio sem inlining no offset 0 (perfil da revisão 1, bundle anterior) e 10,7% no offset 90 (bundle atual). A RIP-0010 fica **sem conclusão**, não rejeitada.
- **A menor mudança exata** é o `hcache` (4 linhas). Ele ganha 16–27% no offset 0 e de −9% a +2% nos outros offsets; no `ct1000@90`, −1%. **Não ajuda na janela que estoura no GI.**
- **Recomendação do laboratório, condicionada ao perfil do GI no offset 90:**
  - se o `stepToward` dominar lá, o `heap-module` (~113 linhas de diff, só em `space.ts`) é a única opção exata medida que ajuda em todas as janelas;
  - se não dominar, nenhuma das três RIPs resolve sozinha, e o laboratório não tem evidência para escolher.
  - A decisão é técnica e cabe ao Diretor.

## 2. Limites (declarados)
- **Escala e forma do D13 não reproduzidas:**
  - o laboratório mede a base de 8,8 a 90,3 ms no p50 (12,2 a 124 ms no p95) entre os offsets 0 e 360;
  - o GI relata p95 de 287–504 ms;
  - o pico do laboratório é no offset 0, e o do GI no 90.
  - O harness do D13 era rascunho de sessão e não está no repositório.
  - A reconstrução (`experiments/EXP-02-2/harness.ts`: esgotos autorados, 4 cavaleiros nível 20 com kit de magia de ataque) é INFERÊNCIA a partir do fixture de teste do GI.
- **O que fica VERIFICADO:** os perfis e as medidas, só neste cenário.
- **O que fica HIPÓTESE:** qualquer ganho no GI.
- O D-4 manda o próprio GI perfilar; a RIP-0003 pede esse perfil no SHA de partida, **no offset 90**, com o harness do GI.

## 3. Método
- **Motor:** snapshot `112a753f`, empacotado com esbuild.
- **Variantes:** cópias geradas por `experiments/EXP-02-2/variants/make.py`. O snapshot nunca é alterado.
- **Perfis de rato** (`harness.ts`):
  - `authored`: 4000 ms, 0%;
  - `worst`: 4000 ms, 50%, estratégias a 25%;
  - `ct1000`: 1000 ms, 50%;
  - `ct1000c100`: 1000 ms, 100%.
- **Janela:** 90 ticks, nos offsets 0, 90, 180, 270 e 360.
- **Perfil:** `prof.mjs` com `--cpu-prof`, base `ct1000`.
  - Offsets 0 e 90, com o `base.bundle.mjs` do `HASHES.txt` (revisão 2: `profile-base-ct1000-off0-rev.txt`, `…-off90.txt`, `…-off90-noinline.txt` e os `.cpuprofile.gz` brutos).
  - Os perfis da revisão 1 (`profile-base-ct1000-off0*.txt`) foram tirados de um bundle anterior, cujo harness ainda não carregava os atores entre spans. Ficam só como histórico.
  - `--no-turbo-inlining` atribui o tempo às funções internas.
- **Equivalência:** sha de todos os eventos, recompensas, sorteios, estado, RNG e progressão.
  - **Party:** cada variante contra a base, em partições k=90 e k=1, sobre 450 ticks, com 6 sementes × 4 perfis. São 240 casos de variante, mais 24 de partição da própria base.
  - **Solo** (revisão 2, `solo.ts` e `solo-equiv.mjs`): `simulateHunt` com espaço nos esgotos autorados, níveis 8 e 20, 6 sementes, k=1/50/600 sobre 600 ticks. Cada variante contra a base.
- **Tempo:** braços intercalados, 12 aquecimentos e 30 repetições, p50 e p95.
- **Duplicatas:** `dup.mjs` sobre um motor instrumentado (gerado por `variants/instr.patch`). A chave é a entrada completa do `stepToward`: origem, metas, limite e bitmap de ocupação. A contagem separa repetições dentro do beat e entre beats.
- **Build:** `experiments/EXP-02-2/build.mjs` (esbuild).
- **Ambiente:** Node v22.23.5, 4 vCPUs compartilhadas.
- **Evidência:** `evidence/EXP-02-2/`, com os hashes em `HASHES.txt`.

## 4. Resultados

### 4.1 Perfil (base, `ct1000`)
**Offset 90** (revisão 2, `profile-base-ct1000-off90.txt`):
- tempo próprio: `stepToward` 39,7%, `followerStep` 4,8%, `startStep` 4,1%, `toPredecessor` 3,9%, `withTargeting` 3,8%;
- inclusivo: `startStep` 50,3%, `followerStep` 26,1%, `creatureStep` 26,0%, `selectStep` 16,6%, seleção de alvo 12,3%;
- sem inlining (`…-off90-noinline.txt`): `stepToward` 18,0% e o predicado de ocupação (`list.some`) 10,7%, mais `samePosition` 3,5%.

**Offset 0.** Com o bundle atual só há o perfil com inlining (`profile-base-ct1000-off0-rev.txt`): `stepToward` **69,1%** do tempo próprio. O detalhe abaixo é **da revisão 1** (bundle anterior, `profile-base-ct1000-off0*.txt`), mantido como histórico; a forma bate com o perfil atual, mas os números não são do bundle atual:
- **Tempo próprio (rev. 1):** `stepToward` 76,4%; `startStep` 4,2%; o resto fica abaixo de 1,3% cada (`profile-base-ct1000-off0.txt`).
- **Tempo inclusivo por chamador:**
  - criaturas (`creatureStep` → `startStep`): ~51%;
  - `selectStep` → `blockedNow`: ~22%;
  - perseguição do líder (`chaseStep`): ~6,7%.
- **Sem inlining** (`…-noinline.txt`): o corpo do `stepToward` fica com 35,1% do tempo próprio.
  - predicado de ocupação (`list.some`): 14,8%;
  - `samePosition`: 4,6%;
  - construção do `takenBy`: 1,1%;
  - heurística: 7,5%.
- **INFERÊNCIA:** o predicado pesa porque é chamado por **tile examinado**. O custo por consulta é baixo. Por isso um conjunto não ajuda com 5–8 entidades: a construção e o hash custam mais que percorrer uma lista curta.

### 4.2 Onde o tempo da busca vai (`dup.jsonl`, 20 janelas)
- **Buscas sem caminho:**
  - 79–88% das chamadas retornam `null`;
  - elas levam 23–90% do tempo, e 75–90% nas janelas de pico.
  - Uma busca sem caminho esgota a fronteira até o limite, e é aí que a fronteira varrida, O(n²), custa.
- **Duplicatas dentro do beat:** 0–23 chamadas por janela, ≤ 6,1 ms (no máximo 10,7% do tempo do `stepToward`, em `ct1000c100@180`). É isso que a RIP-0005 (i) pouparia.
- **Duplicatas entre beats:** 19–52% do tempo. É o que a RIP-0005 (ii) pouparia, mas o Diretor a **adiou**.

### 4.3 Tempo da janela (p50 em ms; entre parênteses, a variação contra a base)

| Janela | base | heap-pure | heap-module | hcache | occset | heap-module+occset |
|---|---|---|---|---|---|---|
| authored@0 | 38,4 | 32,9 (−14%) | 24,1 (−37%) | 32,4 (−16%) | 40,5 (+5%) | 24,5 (−36%) |
| worst@0 | 90,3 | 56,9 (−37%) | 48,7 (−46%) | 65,8 (−27%) | 91,1 (+1%) | 47,2 (−48%) |
| ct1000@0 | 45,2 | 34,5 (−24%) | 26,4 (−42%) | 36,5 (−19%) | 47,6 (+5%) | 26,6 (−41%) |
| ct1000c100@0 | 85,6 | 54,8 (−36%) | 47,7 (−44%) | 63,6 (−26%) | 85,2 (0%) | 45,1 (−47%) |
| outras 16 janelas (faixa) | — | +10% a +56% | −11% a −22% | −9% a +2% | +9% a +22% | −13% a +11% |

A tabela completa, com o p95, está em `evidence/EXP-02-2/compare.json`.

### 4.4 Equivalência
- **Party:** 240 casos de variante (`heap-pure`, `heap-module`, `hcache`, `occset` e `heap-module+occset`, contra a base, em k=90 e k=1) e 24 de partição da base. **0 divergências.**
- **Solo** (revisão 2, `solo-equiv.json`): 180 casos de variante. **0 divergências.** A partição da base (k=1/50/600) é igual nos 12 casos.
- **Controle negativo:** o `heap-mut` inverte o desempate da ordem total. Ele diverge em **48 de 48 casos** na party (`negative.json`) e em **36 de 36** no solo. Portanto, a medida de equivalência detecta uma mudança só de desempate.

## 5. O que cada RIP muda
- **RIP-0003:**
  - é a única exata medida que reduz o tempo em todas as janelas, inclusive no offset 90 (−11% a −22%);
  - a recomendação passa a ser o rascunho **no módulo**;
  - a necessidade depende do perfil do GI no offset 90.
- **RIP-0005 (i):** teto de ganho ≤ 11% do `stepToward`. Recomendação: não fazer no D-4. A (ii) segue adiada.
- **RIP-0010:** a versão por chamada piora o tempo. A versão por beat não foi medida. **Sem conclusão.**
