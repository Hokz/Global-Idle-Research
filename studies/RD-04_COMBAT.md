# R&D-04 — Combate e rotação de feitiços, com a validação da RIP-0012

**Autorização:** mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a` (2026-12-03 00:17 UTC): "Continue R&D-04 as authorized. Validate computational cost, regrouping and corridor behavior. No production modifications."

**Leitura do laboratório:** o R&D-04 tem duas partes.
- **Parte A** valida a forma da RIP-0012 que o PO decidiu: custo, reagrupar e corredor (EXP-04-1).
- **Parte B** é o tema do roteiro, combate e rotação de feitiços (EXP-04-2). Ela olha só a **seleção e a ordem** das ações; as fórmulas são `LOCKED` e ficam fora.

Nada foi escrito no GI. Snapshot `112a753f`.

**Revalidação contra o main `ea111dbd` (EXP-04-3, V).** A fatia 3d-β do R4 entrou no main às 00:11 UTC de 2026-12-03 (PR #141). Ela muda `hunt.ts`, `kit.ts`, `party-hunt.ts` e `party-targeting.ts`: a party passa a aceitar Healing Spell (SELF e ALLY) e Support Spell (Exeta Res). O movimento (`beat`, `followerStep`, `chaseStep`, `stepToward`) não muda. O motor do main dá **o mesmo sha** que o do snapshot:
- em 42 de 42 corridas de party dos mapas do EXP-04-1 (`evidence/EXP-04-3/equiv-041-main.json`);
- nos 4 perfis do cenário do D-4, 5 janelas cada (`revalidate.json`);
- em 128 de 128 corridas do EXP-04-2 com o motor do laboratório, reserva desligada e ligada, solo e party sem cura (`revalidate.json`), e em 48 de 48 do motor base (`equiv-042-main.json`).

**Política C sobre o motor do main (`revalidate-c.json`):** C e C-lim64 dão o mesmo sha no motor do main e no do snapshot em 126 de 126 corridas (7 mapas, party 2–4, 3 sementes) e nos 4 perfis do cenário do D-4 (8 de 8).

Portanto os **resultados** das Partes A e B valem no main (V). O **custo** não foi medido no main; como o caminho executado é o mesmo (o S5 novo só roda com cura ou suporte ligados, e os cenários de custo não os ligam), é INFERÊNCIA que ele não muda. A única afirmação que caiu é "a party recusa a cura": a Parte B agora mede também a party com cura (§B.4).

Rótulos: **V** = verificado (medido ou lido, com evidência); **I** = inferência; **H** = hipótese.

---

## Parte A — EXP-04-1: a forma da RIP-0012 decidida pelo PO

### A.1 O que foi medido
A forma decidida pelo PO:
- opção C, ENGAGE_IF_IDLE + HOLD_WHEN_ENGAGED;
- raio de 4 tiles, Chebyshev;
- destino: a criatura alcançável mais próxima, pela ordem determinística do planejador.

No laboratório, essa forma é o `P1d4+P2` do EXP-03-1: uma busca com as metas de todas as criaturas a Chebyshev ≤ 4. Aqui ela se chama **C**.

Variantes de custo novas (`experiments/EXP-04-1/make.py`):
- **`C-limN`**: a busca do seguidor ocioso expande no máximo N nós. O GI usa 4096 em toda busca.
- **`p1audit`**: roda também a busca de 4096, sem efeito, e conta quantas decisões o limite muda.

Mapas:
- os do EXP-03-1: esgotos autorados, sala aberta, `corridor1` e `corridor2`. Os dois corredores têm a entrada num beco, com a trava de assento da RIP-0011;
- **três novos, sem trava** (V: o líder sai da antessala em todas as corridas):
  - `hall1`: antessala 5×5, corredor de 1 tile, sala final;
  - `hall2`: o mesmo, com corredor de 2 tiles;
  - `bend1`: corredor de 1 tile em L.
  - Nos três, as salas 1 e 2 são finitas, e a sala 3, sem fim, fica de volta na antessala. A party atravessa o corredor nos dois sentidos.

Outros parâmetros:
- party de 2, 3 e 4; níveis 8 e 20; 10 sementes; 300 ticks;
- custo no cenário do portão D-4 (EXP-02-2, com kit) nos 4 perfis de rato e 5 offsets, com o motor do laboratório e com o `heap-module` (RIP-0003).

**Determinismo (V):**
- motor do laboratório com as flags desligadas = motor base em 42 de 42 casos (`equiv.json`);
- partição k=1 = k=25 = k=300 com C e com C-lim64 em 84 de 84 casos.

### A.2 Custo
**Por janela** (`cost.jsonl`; p50 de 15 repetições, janela de 90 ticks, × P0 do motor base):

| Perfil | Offset 0 (pico do laboratório) | Offsets 90–360 |
|---|---|---|
| `authored` | C 8,2×; C com heap 4,5× | C 0,9–1,4×; com heap 0,8–1,1× |
| `worst` | C 1,5×; com heap 0,7× | C 0,8–1,8×; com heap 0,7–1,3× |
| `ct1000` | C 3,6×; com heap 1,7× | C 0,9–2,2×; com heap 0,8–1,7× |
| `ct1000c100` | C 3,6×; com heap 1,9× | C 1,2–1,6×; com heap 0,9–1,2× |

**Corrida inteira:** ver §A.2.1.

**Onde o tempo vai** (perfil `--cpu-prof`, `authored` e `ct1000` no offset 0; arquivos `C-*.txt`, `P0-*.txt`, `Clim128-*.txt`):
- no P0, o `stepToward` tem 56–65% do tempo próprio; as criaturas pesam 38–47% inclusivo e a perseguição do líder 4%;
- no C, o `stepToward` sobe para 83%, e o custo extra muda de lugar conforme o perfil:
  - **`ct1000`:** a busca do seguidor ocioso (`__chaseAny`) pesa 72% inclusivo; a perseguição do líder fica em 2% (6% no P0);
  - **`authored`:** a busca do ocioso pesa 39%, e **a perseguição do líder (`chaseStep`) sobe de 4% para 24%** (30% com o limite de 128);
- **INFERÊNCIA:** com os seguidores segurando posição em volta das criaturas, as metas do líder ficam ocupadas, e a busca dele, uma criatura por vez em ordem de índice, falha mais vezes até o teto de 4096.

**Limite de nós (V):**
- **Nenhum limite de 128 ou mais muda uma decisão:** 0 divergências em 11 cenários (7 mapas, 20 corridas cada, e o cenário do D-4 nos 4 perfis; `audit.json`).
- Com 64, as divergências vão de 0 a 0,11%; com 32, de 0 a 1,69%.
- O efeito do limite depende do perfil:
  - **`ct1000@0`**, onde a busca do ocioso domina: C 168 ms, C-lim128 108 ms, C-lim64 79 ms (motor do laboratório sem heap);
  - **`authored@0`**: a busca do ocioso cai de 39% para 25% inclusivo, mas o total fica igual (2.311 contra 2.379 ms em 8 janelas); o custo passa para a perseguição do líder.
- Numa janela isolada, o efeito do limite é instável: uma divergência muda a trajetória, e o custo de uma janela depende muito da trajetória. Por isso a corrida inteira (§A.2.1).

### A.2.1 Corrida inteira (`cost2-summary.tsv`, `cost3-summary.tsv`)
Cada corrida tem 5 janelas consecutivas de 90 ticks (0 a 450), com 3 sementes e mediana de 5 repetições por janela. Cada configuração foi medida em **3 processos separados**: o `cost2` e as duas rodadas completas do `cost3` (a segunda com a ordem das políticas invertida). O `cost3.sh` prevê 5 rodadas; foi interrompido na rodada 3, e só as 64 linhas das 2 completas foram usadas. A tabela dá a média das 3 amostras contra a média do P0 do motor do laboratório sem heap: o tempo total e, entre parênteses, a pior janela.

| Perfil | C | C com heap | C-lim64 com heap | C-lim128 com heap | P0 com heap |
|---|---|---|---|---|---|
| `authored` | 3,5× (7,0×) | 1,9× (3,7×) | 1,6× (3,1×) | 1,7× (3,1×) | 0,8× (0,6×) |
| `worst` | 1,7× (2,0×) | 1,1× (1,0×) | 0,9× (0,8×) | 1,1× (1,2×) | 0,7× (0,6×) |
| `ct1000` | 3,0× (7,0×) | 1,7× (3,3×) | 1,1× (1,3×) | 1,2× (1,8×) | 0,8× (0,7×) |
| `ct1000c100` | 2,3× (3,0×) | 1,3× (1,6×) | 1,0× (1,1×) | 1,1× (1,3×) | 0,7× (0,6×) |

- **Ruído (V):** entre processos, o total da mesma configuração varia de 2% a 58% ((máx − mín) / média; a maioria entre 6% e 33%). **Diferenças menores que cerca de 30% entre duas configurações não são resolvidas por esta medida.**
- **V:**
  - o C sozinho custa 1,7–3,5× o P0 na corrida inteira, e a pior janela fica em 2,0–7,0×;
  - com o heap, 1,1–1,9× no total e 1,0–3,7× na pior janela;
  - com o heap e um teto de 64 ou 128 nós, 0,9–1,7× no total e 0,8–3,1× na pior janela.
- **V:** com teto de 128, nenhuma decisão muda nestes cenários (`audit.json`), e a trajetória é a mesma do C nas 3 sementes e nos 4 perfis, com heap (12 de 12, `lim128-traj.json`). A diferença entre C e C-lim128 é só busca a menos. **Com heap**, ela aparece acima do ruído onde a busca do ocioso domina (`ct1000`: 1,7× → 1,2×) e fica dentro do ruído nos outros perfis; sem heap, o teto de 128 economiza acima do ruído também no `ct1000c100`.
- **V, com heap:** entre os tetos de 64 e 128, nenhuma diferença sai do ruído. Sem heap, o de 64 sai mais barato no `worst` e no `ct1000`. O de 128 é exato nestes cenários; o de 64 não (até 0,11% das decisões).
- **V:** a pior janela de todas é o pico do `authored` no offset 0. Com o heap, nenhuma combinação medida fica abaixo de 2,7× o P0 em nenhuma amostra (2,7–3,7× por amostra, contra a média do P0); sem heap, 4,7–7,9×, e a pior janela do `ct1000` sem heap (até 629 ms, 7,0× em média) empata com a do `authored`.

### A.3 Reagrupar
Duas medidas, com gatilhos diferentes.

**(a) Depois de cada sala finita limpa** (`regroup.json`): o relógio parte do evento `room-cleared` de uma sala finita e para quando a formação de trilha volta, isto é, cada seguidor a Chebyshev ≤ 1 do predecessor. "Não voltou" = a próxima sala finita foi limpa, ou a corrida acabou, antes de a formação voltar (caso censurado).

| Mapa | Party | P0: mediana / p90 / máx (não voltou) | C: mediana / p90 / máx (não voltou) | C: maior distância ao predecessor |
|---|---|---|---|---|
| `hall1` | 2 / 3 / 4 | 0/0/0 (0) nas três | 0/0/0 (0); 1/2/4 (0); 4/5/6 (12 de 40) | 0 / 3 / 4 |
| `hall2` | 2 / 3 / 4 | 0/0/0 (0) nas três | 0/0/1 (0); 0/8/9 (0); 0/9/9 (0) | 2 / 4 / 4 |
| `bend1` | 2 / 3 / 4 | 0/0/0 ou 0/0/1 (0) | 0/1/1 (0); 1/2/4 (0); 2/8/10 (9 de 40) | 2 / 2 / 4 |
| esgotos | 2 / 3 / 4 | 0/0/0 a 0/0/4 (0) | 0/1/4 (0); 1/4/11 (5 de 180); 1/7/62 (53 de 180) | 4 / 5 / 6 |

- **V:** com C, a formação volta em mediana de 0 a 4 ticks e p90 de 0 a 9 ticks. Entre os casos que voltam, o máximo é 11 ticks com party ≤ 3 e 62 com party 4 (esgotos).
- **V:** a formação não volta antes da próxima sala em até 30% das limpezas com party 4 (0 no `hall2`, 23% no `bend1`, 29–30% no `hall1` e nos esgotos) e em 0–3% com party 3 (5 de 180 nos esgotos).
- **I:** nesses casos censurados o seguidor engaja a sala seguinte antes de fechar a formação. O laboratório não registrou o motivo caso a caso.
- Com o P0, a formação volta em no máximo 4 ticks, sem caso censurado.

**(b) Em todo tick "fora de combate"** (`metrics-summary.tsv`, colunas `oocFormed%` e `maxGapOoc`): um tick conta quando nenhum seguidor está a Chebyshev ≤ 4 de uma criatura viva. Isso inclui as salas sem fim, onde criaturas reaparecem logo.

| Party | P0: ticks com a formação fechada | C: ticks com a formação fechada | Maior distância ao predecessor, P0 → C |
|---|---|---|---|
| 2 | 68–86% | 51–86% | ≤ 2 → ≤ 5 |
| 3 | 67–87% | 33–53% | ≤ 3 → ≤ 6 |
| 4 | 63–86% | **13–18%** | ≤ 3 → **≤ 8** (esgotos), 7 (sala aberta) |

(Mapas `hall1`, `hall2`, `bend1`, esgotos e sala aberta; nos dois becos a trava domina.)

- **V:** com C e party 4, a formação fica fechada em só 13–18% dos ticks fora de combate, contra 63–86% no P0. A maior distância a um predecessor nesses ticks chega a 8 tiles.
- **I:** boa parte desses ticks é a transição na sala sem fim, em que uma criatura nova aparece a mais de 4 tiles e a formação ainda não fechou. O laboratório não separou esses ticks.

**O que isso diz sobre "preserve trail fallback and regrouping outside combat" (PO):**
- **V:** fora de combate o seguidor volta para a trilha (o `followerStep` de hoje; o C só age com criatura a ≤ 4). Ninguém se perde: a distância máxima medida é 8 tiles.
- **V:** mas, com party 4, a formação raramente chega a fechar, porque a próxima luta começa antes.
- **Proposta de critério para a RIP-0012 (I, a partir de (a) e (b)):**
  - depois de uma sala finita limpa, com party ≤ 3, a formação volta em N ≈ 12 ticks (240 beats; máximo medido 11) **ou** um seguidor engaja uma criatura nova a ≤ 4 antes disso;
  - com party 4, só a segunda parte vale na prática, e o critério útil é um teto de distância: nenhum seguidor a mais de 8 tiles do predecessor fora de combate. É o máximo de 20 corridas por mapa, sem margem: como teste no GI tende a ser frágil, e o valor final é do desenho;
  - o "ou engaja" não foi medido caso a caso; o teste do GI deve medi-lo.

### A.4 Corredor (`metrics-summary.tsv`; média de 20 corridas por linha)
| Mapa | Party | Mortes P0 → C | Seguidores ociosos | Ocioso parado com criatura a ≤ 4 | Maior trecho sem golpe (ticks) |
|---|---|---|---|---|---|
| `hall1` (1 tile) | 2 / 3 / 4 | 98→108 / 108→146 / 119→178 | 40→27 / 65→37 / 73→44% | 32→18 / 56→23 / 61→24% | 12→12 / 12→12 / 12→14 |
| `hall2` (2 tiles) | 2 / 3 / 4 | 91→112 / 104→153 / 111→184 | 51→23 / 69→34 / 76→41% | 45→16 / 60→21 / 65→22% | 7 nos dois |
| `bend1` (1 tile, em L) | 2 / 3 / 4 | 95→106 / 107→141 / 120→179 | 40→30 / 65→40 / 72→43% | 32→23 / 56→27 / 60→25% | 11→11 / 11→13 / 12→15 |
| `corridor1` (beco, trava) | 2–4 | 8→8–9 | 91–96% nos dois | 8–11→0% | 32–34→30–32 |
| `corridor2` (beco; trava com 4) | 2 / 3 / 4 | 57→110 / 59→135 / 16→112 | 94→15 / 94→40 / 92→60% | 83→3 / 84→26 / 10→27% | 18 / 17 / 34→31 |

- **V:**
  - nos corredores sem trava, C dá +10% a +65% de mortes;
  - reduz em 28% a 66% o tempo em que um seguidor ocioso fica parado com criatura perto (metade ou mais com party 3–4);
  - leva a party à sala 3 de 4 a 15 ticks antes.
- **V:** nenhuma trava nova. O maior trecho sem golpe sobe no máximo 3 ticks, no corredor de 1 tile com party 3–4. Nenhum ator caiu em 2.100 corridas.
- **V:** no beco do `corridor1`, C não muda nada; a trava de assento domina (RIP-0011).
- **V:** os tetos de busca dão o mesmo resultado de jogo que o C quase sempre. Comparando o sha corrida a corrida nos 7 mapas: C-lim128 é igual ao C em 420 de 420; C-lim64 diverge em 1 de 60 nos esgotos; C-lim32 diverge em 5 de 60 no `hall1` e 39 de 60 nos esgotos. As médias da tabela não mudam de forma visível.

### A.5 O que isso diz ao Diretor (desenho de custo)
1. A forma decidida pelo PO **não cria trava nem seguidor perdido** (distância máxima ao predecessor fora de combate: 8 tiles) e mantém o ganho de jogo nos corredores. Com party 4 a formação raramente fecha entre as lutas (§A.3). O custo é o problema que sobra.
2. O custo extra vem de **dois lugares**, em proporção que muda com o perfil: a busca do seguidor ocioso e a perseguição do líder, que passa a falhar mais. Limitar só a busca do ocioso ajuda quando ela domina (`ct1000`), mas não basta em todos os perfis.
3. **Medido:**
   - o heap (RIP-0003, exato) corta o custo do C mais ou menos à metade: de 1,7–3,5× para 1,1–1,9× do P0 na corrida inteira (média de 3 processos; ruído de até ~30%);
   - o limite de nós na busca do ocioso: com 128 ou mais, nenhuma decisão muda; com 64, até 0,11% das decisões mudam. Com o heap e o teto de 128, o total fica em 1,1–1,7× do P0; o teto de 64 não sai do ruído contra o de 128. **Recomendação: 128, que é exato nestes cenários**;
   - o pico do `authored` (offset 0) continua em 2,7–3,7× do P0 em qualquer combinação medida com heap.
4. **Não medido:**
   - limitar também a busca do líder, ou buscar todas as metas dele de uma vez (como o `__chaseAny`). Isso muda o comportamento do líder, que o solo compartilha (`chaseStep`), e é decisão do Diretor;
   - memória de falha entre beats (RIP-0005 (ii), adiada pelo Diretor);
   - reavaliar o seguidor ocioso só no tick, não a cada beat.
5. Só o harness do D-4 do GI, no offset 90 e no pico, diz se passa.
6. **O pico importa, não só o offset 90.** O teste (ii) do D-4 mede o maior p95 de 90 ticks nos offsets 0–360 (≤ 500 ms). O re-measure da 3d-β (harness reconstruído, outro kit) dá o pico no **offset 0**: 172,7 ms no `authored`, 189,3 ms no `worst`, 176,6 ms no `change1000`; e 101,3 ms no offset 90 do `change1000` (`PHASE_4_R4_SLICE3DB_IMPLEMENTATION_NOTES.md` §10 em `ea111dbd`). **INFERÊNCIA, por perfil** (razão da pior janela do C com heap no offset 0, `cost.jsonl`, aplicada ao pico da 3d-β):
   - `authored`: 172,7 × 4,5 ≈ 770 ms, **acima** de 500 ms (com a média de 3 processos da corrida inteira, 3,7×: ≈ 630 ms, ainda acima);
   - `worst`: 189,3 × 0,7 ≈ 140 ms, abaixo;
   - `change1000` (a variante que o Validar D-4 quer tornar vinculante): 176,6 × 1,7 ≈ 300 ms, abaixo; com o teto de 64, perto de 1×.
   - Os harnesses e kits diferem; a razão não é transferível com segurança. O risco está no perfil autorado, no offset 0.

---

## Parte B — Combate e rotação de feitiços

### B.1 O que o GI faz hoje (V, snapshot)
**Os slots e a ordem:**
- Um slot por tipo: Health Potion, Healing Spell, Mana Potion, Support Spell e Attack Spell (`PHASE_4_SPEC.md` §12.1–12.3, :1677-1743).
- Ordem por ator e por tick: regeneração, Health Potion, Healing Spell, Mana Potion, Support Spell, Attack Spell (`hunt.ts` `actionSlots` :1666-1683). "Survival first": PO-Q7 = A (§12.3).
- As duas poções dividem um cooldown de 1000 ms. Os feitiços têm o próprio cooldown e o do grupo, importados (`kit.ts` `spellReady`/`afterCast` :401-447).
- Não há rotação: o Attack Spell é **um** feitiço configurado. No conteúdo:
  - Energy Strike e Ice Strike (druida e feiticeiro, 20 de mana, 2 s);
  - Swift Jab (monge, 3 de mana).
  - Cavaleiro e paladino não têm feitiço de ataque.

**Quando cada slot dispara:**
- **Attack Spell:**
  - lança se estiver pronto, se a mana pagar e se o alvo da política estiver no alcance (`castable` :1350-1352; `castAttack` :1438-1450);
  - **não olha limiar:** o slot tem `thresholdPercent` (1–99, P4-M3), mas para o ataque a regra é só "alvo no alcance" (§12.3);
  - o alvo é o da política de alvo, que só enxerga criaturas adjacentes, então o alcance 3 dos strikes não é usado. É a leitura 1 do R2: ataque à distância é não-objetivo (notas do R2 :489-491).
- **Healing Spell:** o ator, ou o aliado com menor % de vida abaixo do limiar (`lowestHealthAlly`, `kit.ts` :449).
- **Na party:** até a fatia 3d-α o núcleo recusava Healing e Support Spell. **Desde a 3d-β (main `ea111dbd`)** a party aceita os dois: SELF cura só o próprio ator; ALLY (`heal-friend`, druida) cura o aliado ativo com menor %, nunca o lançador (notas da 3d-β, D12/F2). A ordem S5 por ator é a do §12.3. Ainda não há partida de party (T8 HOLD, `PARTY_START_UNAVAILABLE`).

### B.2 Referências (paráfrase; nada copiado)
| Fonte | O que faz | Onde |
|---|---|---|
| Canary S7 `f6b81a85` | Um feitiço é recusado se o cooldown dele, o do grupo ou o do grupo secundário estiver ativo. O feitiço de alvo usa a criatura atacada e exige alcance e linha de visão (`canThrowSpell`). Não há regra de reserva de mana: é escolha do jogador | `src/creatures/combat/spells.cpp` :510, :830-854, :1186-1196, :1270-1281; `data/scripts/spells/attack/energy_strike.lua` :28-33 (alcance 3, `blockWalls`) |
| vBot 4.8 (S8, no OTClientV8 `aacfe3f`, MIT) | AttackBot e HealBot são laços separados de 100 ms. O ataque percorre uma lista em ordem e usa a **primeira** entrada habilitada que tenha **mana % ≥ o mínimo da entrada**, possa ser lançada e tenha o alvo **na janela de vida mín–máx** (e, em área, o número de criaturas). Não lança com o cooldown do grupo de ataque ativo | `vBot/AttackBot.lua` :1137-1139, :1199-1205, :1214-1232; `vBot/HealBot.lua` :546-583 |
| nExBot S1 `19632d41` (só conceito) | Piso de mana **absoluta** mínima para feitiço de ataque (`minMana`). Faz o contrário de evitar excesso: usa feitiço para **finalizar** alvo abaixo de 20% de vida | `core/bot_core/attack_system.lua` :312-315 (feitiço único; :224-228 é o de área), :547-562 |

### B.3 EXP-04-2 — método
O motor do laboratório (`experiments/EXP-04-2/make.py`) acrescenta ao `castAttack`:
- **reserva:** o Attack Spell só é lançado se a mana **depois** do lançamento ficar ≥ um piso. `Rheal` = o custo do Healing Spell; `R30` e `R50` = 30% e 50% da mana máxima; `R0` = o GI de hoje.
- **auditoria**, sem efeito: o dano e o excesso (dano além da vida restante do alvo) do golpe e do feitiço.

O cenário:
- feitiços, vocações e poção vêm do conteúdo autorado: Light Healing com limiar de 50%, Energy Strike, Ice Strike ou Swift Jab, Mana Potion (75–125) com limiar de 30%, 20 poções de mana e 10 de vida;
- o perfil é o do fixture (clava 30, armadura 4), com a vida e a mana da vocação; nível mágico inicial;
- **solo** (`simulateHunt`, R2): feiticeiro, druida e monge, níveis 15 e 20, 10 sementes, 600 ticks;
- **party** (`simulatePartyHunt`, 3d-α): feiticeiro e druida, ou feiticeiro, druida, monge e feiticeiro; nível 20; 300 ticks; só ataque e poção de mana; rato autorado e ×3 (sem ×2);
- criaturas: rato autorado e ratos **sintéticos** com dano ×2 e ×3.

**Determinismo (V, `equiv.json`):**
- flags desligadas = motor base em 48 de 48 casos (solo e party);
- a reserva ligada diverge em 48 de 48 (controle negativo);
- partição k=1 = k=50 com a reserva ligada em 48 de 48.

**EXP-04-3 (party com cura, motor do main):** o harness é o do EXP-04-2 com um parâmetro `heal` na party (`experiments/EXP-04-3/harness.ts`). `equiv.json`:
- com `heal` desligado, o mesmo sha do harness do EXP-04-2 em 48 de 48;
- com `heal` ligado, a corrida muda em 24 de 48. As outras 24 são do rato autorado em 150 ticks, em que ninguém chega a 50% de vida e a cura nunca dispara;
- partição k=1 = k=50 em 48 de 48, com cura ligada em todas e reserva (R30) em 24. A cura só dispara no ×3, então só 12 das 48 exercitam cura **e** reserva juntas.

### B.4 Resultados (V no modelo; `solo-summary.tsv`, `metrics-summary.tsv`)
**Solo, feiticeiro** (o druida dá as mesmas mortes dentro de ±2%; poções e tempo em perigo variam mais, por exemplo R30 nível 15: 70,6 contra 85,1 ticks):

| Nível / rato | Política | Mortes | Morreu | Ticks vivo | Ticks em perigo sem mana para curar | Poções de vida | Vida mínima |
|---|---|---|---|---|---|---|---|
| 20 / autorado | R0 (GI) | 199,8 | 0/10 | 600 | 250 | 2,8 | 25% |
| | R30 | 188,9 (−5%) | 0/10 | 600 | 20 | 0,1 | 43% |
| | R50 | 146,5 (−27%) | 0/10 | 600 | 0 | 0 | 50% |
| 20 / ×2 | R0 (GI) | 145,9 | **10/10** | 442 | 176 | 10 | 0 |
| | R30 | 153,8 | 10/10 | 503 | 198 | 10 | 0 |
| | R50 | 147,4 | **0/10** | 600 | 132 | 8,1 | 25% |
| 15 / ×2 | R0 → R50 | 130 → 136 | 10/10 nos dois | 424 → 551 | 165 → 163 | 10 | 0 |
| 15 e 20 / ×3 | todas | −1% a −15% com reserva | 10/10 em todas | −1% a +22% | — | 10 | 0 |

- "Em perigo sem mana para curar": vida ≤ 50% e mana menor que o custo do Light Healing.
- No rato autorado, com R0 as 20 poções de mana acabam por volta do tick 260–275. Com R30, por volta do tick 417–443.

**Solo, monge:**
- o Swift Jab custa 3 de mana, então a reserva só tira mortes no rato autorado (−3% a −14%);
- no ×2, nível 20: R0 morre 3 de 10; R30 e R50, 0 de 10 (−4% e −10% de mortes).

**Party sem cura (EXP-04-2, como na 3d-α; 300 ticks):**
- a reserva só tira dano: −26% a −33% de mortes;
- com piso ≥ 30% a mana nunca chega ao limiar da Mana Potion (30%), então nenhuma poção é bebida.

**Party com cura própria (EXP-04-3, motor do main `ea111dbd`, `evidence/EXP-04-3/metrics-summary.tsv`):** cada membro com Light Healing (SELF, limiar 50%), Mana Potion a 30% e o seu Attack Spell; nível 20; 10 sementes; 600 ticks. SD = feiticeiro e druida; SDMS = feiticeiro, druida, monge e feiticeiro.

| Party / rato | Política | Mortes | Corridas com alguém caído | Party inteira caída | Ator-ticks em perigo sem mana para curar |
|---|---|---|---|---|---|
| SD / autorado | R0 (GI) → R30 → R50 | 335,9 → 284,3 (−15%) → 255,9 (−24%) | 0 em todas | 0 | 182,7 → 0 → 0 |
| SD / ×2 | R0 → R30 → R50 | 324,7 → 300,8 (−7%) → 248,7 (−23%) | 0 em todas | 0 | 265,4 → 176,1 → 0 |
| SD / ×3 | R0 → R30 → R50 | 290,6 → 296,0 (+2%) → 245,9 (−15%) | **10/10** → 8/10 → **0/10** | 1/10 → 0 → 0 | 262,4 → 227,3 → 96,6 |
| SDMS / autorado | R0 → R30 → R50 | 422,5 → 356,6 (−16%) → 316,2 (−25%) | 0 em todas | 0 | 102,5 → 0 → 0 |
| SDMS / ×2 | R0 → R30 → R50 | 400,3 → 380,6 (−5%) → 307,6 (−23%) | 0 em todas | 0 | 200,4 → 34,5 → 0 |
| SDMS / ×3 | R0 → R30 → R50 | 394,6 → 366,8 (−7%) → 315,3 (−20%) | **6/10** → 1/10 → **0/10** | 0 | 207,5 → 158,9 → 47,8 |

- `Rheal` (piso = o custo do Light Healing) fica a ±2% de R0 em mortes, com quedas quase iguais (SD ×3 10/10; SDMS ×3 5/10); corta o tempo em perigo só no rato autorado (−54% a −68%).
- **Comparação com a party sem cura (R0, 600 ticks):** no ×2, SD sem cura tem alguém caído em 10 de 10 corridas; com cura, 0 de 10. No ×3, SD sem cura cai inteira em 10 de 10 (fim por volta do tick 486); com cura, 1 de 10.
- Com cura, a party mata de −5% a +1% em relação a sem cura no rato autorado e no ×2. INFERÊNCIA: parte da mana vai para a cura.

**Excesso de dano (V):**
- contra o rato de 20 de vida, **25–36% do dano dos strikes** e 19–29% do golpe passam da vida que o alvo tinha;
- no Swift Jab, 8–12%;
- com um só tipo de criatura, não há como avaliar uma regra de excesso.

### B.5 Achados
1. **V (GI):** o Attack Spell gasta a mana até zero e consome as poções de mana. Depois disso, a cura fica sem mana. No rato autorado, o feiticeiro e o druida passam ~40% dos ticks (cerca de 250 de 600) com vida ≤ 50% sem mana para o Light Healing.
   - **Exposição hoje (V, snapshot):** nenhuma em jogo. O único mapa de Hunt, os esgotos, fica em Rookgaard, que só admite Character sem vocação (`packages/domain/src/contexts/content/regions.ts` :26-35, `regionAdmits`); nenhuma região com vocação tem Hunt no conteúdo. O comportamento é do motor e aparece no primeiro conteúdo de Hunt com vocação.
2. **V (modelo):** um piso de mana no Attack Spell troca dano por segurança:
   - R30: −4% a −6% de mortes, −66% a −92% do tempo em perigo, −76% a −96% de poções de vida;
   - R50: elimina esse tempo, a −23% a −27% de mortes;
   - na pressão intermediária (×2, nível 20), R50 muda de 10 de 10 mortes para 0 de 10, com as mesmas mortes de rato.
   - É o "mana % mínima" por entrada do vBot e o `minMana` do nExBot.
   - O slot já tem um `thresholdPercent` que o ataque não usa. Usá-lo como piso é **decisão de produto** (semântica do slot, §12.3 / SD-10; o PO-Q7 é a ordem, que não muda).
3. **V (GI):** a ordem do §12.3, com sobrevivência primeiro, é coerente com a separação de cura e ataque nas referências e com os grupos de cooldown importados do Canary. KEEP.
4. **V (modelo, motor do main):** na party **com** cura (3d-β), a reserva repete o padrão do solo: R30 custa −5% a −16% de mortes (e +2% no SD ×3) e reduz as corridas com alguém caído no ×3 de 10/10 para 8/10 (SD) e de 6/10 para 1/10 (SDMS); R50 zera as quedas a −15% a −25% de mortes. Sem cura, a reserva só custa dano (−26% a −33%). A pergunta vale para solo e party; o valor é do PO.
5. **V:** o excesso de dano dos strikes é de 25–36% contra o rato. Uma regra de excesso (como a janela de vida do vBot) só pode ser avaliada com mais criaturas. REQUIRES_EXPERIMENT.
6. **V (GI):** os strikes têm alcance 3, mas o alvo da política é sempre adjacente, então alcance e linha de visão não entram. Fica coberto pela leitura 1 do R2 e pela RIP-0006 (`DEFERRED`). Nada a propor.

---

## Limites
- **Parte A:**
  - mapas sintéticos e esgotos autorados; só ratos; cavaleiros do fixture sem kit (com kit só no custo);
  - o custo absoluto do laboratório fica abaixo do GI: 10–40× contra os números da 3d-α (EXP-02-2) e cerca de 4–8× contra o re-measure da 3d-β (172,7 ms no offset 0 do `authored` contra 35–44 ms no laboratório; 101,3 ms no offset 90 do `change1000` contra cerca de 12 ms). Harness, máquina e kit diferem; só o harness do D-4 do GI decide;
  - a medida do reagrupar usa ticks de 1 s, não beats.
- **Parte B:**
  - o perfil é o do fixture (clava 30, armadura 4), não uma build real de mago; o nível mágico é o inicial (0), então o dano mágico fica abaixo do real;
  - os ratos ×2 e ×3 são sintéticos, para criar pressão;
  - a reserva "depois do lançamento" difere da regra do vBot ("mana atual ≥ X%") em um custo de feitiço;
  - na party, só Light Healing (SELF); `heal-friend` (ALLY, druida) e Exeta Res não foram medidos com a reserva.
- Ganho no GI é HIPÓTESE até medido lá.
