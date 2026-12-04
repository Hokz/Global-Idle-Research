# R&D-11: Comparação consolidada (R&D-00 a R&D-10)

## 0. Mandato, base e método

**Mandato.** GO do Diretor na mensagem do PO de 2026-12-04 13:09:21 UTC, id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD`. O registro oficial é o comentário `7412325552` do PR #143, adotado pela mensagem. O texto literal está em `CLAUDE.md`. O escopo, nas palavras do GO:
- consolidar os achados do R&D-00 ao R&D-10;
- comparar o GI com os sistemas de referência pesquisados;
- forças, fraquezas e capacidades ausentes;
- RIPs por impacto, complexidade, dependências e prioridade;
- separar o validado em experimento das hipóteses;
- interações e conflitos entre propostas aprovadas;
- separar correções obrigatórias, melhorias de jogo e otimizações opcionais;
- sequência alinhada ao roadmap do GI.

O registro limita o escopo: "authorize R&D-11 consolidated comparison only".

**Base.**
- GI `main` `ed317a8b` (último commit 2026-12-03 18:20 UTC, conferido às 13:09 UTC de 2026-12-04);
- PR #143 head `e418e549` (aberto, HOLD);
- `docs/PROJECT_STATE.json` e `docs/MASTER_DEVELOPMENT_ROADMAP.md` lidos no `ed317a8b` por `gh api --method GET`.

Nada foi escrito no GI. T8, o Game Studio e o Controller continuam em HOLD. Nenhum experimento novo de jogo foi feito: este estudo só consolida.

**Contagem reproduzível.** `experiments/EXP-11-1/count.py` lê o `FINDINGS_INDEX.md` e os campos Status das RIPs.
- Saída: `evidence/EXP-11-1/counts.txt`, sha256 `3134599e…a97f`.
- A saída vale para os índices como estavam às 13:23 UTC de 2026-12-04, depois do registro das decisões de 13:09 (sha256 das entradas em `evidence/EXP-11-1/inputs.sha256`); muda se os índices mudarem.
- A classe é a primeira citada na célula; a natureza é o primeiro rótulo da célula. Por isso alguns achados mistos contam como V embora tenham parte H ou I: F-00-04, F-00-05, F-06-05, F-06-11, F-07-02, F-07-06, F-07-09 e F-08-12.

**Rótulos usados aqui.**
- **V-GI:** leitura do código ou dos documentos do GI, ou motor do GI executado no laboratório sobre o snapshot.
- **V-lab:** medido no modelo ou no banco modelo do laboratório. Vale para o modelo, não para o GI em produção.
- **H:** hipótese.
- **I:** inferência do laboratório.

## 1. Consolidação dos achados

**145 achados** (F-00-01 a F-10-15). Por classe (a primeira citada em cada célula):

| Classe | Quantos | O que significa aqui |
|---|---|---|
| KEEP | 64 | O GI já faz certo, ou a ideia da referência não serve |
| PRODUCT_DECISION_REQUIRED | 21 | Pergunta de jogo; quase todas já respondidas pelo PO (decisões registradas nas RIPs e em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0) |
| IMPROVE | 17 | Melhoria técnica com evidência |
| REQUIRES_EXPERIMENT | 13 | Falta conteúdo real ou medida no GI |
| REQUIRES_DECISION | 8 | Decisão técnica do Diretor ou do Architect |
| INCOMPATIBLE | 8 | Ideia da referência que não cabe num motor determinístico |
| MISSING | 6 | Capacidade ausente no GI |
| registro | 8 | Notas sem classe de ação |

**Natureza:** 138 V, 2 V com inferência, 3 H (F-00-08, F-02-18, F-02-22) e 2 I (F-02-15, F-10-15).
- Cuidado: **a maior parte dos V é de laboratório.** Os números de jogo (mortes, wipes, abates) vêm de mapas sintéticos ou dos esgotos com população sintética, e só com o rato autorado como criatura real.
- Os números de custo do laboratório ficam 4 a 40 vezes abaixo dos do GI (F-02-22, F-03-09, F-04-01).

**Por fase:**

| Fase | Achados | Resultado em uma linha |
|---|---|---|
| R&D-00 fontes | 10 | Referências GPL-2.0 ou sem licença: só paráfrase e conceito (F-00-01, F-00-02) |
| R&D-01 alvo | 14 | `FIRST_IN_REACH` é determinístico e barato; as duas políticas aprovadas para o R5 tinham lacunas de definição (F-01-03, F-01-04) |
| R&D-02 caminho | 22 | O `stepToward` é ótimo e determinístico; o custo está na fronteira varrida e nas buscas inalcançáveis |
| R&D-03 posição | 9 | Seguidores ociosos 72–87% do tempo; trava de assento em beco |
| R&D-04 combate | 11 | A forma decidida da RIP-0012 custa 1,7–3,5× no laboratório; o Attack Spell gasta a mana da cura |
| R&D-05 cura | 14 | Faixa morta da Mana Potion; texto "below" × código "at or below" |
| R&D-06 party | 12 | RIP-0014/0015/0016 juntas preservam o determinismo; a ordem de assento tem efeito grande |
| R&D-07 IA de monstro | 12 | Os contratos ficam; a ordem dos slots esgota o efeito do assento |
| R&D-08 loot | 15 | D1 confirmado; Capacity cheia é o ponto de produto |
| R&D-09 loot da party | 11 | Contrato coletivo novo do PO; documentos do GI ainda com as regras antigas |
| R&D-10 agenda | 15 | Agenda preguiçosa e determinística; a simulação dentro da transação não foi medida no GI |

**Constatação central (I, sobre o conjunto dos achados):** nenhum achado mostra defeito de correção alcançável no código das fases **VERIFIED** (até a 3.7, o solo da Hunt incluído). O kit de vocação do R2 e os caminhos de party da Fase 4 não são VERIFIED. Os problemas achados ficam em quatro lugares:
- caminhos de party que ainda não chegam ao jogador (T8 HOLD);
- textos que divergem do código (F-02-01 → RIP-0008; F-05-09 → RIP-0016);
- armadilhas de jogo no kit do R2, que não é VERIFIED (F-05-03 → RIP-0015; F-04-06 → RIP-0014);
- custo não medido (F-10-02, F-10-03 → RIP-0022).

O único defeito de código achado é o F-08-14: o peso de um não empilhável com quantidade > 1 é contado uma vez só. É inalcançável com o conteúdo autorado e ficou como observação ao Diretor (ver §7).

## 2. Matriz de comparação: subsistema × referências × GI

Referências:
- servidores: Canary atual (S3 `666a60f6`), baseline do GI (S7 `f6b81a85`) e TFS (S4 `1561fa91`), todos GPL-2.0;
- clientes e bots: OTCv8 (S5), OTCR (S6), vBot 4.8 (S8) e nExBot (S1, sem LICENSE, só conceito).

Tudo abaixo é paráfrase, com o achado de origem entre parênteses.

| Subsistema | Servidores de referência | Bots e clientes | Global Idle | Veredito |
|---|---|---|---|---|
| **Determinismo e RNG** | O desempate do A* depende do conjunto de instruções compilado (F-02-03); o loot usa o RNG global (F-08-13) | Caches por relógio de parede e predição do cliente (F-00-08); desempate pela iteração do cliente (F-01-11) | Desempate e sorteios totalmente determinísticos (F-01-08); invariante à partição k (F-03-07, F-06-01, F-10-04); fluxos de RNG separados e identidade uma vez por queda (F-08-01) | **Força do GI.** Nenhuma referência tem esta propriedade |
| **Alvo do personagem** | (o servidor não escolhe alvo de jogador) | nExBot: 9 estágios de prioridade, histerese, portões de inalcançável (F-00-07, F-01-10); vBot: alvo fora do alcance continua alvo (F-01-11) | Uma política, `FIRST_IN_REACH`, sem estado, O(n); todas as políticas medidas custam ≤ 1,25 µs por chamada (máximo, com a pontuação com histerese; F-01-01, F-01-14); `ASSIST_FRONTLINE` e `LOWEST_HEALTH_IN_REACH` aprovadas para o R5, com definição pendente (F-01-03, F-01-04) | **Fraqueza de amplitude, não de correção.** Faltam políticas (decisão de produto); as duas aprovadas precisam das RIP-0001/0002. Histerese foi recusada pelo Diretor |
| **Alvo e IA do monstro** | Canary: nearest/health/damage/random, troca periódica, taunt; TFS: só NEAREST e RANDOM; ponteiro nulo latente no Canary S7 (F-01-12, F-01-13) | Modelo do adversário no nExBot (RD-07 §2) | Mesma família de estratégias, com taunt e registro de dano (F-00-09, F-07-07, F-07-08); sem lista de ataques, fuga, distância ou ameaça (F-07-10) | **Paridade nas estratégias.** Comportamentos de criatura ausentes; acrescentá-los seria regra nova (decisão de produto), e o laboratório não propõe |
| **Caminho e colisão** | A* que bloqueia tile com criatura (F-02-01); heurística inadmissível, 10–15% das perseguições acima do ótimo no modelo (F-02-04) | OTCv8 Dijkstra; OTCR `findPath`; vBot calcula caminho ignorando criaturas (F-01-11) | `stepToward` ótimo e determinístico: 0 subótimos em 9.600 consultas (F-02-05); fronteira varrida O(E·aberto·metas) (F-02-06); busca inalcançável esgota o componente (F-02-07); teto de 4096 expansões (F-02-09) | **Força na qualidade, fraqueza no custo.** Heap exato −11% a −46% no laboratório (F-02-20); depende do perfil do GI no D-4 (F-02-22) |
| **Linha de visão** | Linha canônica simétrica (F-02-11) | Bots checam visão para distância (F-03-08) | Não existe para ataque; `blocksProjectile` sem uso (F-01-09) | **Ausente, adiada pelo PO** (RIP-0006 e RIP-0013 `DEFERRED`) |
| **Posição e movimento** | `getDistanceStep` (fuga), dança, `doFollowCreature` (F-03-08) | nExBot: votação de intenções com histerese; vBot: `keepDistance`, `rePosition` | Trilha em ordem de slot (`LOCKED`), sem retirada (`NONE`); seguidores ociosos 86–87% nos esgotos (F-03-01); trava de assento em beco (F-03-02) | **Fraqueza da party.** RIP-0011 (trava) e RIP-0012 (ocioso engaja). Retirada não mensurável hoje (F-03-06) |
| **Rotação de combate** | Grupos de cooldown | vBot separa cura e ataque (F-04-08) | Ordem fixa "survival first" (F-04-08); o Attack Spell gasta toda a mana (F-04-06) | **Ordem igual às referências; armadilha de mana** → RIP-0014 `APPROVED` |
| **Cura e suporte** | Cooldown e poções por grupo | Vários feitiços de cura; cura de amigo por urgência e distância (nExBot `friend_healer.lua`; F-05-01, F-06-11) | Um Healing Spell por ator (F-05-01); faixa morta da Mana Potion (F-05-03); "at or below" no código e "below" no texto `LOCKED` (F-05-09) | **Simplicidade deliberada; uma armadilha medida** → RIP-0015 e RIP-0016 `APPROVED` |
| **Coordenação de party** | Shared Experience com elegibilidade de todos (F-06-12, F-09-10) | Follow, cura de amigo | Sem Shared Experience (PO-Q6); 100% do XP base por sobrevivente; a ordem dos slots decide desempate e trilha (F-07-01) | **Diferença deliberada de produto.** A ordem dos slots tem efeito grande e precisa de teste → RIP-0017 `APPROVED` |
| **Geração e posse do loot** | Corpo de quem mais causou dano, sem distribuição, RNG global; quick loot com listas aceita/ignorada (F-08-13) | nExBot: fila e trava de loot (`RD-00_ARCHITECTURE_MAP.md` :73); Capacity mínima (RD-08 §2) | D1: identidade uma vez por queda, só com candidato (F-08-01); filtro depois do sorteio (V-GI, `run.ts` :1538-1545) | **Força do GI** em reprodutibilidade. O ponto de produto era a Capacity cheia → RIP-0021 `APPROVED` |
| **Custódia e loot coletivo** | Containers físicos; nenhuma referência distribui loot automaticamente entre membros (RD-08 §2) | nExBot: containers por BFS orientado a eventos (`RD-00_ARCHITECTURE_MAP.md` :74) | Custódia física transacional; contrato coletivo novo do PO (PF-1..PF-11) ainda **não está** no `main` (F-09-07); escrita por queda, ~10 comandos (F-10-08; com tudo cheio, ~35 idas ao banco por queda, F-08-12) | **Capacidade nova a construir** (fatia 4 revisada). RIP-0018 fixa os testes; RIP-0019 `REJECTED` até haver medida |
| **Agenda e desempenho** | Despachante de tempo real com faixas, WDRR, cômputo paralelo de monstro (F-00-10, F-10-12); TFS clássico | nExBot: tique unificado de 50 ms | Preguiçoso: avanço sob pedido do cliente, uma transação por avanço, até 90 s (F-10-01); a simulação roda **dentro da transação**, com travas e conexão presas (F-10-02); o D-4 não mede isso (F-10-03) | **Força no desenho, risco não medido** → RIP-0022 `APPROVED` (medição obrigatória no D-4) |
| **Licença** | GPL-2.0 | MIT (S2, S5, S6); nExBot sem LICENSE (F-00-01) | Reescreve e cita, sem importar (F-00-02) | Restrição permanente: só paráfrase e conceito |

## 3. Forças, fraquezas e capacidades ausentes

### 3.1 Forças (manter)
1. **Determinismo de ponta a ponta:** desempate fixo, fluxos de RNG separados, identidade de loot uma vez por queda, invariância à partição k (F-01-08, F-08-01, F-10-04). Nenhuma referência tem isso. É o que torna possíveis os testes de ouro e as RIPs de teste (0017, 0018).
2. **Planejador ótimo:** o `stepToward` não erra o caminho mínimo, ao contrário da heurística do Canary (F-02-04, F-02-05).
3. **Agenda preguiçosa:** sem laço de ticks no servidor, sem caçada residente em memória (F-10-01, F-10-06). Escala com processos (V-lab, F-10-11).
4. **Contratos de combate e cura simples e coerentes:** ordem "survival first", um Healing Spell por ator, cura de aliado por percentual (F-04-08, F-05-01, F-07-04).
5. **Separação de licenças:** o GI nunca importou código de referência (F-00-02).

### 3.2 Fraquezas (corrigir ou medir)
1. **Custo do planejador** em mapas grandes e buscas inalcançáveis (F-02-06, F-02-07, F-02-17), com peso medido só no laboratório (F-02-22, H).
2. **A simulação segura travas e conexão** durante o avanço (F-10-02), sem medida no GI (F-10-03).
3. **Party ociosa e travável:** seguidores parados (F-03-01) e trava de assento (F-03-02).
4. **Armadilhas de mana:** o Attack Spell gasta a mana da cura (F-04-06); a Mana Potion tem faixa morta (F-05-03).
5. **Documentos atrás do código ou das decisões:** nota de ocupação (F-02-01), "below" × "at or below" (F-05-09), regras coletivas do PO fora do `main` (F-09-07).
6. **Políticas aprovadas sem definição completa:** `ASSIST_FRONTLINE` e `LOWEST_HEALTH_IN_REACH` (F-01-03, F-01-04).

### 3.3 Capacidades ausentes
| Ausente | Onde está decidido | Situação |
|---|---|---|
| Loot e Gold coletivos da party, transferência para a conta, filtros, bloqueios configuráveis | PO, PF-1..PF-11 | **A construir**; RIP-0018 e RIP-0021 `APPROVED` |
| Políticas de alvo além de `FIRST_IN_REACH` | `ASSIST_FRONTLINE` e `LOWEST_HEALTH_IN_REACH` aprovadas para o R5 | Definição nas RIP-0001/0002 (`PENDING_DIRECTOR_APPROVAL`) |
| Seguidor que engaja quando ocioso | PO decidiu a opção C (2026-12-03 00:17) | RIP-0012, técnica do Diretor depende do D-4 |
| Linha de visão e ataque à distância | PO: `DEFERRED` | RIP-0006 e RIP-0013 |
| Retirada tática, IA de criatura com ataques e fuga | Sem decisão | Não proposto; sem conteúdo para medir (F-03-06, F-07-10) |
| Medida de trava, laço e vazão no portão D-4 | Diretor, 13:09 | RIP-0022 `APPROVED` |

## 4. RIPs consolidadas

Categorias (leitura do laboratório; a classificação final é do Diretor):
- **C:** correção obrigatória antes da fatia que usa o contrato (contrato aprovado sem definição, ou falha demonstrada no modelo);
- **T:** testes de regressão de contrato aprovado;
- **D:** correção de registro ou de processo (documentação);
- **J:** melhoria de jogo;
- **O:** otimização opcional;
- **M:** medição.

Evidência: **EV-lab** (validada em experimento do laboratório), **V-GI** (leitura do GI), **H** (hipótese).

| RIP | O que é | Status | Cat. | Impacto | Compl. | Depende de | Evidência | Quando (roadmap) | Prio. lab |
|---|---|---|---|---|---|---|---|---|---|
| 0022 | Medir trava, laço, vazão e ticks por avanço | **APPROVED** (13:09) | M (obrigatória) | Alto: único custo da fatia 5 sem medida | S–M | harness D13 e S9; caminho de party (fatia 5) para a parte de party | V-GI (leitura) + EV-lab (banco modelo); números do GI ausentes | Portão D-4 antes da fatia 5 | 1 |
| 0018 | Testes do loot coletivo (D1 no pool, bloqueio, solo, partição, wipe, saída) | **APPROVED** | T | Alto: o contrato é novo | S–M | Emendas versionadas (Diretor); ordem dos eventos (Architect); forma de F-09-11 | EV-lab (EXP-09-1, EXP-10-3) | Fatia 4 revisada, desde o início | 2 |
| 0021 | Bloqueios de progressão configuráveis (party e solo) | **APPROVED** | J | Alto: bloqueio por Stamina custa 66–71% dos abates da hora no modelo | L | 12 leituras (I) do PO; fronteira de parada (Architect); resíduo do X1 (documento dono, corridas em voo) | EV-lab (custos); produto do PO | Design Stress Test antes da fatia que trata o fim da caçada | 3 |
| 0011 | Guarda contra a trava de assento | PENDING_DIRECTOR (Diretor 02:31: "RIP-0011 remains required.") | C | Alto onde houver beco | S | nenhuma | EV-lab (sintético); os esgotos não mostram | Antes do primeiro mapa *party-capable* ou da fatia 5 | 4 |
| 0009 | Modelo versionado para mudanças não exatas de movimento | **APPROVED** | D | Alto: governa a 0012 e qualquer mudança de trajetória; a 0021 no solo segue a diretriz de 12:14 (X1) | S | documento dono (Diretor) | I + V-GI | Antes da fatia 5 | 5 |
| 0001 | Definir o alvo do Frontline em `ASSIST_FRONTLINE` | PENDING_DIRECTOR (produto decidido) | C | Médio | S | R5 | EV-lab (leituras divergem em 16 de 636.938 escolhas) | Decisão antes do R5; implementação no R5 | 6 |
| 0002 | `LOWEST_HEALTH_IN_REACH` por percentual | PENDING_DIRECTOR (produto decidido) | C | Médio | S | R5 | V-GI (precedente `lowestHealthAlly`) | R5 | 6 |
| 0012 | Seguidor ocioso engaja (C, raio 4) | PENDING_DIRECTOR (produto decidido) | J | Alto: +10% a +65% de abates nos corredores; ociosidade 72–87% | M | D-4 (custo); RIP-0003; RIP-0009; goldens da 0017 | EV-lab; custo no GI é H | Decisão antes da fatia 5; implementação depois do D-4 | 7 |
| 0015 | Fechar a faixa morta da Mana Potion | **APPROVED** | J | Médio-alto para o Knight (salva 20/20 no modelo) | S | R5 (slots) | EV-lab | R5 | 8 |
| 0014 | Reserva de mana no Attack Spell, padrão 0% | **APPROVED** | J | Médio (só com o piso ligado) | S–M | R5 (slots, API, painel) | EV-lab | R5 | 8 |
| 0017 | Testes da ordem da party (desempate e trilha) | **APPROVED** | T | Médio: protege contrato com efeito grande | S | assignment R4/R5 | EV-lab | R4 (testes); tela de party do R5 (recomendações) | 9 |
| 0003 | Heap com a mesma ordem no `stepToward` | PENDING_DIRECTOR | O | Alto **se** o perfil apontar | S | perfil do D-4; RIP-0022; se a 0012 for aprovada, o Diretor já prefere o heap exato para ela | EV-lab (exato; −11% a −46%); ganho no GI é H | D-4, condicional | 10 |
| 0004 | Guarda estática exata | PENDING_DIRECTOR | O | Baixo (caso raro) | S | junto da 0003 | EV-lab | Com a 0003 | 12 |
| 0005 | Memória de falha: (i) no beat | PENDING_DIRECTOR; (ii) `DEFERRED` | O | Baixo: teto ≤ 11% | S (M no risco) | D-4 | EV-lab (laboratório recomenda não fazer) | D-4, só se o perfil pedir | 13 |
| 0010 | Índice de ocupação por beat | PENDING_DIRECTOR | O | Desconhecido | S | D-4 | **H** (versão por beat não medida) | D-4, só se o perfil pedir | 13 |
| 0016 | "At or below" no texto `LOCKED` | **APPROVED** | D | Baixo (sem mudança de comportamento) | S | PR de docs do Diretor | V-GI | Próximo PR de docs | 11 |
| 0008 | Corrigir a nota de ocupação do source map 3.5 | **APPROVED** | D | Baixo | S | PR de docs do Diretor | V-GI | Próximo PR de docs | 11 |
| 0007 | Registrar o teto de 4096 expansões | **APPROVED** | D | Baixo (prevenção de conteúdo) | S | documento dono | V-GI + EV-lab | Antes do primeiro mapa grande | 11 |
| 0006 | Linha de visão simétrica | `DEFERRED` | J | — | M | PO; R6 | EV-lab | Nenhuma fatia | — |
| 0013 | Alcance à distância | `DEFERRED` | J | A maior alavanca medida (+65% de abates nos esgotos e +92% na sala aberta, party 4) | M–L | 0006; R6 | EV-lab | Nenhuma fatia | — |
| 0019 | Ler as bolsas uma vez por liquidação | `REJECTED` | O | — | M | medida 1 da RIP-0022 | EV-lab (banco modelo) | Só com gargalo medido | — |
| 0020 | Resto do Gold ao slot recompensado | `REJECTED` (superada) | — | — | — | — | — | — | — |

**Totais:** 10 `APPROVED`, 8 `PENDING_DIRECTOR_APPROVAL`, 2 `DEFERRED`, 2 `REJECTED`. Nenhuma `SCHEDULED`.

## 5. Validado em experimento × hipótese

**Validado no laboratório (EV-lab), com o limite de cada um:**

| Afirmação | Evidência | Limite |
|---|---|---|
| Heap da RIP-0003 é exato e reduz o tempo | EXP-02-2: party 0/240 e solo 0/180 divergências; −11% a −46% | Ganho no GI depende do perfil no offset 90 (F-02-22, H) |
| Forma C da RIP-0012 não cria trava nova e aumenta abates | EXP-04-1 | Mapas sintéticos e esgotos com população sintética; custo 1,7–3,5× no laboratório |
| RIP-0014 + RIP-0015 + RIP-0016 preservam determinismo e ordem | EXP-06-1: 336/336, 120/120, partição 200/200 | Só o rato autorado; ML ilustrativo |
| Ordem dos slots esgota o efeito do assento | EXP-07-1: 48/48 | Party de 3, rato |
| D1 serve ao pool coletivo; partição e conservação | EXP-08-1, EXP-09-1 | Réplica de `run.ts`, não o `run.ts` executado (F-08-04) |
| Capacidade lida do nível gravado quebra a partição | EXP-10-3, caso construído A | O conteúdo (90/90) não mostra; o teste precisa do caso construído |
| Simulação dentro da transação limita a vazão | EXP-10-2: 1309 → 78 tx/s com 32 conexões | **Banco modelo**, sem Prisma nem rede |

**Hipóteses e o que as decidiria:**

| Hipótese | Decide |
|---|---|
| Qual das RIP-0003/0005/0010 ataca o gargalo real (F-02-22) | Perfil `--cpu-prof` do D-4 no GI |
| Abas ocultas tornam os spans longos o caso comum | Medida 4 da RIP-0022 |
| O tamanho no GI de qualquer número de custo do laboratório | RIP-0022 e o D-4 |
| Índice de ocupação por beat (RIP-0010) | Não medido |
| Muito do nExBot depende de reflexo do cliente e não se traduz para um motor por tick (F-00-08) | Não precisa ser decidida: nada foi proposto a partir dessas partes |
| Ciclo em volta do pilar com passos iguais (F-02-18) | Kernel real com P5, quando o T8 permitir |
| Mecanismo do efeito de assento e de processamento (F-06-10, F-07-06) | Experimento isolado autorizado |
| Efeito do taunt e dos perfis com criaturas reais (F-07-08, F-07-09, F-07-11) | Conteúdo real |
| Economia com conteúdo real; validação das recomendações de formação (RIP-0017) | Conteúdo real |

**Leitura (I):** todo benefício de jogo medido até aqui usa o rato como única criatura real. A direção dos efeitos é evidência; o tamanho não vale para conteúdo futuro.

## 6. Interações e conflitos entre propostas aprovadas

Aprovadas: 0007, 0008, 0009, 0014, 0015, 0016, 0017, 0018, 0021, 0022. Incluo as pendentes quando a interação passa por elas.

| # | Entre | Tipo | O que acontece | Recomendação |
|---|---|---|---|---|
| X1 | **RIP-0021 × RIP-0009** | Lacuna de processo (resíduo) | A RIP-0021 muda o **solo** no fim da caçada (Stamina → STOP_HUNT por padrão), que não é movimento. O Diretor já deu a regra no registro de 12:14: "preserve legacy behavior where new policy does not trigger and explicitly version/test intentional differences" (RIP-0021 campo 12). Falta só o resíduo: qual documento é dono dessa regra fora do movimento, e como tratar corridas em voo (o modelo da RIP-0009 é "versionado e gravado na corrida, ou janela sem corridas em voo") | O Diretor indica o documento dono e a regra das corridas em voo antes da fatia que implementar a RIP-0021 |
| X2 | **RIP-0021 × texto `DECISIONS.md` :1358-1363** | **Conflito com regra vigente** | O padrão STOP_HUNT contradiz "does not force a Hunt exit". CONTINUE e ALERT não contradizem | Emenda versionada do Diretor (F-09-07), já prevista na RIP-0021 |
| X3 | **RIP-0021 no solo × RIP-0018 item 3** | Interação (I) | Dos padrões ratificados, só **Stamina → STOP_HUNT** muda a trajetória do solo. Os outros (ALERT em capacidade, morte, poções e munição) só acrescentam aviso: o solo já continua com a bolsa cheia, e a morte do único personagem já encerra. Mais a recusa de início (PF-7), se valer no solo | O golden versionado do solo pode se limitar a dois casos: Stamina esgotada com STOP_HUNT e início sem Stamina. Leitura do laboratório, a conferir pelo Architect |
| X4 | **PF-3 capacidade dinâmica × elegibilidade coletiva × D1** (RIP-0018 itens 1, 2, 4; F-09-11) | Dependência de ordem | Num abate, a ordem decide o resultado: elegibilidade → crédito de XP → nível → capacidade → sorteio → filtro → colocação. Um membro esgotado bloqueia o XP coletivo, então o nível não sobe, então a capacidade não cresce. O EXP-10-3 mostrou que XP antes ou depois do loot do mesmo abate dá resultado diferente (caso B) | Uma única ordem, decidida pelo Architect. O solo já usa "XP do abate antes do loot" (V-GI, `run.ts` :1537; `rewards.ts` :118-127 no `e418e549`); manter a mesma ordem na party evita duas regras. Os testes 1, 2 e 4 da RIP-0018 cobrem qualquer escolha |
| X5 | **RIP-0021 STOP_HUNT × partição (RIP-0018 item 4)** | Coberto | O fim por bloqueio precisa ser no mesmo tick com qualquer k. Truncar no ponto do abate descarta ≤ k − 1 ticks já simulados (F-10-10) | Já está no critério de aceite da RIP-0021. Nada a acrescentar |
| X6 | **RIP-0015 e RIP-0014 × bloqueios de poção da RIP-0021** | Interação | A RIP-0015 faz o Knight beber mais Mana Potions; a RIP-0014, **com o piso ligado**, poupa Mana Potions (−38% no rato, −5% a −10% na party); o padrão de 0% é neutro (F-06-08). As duas mudam **quando** o bloqueio de Mana Potion dispara | Testes da RIP-0021 com configuração de slots fixa; o custo do padrão ALERT não muda (só avisa) |
| X7 | **RIP-0016 × RIP-0015 × RIP-0014** | Interação de bordas | "At or below" (≤) na cura de aliado; "> 20 s" na regeneração da RIP-0015; piso percentual na RIP-0014. A igualdade exata acontece nas curas próprias (1,5% no R&D-06) e não apareceu na cura de aliado (0 de 91.655), que é a borda da RIP-0016 (F-06-09) | Cada teste fixa o caso de igualdade da sua borda |
| X8 | **RIP-0017 e RIP-0018 × RIP-0012 (pendente)** | **Conflito de ordem de entrega** | A RIP-0012 muda trajetórias de party. Se os goldens da 0017/0018 forem congelados antes dela, terão de ser versionados de novo | Decidir a RIP-0012 antes de congelar os goldens de party, ou congelá-los já sob o modelo versionado da RIP-0009 |
| X9 | **RIP-0022 × RIP-0012 e RIP-0003 (pendentes)** | Mesma campanha | A RIP-0012 exige "actual GI D-4 profiling and passing performance results" e o Diretor prefere para ela o heap exato (02:31: "Prefer bounded deterministic planning with the exact heap candidate"); a RIP-0003 depende do perfil; a RIP-0022 mede o mesmo portão | Uma única campanha no D-4: as medidas da RIP-0022, o perfil `--cpu-prof` e o custo da forma C como candidato. Limiares pelo contrato D-4 e o Diretor, não pelo laboratório |
| X10 | **RIP-0022 × RIP-0019** | Coerente | A RIP-0019 só reabre com gargalo medido; a medida 1 da RIP-0022 é essa evidência. As alternativas (b), (c) e (e) foram adiadas pelo Diretor | Nada a fazer até haver medida |
| X11 | **RIP-0018 item 6 × regras 3 e 7 de 01:14** | Possível regra sem efeito | As regras de morte da PF-4 valem para as bolsas individuais, mas na party as bolsas individuais não recebem loot nem Gold da caçada | Já registrado no §5b da RIP-0018; o Diretor ou o PO dizem se o teste semeia conteúdo nas bolsas |
| X12 | **Leitura (I) da OD-6r × economia** | Consequência de produto | Somar o `capacityFor` de cada vivo no compartilhado e contar suprimentos à parte dá à party mais carga total que ao solo | Informação ao PO junto da confirmação das 12 leituras |
| X13 | **RIP-0001 leitura (2) × RIP-0017** | Interação | As duas dependem da ordem dos slots | Quando o R5 trouxer `ASSIST_FRONTLINE`, a RIP-0017 acrescenta o caso |
| X14 | **Filtros (RIP-0018 §5b item 1, PF-9) × conservação (item 5) × bloqueio de capacidade (RIP-0021, leitura (I) 9)** | **Lacuna de teste** | A identidade de conservação da RIP-0018 é "colocado + perdido por capacidade + inelegível = caído" e não tem o termo "recusado pelo filtro": com filtros o teste falharia, ou um termo errado mascararia defeito. A leitura (I) 9 (o bloqueio começa na "primeira queda rejeitada") não diz se a recusa do filtro conta como rejeição | Acrescentar o termo do filtro à identidade (leitura do laboratório: a recusa do filtro não conta como rejeição por capacidade). A semântica fica com o Architect ("filter semantics") e, se for escolha de jogo, com o PO |

**Nenhum conflito direto entre duas propostas aprovadas** que impeça as duas. Há uma lacuna de processo residual (X1), uma lacuna de teste (X14), um conflito com texto vigente (X2) e um conflito de ordem de entrega com uma pendente (X8).

### 6a. Atualização pela ratificação de 13:51 (RIP-0018 com emendas; decisões ADR-027 do PO)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXFoKfbDL5xkcjt3dozVoUNM`, com o registro `7413300443`; as decisões ADR-027 do PO (PDR-1, PDR-2, PDR-3 e F2) vêm do comentário `7413057148` (13:33), adotadas pela mensagem ("including" não é exaustivo); as propostas do Diretor nesse comentário são contexto. A tabela acima fica como estava (histórico); onde houver diferença, vale esta seção.

| # | Mudança |
|---|---|
| X14 | **Fechada** pela emenda 4: "generated = admitted + filter-rejected + capacity-wasted". A recusa do filtro tem termo próprio, e pela PDR-3 ela não dispara o bloqueio de capacidade ("a filter-accepted drop cannot fit") |
| X3 | **Refeita (leitura (I) do laboratório, a conferir pelo Architect).** Pela PDR-3, a Loot Pouch solo cheia dispara o bloqueio de capacidade; pela PDR-2, o início solo com Stamina zero é recusado com END e permitido com ALERT ou CONTINUE. Leitura coerente: **todo alerta é diferença intencional versionada** (é um evento novo), mesmo quando a trajetória (sorteios, loot, XP) não muda. Então o golden versionado do solo cobre: Stamina esgotada com END; e os alertas padrão de capacidade (Loot Pouch cheia), Health Potion, Mana Potion, munição e início com Stamina zero sob ALERT. A recusa de início com END é teste de configuração da RIP-0021, não golden. Só o solo onde nenhuma política dispara fica na paridade |
| X11 | **Sem mudança na pergunta.** A emenda 3 confirma que a morte aplica só as regras atuais das bolsas individuais e do Full Bless, mas continua possível que na party essas bolsas estejam vazias; o teste semeia conteúdo nelas ou registra a ausência de efeito |
| X15 (nova) | **Gatilho "disponível chega a zero" (PDR-3) × capacidade dinâmica (PF-3) × partição.** Uma subida de nível tira a capacidade disponível de zero, e a queda de um membro **pode** levá-la a zero sem nenhuma queda de loot (quando a carga retida ≥ a nova capacidade). A queda de membro acontece num ponto de dano, não de abate. Se o gatilho for avaliado fora da ordem do tick, o disparo pode mudar com k. **Opção, não escolha:** avaliar na ordem do tick, onde a capacidade muda; o ponto exato e a deduplicação dos alertas são do Architect ("exact capacity stop boundaries"). Proposta de teste registrada na RIP-0018 §5c, emenda 8 |
| X16 (nova) | **Fechamento com loot pendente × RIP-0022.** O fechamento passa a escrever no Depot e o loot pendente durável (emenda 5). A transação de fechamento é trabalho de banco novo, que a medida 1 da RIP-0022 deve cobrir quando existir. Leitura (I) do laboratório; o escopo da RIP-0022 é do Diretor |
| X17 (nova) | **Caçadas seguintes com loot pendente (N1) × capacidade.** Se uma nova caçada puder começar com loot pendente, ele não pode entrar na capacidade da nova caçada nem ser resgatado duas vezes (negativos da emenda 7). Pergunta N1 ao PO se o Architect confirmar que é escolha de jogo |

**Sequência (§8) e classificação (§7):** onde dizem "12 leituras (I)", leia-se **7 abertas e 2 em parte** (`studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0a), mais a N1. A ciência do Diretor nos §5a e §5b está dada (APPROVED WITH AMENDMENTS). A etapa 1 (fatia 4 revisada) leva o §5c da RIP-0018. O Apêndice A é o texto anterior às ratificações de 13:51; a lista em vigor é o §0a.

### 6b. Atualização pela reconciliação final de 14:26 e pelo R&D-12
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXHw8RgEczDrhVrxmSgFkdbr`, com os registros `7414220866` (PDR-6) e `7414325253`. Evidência: `studies/RD-12_FINAL_EXPERIMENTS.md`.

| # | Mudança |
|---|---|
| X3 | Pela PDR-6, o estoque zero no início **não** dispara os alertas de Health Potion, Mana Potion e munição. O golden versionado do solo deixa de cobrir "início com estoque zero"; cobre o esgotamento (transição positivo → zero) |
| X6 | **Confirmada no modelo** (F-12-08): o piso da RIP-0014 muda o tick do esgotamento da Mana Potion; a partição continua igual sob as regras |
| X12 | **Fechada** como pergunta pela OD-6r de 14:26 ("full living-member capacity contributes independently to shared party loot"). Leitura (I): o registro ratifica a regra e não comenta a consequência econômica (carga total maior na party que no solo); o laboratório a lê como aceita junto com a regra |
| X15 | **Medida** (F-12-06): o caso A pega o nível gravado; na queda de um membro, o ponto de avaliação do ZERO fica com o Architect |
| X16 | Continua: pendente no fechamento em 87/90 corridas do modelo; a medida é do GI (RIP-0022) |
| X17 | **Resolvida pelo PO:** o loot pendente bloqueia novo início até o resgate completo ("Pending loot must be fully claimed before starting another hunt"). A extensão à conta inteira, solo e party, é **interpretação do Diretor** ("subject to exact contract review"). Medido no modelo (F-12-04, F-12-07) |
| — | Testes de saída voluntária adiados para depois da Fase 4 (OD-8); na Fase 4, só o teste de que a saída não é exposta |

## 7. Correções obrigatórias × melhorias de jogo × otimizações opcionais

Leitura do laboratório; a classificação é do Diretor.

**Correções reais (defeito ou falha demonstrada):**
- **RIP-0011:** a trava de assento é falha de correção no modelo (Diretor 02:31: "RIP-0011 remains required."). Antes da fatia 5 ou do primeiro mapa *party-capable*.
- **F-08-14 (sem RIP):** o peso de um não empilhável com quantidade > 1 é contado uma vez só (`move.ts` :514). É latente: o conteúdo autorado não o alcança. Fica para a triagem do Diretor, como correção ou como regra de conteúdo.

**Obrigatórios por contrato ou portão (não corrigem defeito, mas a fatia não deveria começar sem eles):**
- **RIP-0022:** medição obrigatória no D-4 (o Diretor a chamou "Mandatory").
- **RIP-0018 e RIP-0017:** testes dos contratos aprovados; a RIP-0018 desde o início da fatia 4 revisada.
- **RIP-0001 e RIP-0002:** definem políticas aprovadas antes do R5.
- **Resíduo de processo do X1:** documento dono e regra das corridas em voo para mudanças não exatas fora do movimento.
- **Emendas versionadas** do contrato coletivo (F-09-07) e as **12 leituras (I)** do PO: sem elas, a fatia 4 revisada constrói sobre texto superado.

**Correções de registro (documentação, sem comportamento):** RIP-0008, RIP-0016, RIP-0007.

**Melhorias de jogo:** RIP-0021 (aprovada; produto do PO), RIP-0015 e RIP-0014 (aprovadas), RIP-0012 (produto decidido; técnica pendente). Adiadas pelo PO: RIP-0006 e RIP-0013.

**Otimizações opcionais (só com perfil do GI):** RIP-0003 (com a 0004), RIP-0005 (i), RIP-0010. Exceção: se a RIP-0012 for aprovada, a RIP-0003 deixa de depender só do perfil, porque o Diretor prefere o heap exato para ela (X9). Rejeitada até haver medida: RIP-0019. Adiadas pelo Diretor: simular fora da transação, worker threads e mudança de polling.

**Nada disso corrige defeito alcançável das fases VERIFIED** (§1).

## 8. Sequência recomendada, alinhada ao roadmap do GI

Roadmap no `ed317a8b` (V-GI): R4 seguiu até a 3d-α. A 3d-β está no `main` (`ea111dbd`), embora o `PROJECT_STATE.json` ainda a chame de próxima. Depois vêm a fatia 4 (PR #143, recompensas, HOLD), a fatia 5 (início de party, T8 HOLD), RE5 depois do R4, R5 (treino de skill dedicado e offline, valores táticos) e R6 (fórmulas `LOCKED`). Os PRs de correção HIGH #105, #107 e #109 do próprio GI continuam abertos e ficam fora deste estudo; o PO aceitou que #107/#109 não são necessários à fatia 4. O #111 (GI-AUD-004, Stamina com um único escritor) já está no `main`: o próprio `ed317a8b` é o merge dele. Ele toca a Stamina que a RIP-0021 usa como bloqueio e a transação que a RIP-0022 mede, e está na base deste estudo.

| Etapa | Momento no roadmap | O que entra | Quem |
|---|---|---|---|
| **0** | Agora, só documentação | Emendas versionadas do contrato coletivo (F-09-07); confirmação das 12 leituras (I) (Apêndice A); ciência do Diretor nos §5a/§5b da RIP-0018 (Apêndice B); RIP-0008, RIP-0016, RIP-0007; resíduo de processo do X1; termo do filtro na conservação (X14); técnica das RIP-0001/0002; triagem do F-08-14 | Diretor e PO |
| **1** | Fatia 4 revisada (quando sair o GO de implementação) | Architect/Validar: ordem dos eventos (X4), ciclo de vida da custódia, travas, purge/COOP, forma de F-09-11, fronteira de parada. RIP-0018 desde o primeiro commit. Design Stress Test da RIP-0021 antes da fatia que tratar o fim da caçada (a fatia 4 ou outra, à escolha do Diretor) | Diretor, Architect, Game Studio |
| **2** | Portão D-4, antes da fatia 5 | Campanha única de desempenho (X9): RIP-0022, perfil `--cpu-prof` e remedição do D13; decisão das RIP-0003 (+0004), 0005 (i) e 0010 pelo perfil; custo da RIP-0012 como candidato | Diretor (Validar D-4); quem executa, a definir pelo Diretor |
| **2b** | Antes da fatia 5 ou do primeiro mapa *party-capable* | RIP-0011 (i), extensão do m11 (correção, não desempenho) | Diretor |
| **3** | Fatia 5 (início de party; T8) | Medidas de party com transação real como aceite (RIP-0022); RIP-0017 (parte R4); RIP-0012 se aprovada, com goldens versionados (X8) | Diretor, Game Studio |
| **4** | RE5 (depois do R4) | Nenhuma RIP | — |
| **5** | R5 | RIP-0001, RIP-0002, RIP-0014, RIP-0015; RIP-0017 com `ASSIST_FRONTLINE` (X13) e as recomendações de formação na UI (validar com mais criaturas, níveis, vocações e ML) | Diretor, Game Studio |
| **6** | R6 | Fórmulas `LOCKED`. RIP-0006 e RIP-0013 só se o PO as reabrir | PO |
| — | Fora da sequência | RIP-0019 só com gargalo medido; RIP-0020 rejeitada | Diretor |

**Por que esta ordem:**
1. As decisões de documento são baratas e destravam a fatia 4 sem código.
2. A fatia 4 é a próxima no roadmap e a única com RIP aprovada pronta para entrar (0018).
3. O D-4 já é portão obrigatório; juntar as medidas evita duas campanhas.
4. As RIPs de jogo do R5 tocam os slots, que o R5 já muda.

## 9. O que fica para a pesquisa (candidatos ao R&D-12)

Os REQUIRES_EXPERIMENT que dependem de conteúdo ou do GI real:
- F-02-10 e F-02-18 (travas e ciclo com o kernel real);
- F-03-06 (retirada);
- F-04-09 (excesso de dano);
- F-05-05 (perfil de ML);
- F-06-10 e F-07-06 (mecanismo do assento e do processamento);
- F-07-08, F-07-09 e F-07-11 (taunt e perfis com criaturas reais);
- R-08-8 (economia com conteúdo real);
- a validação das recomendações de formação da RIP-0017.

Nenhum começa sem GO.

## 10. Limites
- Este estudo não mede nada novo. Herda os limites de cada fase: conteúdo sintético, o rato como única criatura real, banco modelo e números de custo 4 a 40 vezes abaixo do GI.
- As categorias C/T/D/J/O/M e a prioridade são leitura do laboratório; a classificação e o agendamento são do Diretor.
- O `PROJECT_STATE.json` do GI está atrasado em relação ao `main` (3d-β); a sequência usa o `main`.

## 11. Estado para o aceite formal (2026-12-04 15:41 UTC)
Pedido: "Provide the complete R&D-11 consolidated report for formal Director acceptance" (mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33`, 15:39; registro `7416169895`: "R&D11 formal acceptance pending consolidated report inspection"). O corpo do estudo (§0–§10) é o entregue às 13:25 (Review HIGH rodada 2 READY), mais o §6a (13:51) e o §6b (14:26 e R&D-12), revistos nas Reviews HIGH daquelas rodadas. O que mudou depois, sem reescrever o corpo (salvo a correção do §4 registrada no §12):
- **Status das RIPs (§4):** nenhum mudou. Continuam 10 `APPROVED`, 8 `PENDING_DIRECTOR_APPROVAL`, 2 `DEFERRED`, 2 `REJECTED`, nenhuma `SCHEDULED`. Às 15:39 o Diretor preservou RIP-0018 e RIP-0021 `APPROVED` e a RIP-0022 como medida obrigatória antes da ativação.
- **Dependências do §4 superadas:** a linha da RIP-0021 ("12 leituras (I) do PO") e a da RIP-0018 ("Emendas versionadas") estão superadas. As leituras foram todas fechadas às 14:26 (`studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0b), e as emendas foram ratificadas às 13:51 (§5c da RIP-0018). O Apêndice A (as 12 perguntas) e o Apêndice B (§5a/§5b) ficam como **registro histórico**.
- **Interações (§6):** atualizadas em §6a (13:51) e §6b (14:26 e R&D-12). X12 e X14 estão fechadas, X17 está resolvida pelo PO, e X6 e X15 foram medidas.
- **Validado × hipótese (§5):** o R&D-12, aceito às 15:38 como "reported laboratory evidence", acrescenta F-12-01..F-12-08 (`FINDINGS_INDEX.md`). Continuam evidência de laboratório: "not GI implementation certification".
- **Sequência (§8):** a "Etapa 0" não tem mais perguntas ao PO. As emendas do ADR-027 e o delta de aceite da fatia 5 estão no ciclo de correção do PR #144 (ação do GI, registro `7416169895`).
- **§9:** o R&D-12 não refez os REQUIRES_EXPERIMENT de conteúdo e do GI; eles continuam abertos.

## Apêndice A. As 12 perguntas ao PO (texto integral)

**Nota de 13:51:** este é o texto anterior à ratificação de 13:51. A lista em vigor, com as perguntas que continuam abertas, está em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0a (ver §6a).

Transcrição literal de `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0. As perguntas são leituras (I) do laboratório a confirmar pelo PO; a "interpretação recomendada" é recomendação, não regra.

**Os 12 detalhes a confirmar pelo PO (leituras (I)), numa lista:**
1. OD-2: quem já ativou continua consumindo Stamina durante o bloqueio coletivo.
2. OD-3: quais "existing eligibility rules" contam além da Stamina.
3. OD-4: a banda Premium continua por membro.
4. OD-5: de quem é o filtro de loot.
5. OD-6r: qual capacidade limita os suprimentos individuais e se o equipamento pesa.
6. OD-8: se a saída no meio da caçada entra na Fase 4.
7. OD-10: qual armazenamento da conta recebe Gold e loot.
8. OD-11: o peso transferido não conta contra nenhum personagem.
9. OD-13r(a)(b): quando começam os bloqueios de capacidade e de suprimentos.
10. OD-13r(c): a granularidade da configuração.
11. OD-14/PF-7: se a recusa de início vale para o solo.
12. OD-16(c): o esgotado não treina skill.

**Interpretação recomendada pelo laboratório** (pedida pelo Diretor às 12:54, id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`; recomendação, não regra; a decisão é do PO):
1. OD-2: manter o contrato atual; quem já ativou continua consumindo durante o bloqueio. Pausar seria regra nova, e o padrão STOP_HUNT já encerra a caçada.
2. OD-3: nenhuma causa nova; só a Stamina zero torna inelegível. A queda já exclui pela regra A, e a conta congelada impede o avanço, não a elegibilidade.
3. OD-4: banda Premium por membro, como na PXP4; o XP base já é por sobrevivente.
4. OD-5: um filtro único do armazenamento compartilhado da party, configurado pelo jogador e fotografado no início; no solo, a Loot Policy do personagem, como hoje.
5. OD-6r: duas contas sobre o mesmo número. O armazenamento compartilhado soma o `capacityFor` de cada vivo; os suprimentos e o equipamento de cada personagem pesam contra o próprio `capacityFor`, numa conta separada. É a leitura literal de "100%" com "independent individual supplies capacity". Consequência: na party, a capacidade total de carga fica maior que no solo.
6. OD-8: a saída no meio da caçada fica fora da Fase 4 (a PTY6 continua recusando); a PF-2 vale quando a saída existir.
7. OD-10: Gold para o Bank e loot para o Depot, que já são compartilhados pela conta (`DECISIONS.md` :666); sem armazenamento novo.
8. OD-11: o peso transferido não conta contra nenhum personagem (Bank e Depot não têm Capacity).
9. OD-13r(a)(b): o bloqueio de capacidade começa na primeira queda rejeitada; os de suprimento, quando a ação do slot não pode disparar porque o suprimento acabou. Um limiar configurável fica para depois.
10. OD-13r(c): configuração por Game Account (só uma caçada por conta de cada vez), fotografada no início de cada caçada.
11. PF-7 no solo: aplicar também no solo, como diferença intencional e versionada; uma caçada solo com Stamina zero não rende nada.
12. OD-16(c): o esgotado não treina skill, pela regra atual.

## Apêndice B. RIP-0018 §5a e §5b (texto integral)

**Nota de 13:51:** este é o texto entregue às 13:25 e ratificado às 13:51 "APPROVED WITH AMENDMENTS"; as emendas estão no §5c da RIP-0018 e prevalecem onde houver diferença. Depois disso a RIP só marcou o item 2 (skill) e o item 3 (PF-7 no solo) como fechados; o texto abaixo não foi alterado.

Transcrição literal de `handoff/RIP-0018-testes-de-regressao-do-loot-de-party.md`. Só o item 4 do §5b tem aprovação explícita (Diretor, 12:54 e 13:09). O resto dos §5a e §5b foi escrito depois do `APPROVED` de 02:11 e aguarda a ciência do Diretor (registro `7412325552`: "remaining §5a/5b and 12 PO clarifications require actual text").

### 5a. Atualização pela ratificação do PO e pelo GO do R&D-10 (2026-12-04 02:11 UTC)
Fontes aceitas: GO do R&D-10 (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXDZ5DDVHkJxCDj77mGnTFtT`) e ratificação do PO (id `cmsg_01XWsa6mSSiWGGnMLan9sMnXD6vYxrkvnb1QYxjmmTZuf6`). Nenhum item do §5 sai; os itens que esperavam decisão ficam fixos assim:
- **Ponto de avaliação (itens 2 e 4):** "Collective reward eligibility must be evaluated at the deterministic kill/reward processing point." O teste do item 2 fixa a avaliação no ponto de processamento do abate, na ordem do tick (como a regra A), e o item 4 prova que a partição k ∈ {1, 5, 30} não muda esse ponto.
- **Morte (itens 2 e 6):** "HP zero means death." Na leitura do laboratório (I), morte é a queda por vida zero (`PHASE_4_SPEC.md` :1382). OD-1 fechada.
- **Contribuição (item 6):** "Each living character contributes 100% of total carrying capacity." O teste usa a Capacity total de cada sobrevivente, sem descontar equipamento nem suprimentos (variante `full` do EXP-09-1).
- **Penalidade de morte (item 6):** "Death penalties apply exclusively to the deceased character. Shared Gold and previously collected loot remain preserved." Item 6 ganha a asserção: a queda de um membro não remove Gold nem item do armazenamento compartilhado. OD-12 fechada.
- **Bloqueios (item 2, novo 2b):** "Automation cannot override reward eligibility or carrying capacity." Com qualquer ação (CONTINUE, ALERT, STOP_HUNT), um abate bloqueado coletivamente não deposita Gold, XP nem loot, e uma queda que não cabe é rejeitada. Os padrões aprovados entram como teste de configuração da RIP-0021, não desta.
- **Desbloqueio quando o esgotado cai (item 2):** deixa de esperar a OD-15. Na Review HIGH do R&D-10 a OD-15 virou informação ao PO: é consequência das regras aprovadas A (o caído sai das recompensas) e 8 (elegibilidade coletiva **dos sobreviventes**). O teste pode ser escrito: com CONTINUE ou ALERT, quando o esgotado cai, os sobreviventes elegíveis voltam a receber a partir do abate seguinte à queda, na ordem do tick.
- **Continuam esperando o PO:** o item 3 no solo (OD-14), XP e skill no bloqueio (OD-16; o ponto de avaliação já está decidido), e a capacidade dos suprimentos do item 7 (OD-6r). Lista: `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md`.

### 5b. Conciliação com o contrato final do PO (2026-12-04 12:14 UTC)
Fonte aceita: mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXTEFuvbWXyYYhahWnY8aSHZ`, que adota o comentário `7411129409` como registro (PF-1..PF-11 = itens (1)..(11); texto literal em `CLAUDE.md`; mapeamento em `studies/RD-09_OPEN_PRODUCT_QUESTIONS.md` §0). Nenhum item do §5 sai; cada um muda assim:
- **Item 1, D1 no pool, com filtros (PF-9):** o sorteio de identidade acontece antes do filtro e não depende dele. Um filtro que recusa o item não pode consumir nem pular sorteio (Diretor: "preserve RNG draw schedule"). O teste fixa a posição do fluxo com dois filtros diferentes sobre o mesmo abate. Base: no EXP-09-1, D1 já era invariante à política (0 diferenças de identidade).
- **Item 2, bloqueio coletivo (PF-6, PF-8):**
  - um sobrevivente com Stamina zero bloqueia Gold, XP e loot coletivos;
  - o **progresso de skill é individual** (PF-8): no mesmo abate bloqueado, um membro elegível continua treinando e o esgotado não treina. Leitura (I) da alternativa (c) da OD-16, pela regra anterior que nega "Hunt skill progress" ao próprio personagem com Stamina zero;
  - os testes de desbloqueio do §5a continuam.
- **Item 3, solo (PF-10):** o solo mantém as bolsas de hoje. Dois testes, como pede o Diretor ("preserve legacy behavior where new policy does not trigger and explicitly version/test intentional differences"):
  - **sem bloqueio disparado:** o resultado é **igual** ao solo de ouro atual, posição do fluxo incluída;
  - **com bloqueio disparado** (por exemplo Stamina → STOP_HUNT): a diferença é a esperada e fica fixada num golden **versionado**.
  - Se a recusa de início sem Stamina (PF-7) valer também no solo (leitura (I) a confirmar), o "solo sem bloqueio" exclui o caso de início com Stamina zero.
- **Item 4, partição com capacidade dinâmica (PF-3) — APROVADO pelo Diretor às 12:54** (id `cmsg_01XWsa6mSSiWGGnMLan9sMnX83idD5gZcU2g3yrxDmB819`: "RIP-0018: approve the additional dynamic capacity partition-invariance regression test. Dynamic carrying capacity must depend on the effective character level at the deterministic simulation point, not on database persistence boundaries. The Architect must resolve exact event ordering."): a partição k ∈ {1, 5, 30} dá o mesmo resultado numa corrida em que um membro **sobe de nível com o armazenamento no limite**. É o caso construído do EXP-10-3 (`evidence/EXP-10-3/dyncap-micro.tsv`): se a capacidade ler o Base Level **gravado no fim do avanço**, o caso muda com k; se ler o nível do XP acumulado na ordem do tick, não muda. A escolha da leitura é do Architect/Validar ("dynamic capacity event ordering"); o teste é obrigatório em qualquer escolha. No conteúdo, as 90 corridas do EXP-10-3 não mostraram diferença, então o teste precisa do caso construído.
- **Item 5, conservação, com wipe e transferência (PF-1, PF-5):**
  - num **wipe total**, o armazenamento coletivo é preservado: colocado = transferido;
  - depois da caçada, Gold e loot compartilhados vão ao armazenamento **da conta**; a transferência repetida (nova tentativa, avanço duplicado) acontece uma vez só, com ID de operação coletiva determinístico (Diretor: "deterministic idempotent collective operation IDs").
- **Item 6, capacidade depois da queda ou da saída (PF-2, PF-3, PF-4):**
  - a saída tira a contribuição como a morte, e **quem sai não leva parte** do armazenamento;
  - a contribuição que sai é a do nível atual do membro, não a do início;
  - a morte aplica as regras atuais às bolsas **individuais** do morto: sem Full Bless, perde a Gold Pouch e a Loot Pouch comum; com Full Bless, mantém (`MASTER_DEVELOPMENT_ROADMAP.md` §4); o armazenamento compartilhado não é tocado (02:11 e PF-4). Na party, pelas regras 3 e 7 de 01:14, as bolsas individuais do membro não recebem loot nem Gold da caçada; o teste precisa semear conteúdo nelas, ou registrar que a regra pode não ter efeito na party. O laboratório não decide qual.
- **Item 7, suprimentos:** sem mudança.

Os testes de configuração dos bloqueios (fotografia no início, motivo explícito do fim, recusa de início sem Stamina) são da RIP-0021, não desta.

## 12. Aceite (2026-12-04 15:53 UTC)
**R&D-11 APPROVED** (Diretor, registro `7416558359`, adotado pela mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXBX2RNG492PVVdf3DSg8vyv`): "Accept reported consolidated classification and roadmap sequence, based on supplied §§7–11 and reported independent HIGH READY, not independent reproduction or inspection of the complete report." É aceite de pesquisa, não autorização de implementação.

**Nota sobre a revisão do §11:** foi entregue no corpo da mensagem às 15:41–15:43, antes da Review HIGH do R&D-13. Essa Review (rodada 1) corrigiu duas coisas:
- a frase sobre o corpo (§0–§10 mais §6a/§6b);
- a atribuição de "+65% a +92%" na linha da RIP-0013 do §4 (+65% nos esgotos, +92% na sala aberta).

Nenhuma das duas muda classificação, status ou sequência.
