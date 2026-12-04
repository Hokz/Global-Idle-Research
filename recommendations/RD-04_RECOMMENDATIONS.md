# R&D-04 — Recomendações (combate, rotação de feitiços e a validação da RIP-0012)

São propostas ao Diretor e ao PO, **nunca** PR.

**Evidência:** `studies/RD-04_COMBAT.md`, `experiments/EXP-04-1/` a `EXP-04-3/`, `evidence/EXP-04-1/` a `EXP-04-3/` (hashes em `HASHES.txt` de cada pasta).

**Avisos:**
- Os números vêm de um modelo de laboratório sobre o motor real do snapshot `112a753f`, revalidado contra o main `ea111dbd` (a fatia 3d-β não muda os resultados; EXP-04-3). A party com cura usa o motor do main. Só ratos (autorado e sintéticos ×2/×3), mapas sintéticos e os esgotos.
- O custo absoluto do laboratório fica abaixo do GI (cerca de 4–8× contra o re-measure da 3d-β; 10–40× contra o da 3d-α). Só o harness do D-4 do GI decide se passa.
- Nenhuma recomendação autoriza mudança no GI.

| ID | Recomendação | Classe | Prioridade | Confiança | Complexidade | Risco | Evidência / necessidade (AGENTS.md §12) |
|---|---|---|---|---|---|---|---|
| R-04-1 | **Desenho de custo da RIP-0012 (forma decidida pelo PO), ao Diretor.** Ponto de partida medido: o `heap-module` (RIP-0003, exato) **mais** um teto de **128 nós** na busca do seguidor ocioso. Com 128, nenhuma decisão mudou nos 11 cenários (exato nas amostras); 64 não sai do ruído contra 128 e muda até 0,11% das decisões. Falta desenhar o custo que sobra na perseguição do líder (`chaseStep`, compartilhado com o solo), que passa a falhar mais quando os seguidores seguram posição. Aceite: o portão D-4 no harness do GI, nos offsets 0–360. | IMPROVE | P1 | MÉDIA (laboratório) | M | ALTO | Corrida inteira, média de 3 processos, × P0: C 1,7–3,5×; C com heap 1,1–1,9×; C com heap e teto de 128 1,1–1,7×. Ruído entre processos de até ~30%. O pico do `authored` no offset 0 fica em 2,7–3,7× com heap (4,7–7,9× sem heap). Perfil: no `authored` a perseguição do líder sobe de 4% para 24% inclusivo. O teste (ii) do D-4 mede o maior p95 nos offsets 0–360, e o pico do GI no re-measure da 3d-β é no offset 0 (172,7 ms no `authored`); INFERÊNCIA, por perfil: com as razões do laboratório, o offset 0 passaria de 500 ms no `authored` (≈ 770 ms), mas não no `worst` (≈ 140 ms) nem no `change1000` (≈ 300 ms). |
| R-04-2 | **Critério de reagrupar da RIP-0012 (campo 16)**, a partir do que foi medido: depois de uma sala finita limpa, com party ≤ 3, a formação volta em **N ≈ 12 ticks** (máximo medido 11) **ou** um seguidor engaja uma criatura nova a ≤ 4 antes disso. Com party 4, a formação raramente fecha entre as lutas; o critério útil é um teto: nenhum seguidor a mais de **8 tiles** do predecessor fora de combate (máximo medido). O "ou engaja" não foi medido caso a caso; o teste do GI deve medi-lo. O N e o teto finais são do desenho. | IMPROVE | P1 | MÉDIA | S | BAIXO | Depois de sala finita limpa: mediana 0–4 ticks, p90 0–9; não fecha antes da próxima sala em até 30% das limpezas com party 4 e 0–3% com party 3. Fora de combate (todo tick): formação fechada em 13–18% dos ticks com party 4 (P0 63–86%); distância máxima 8 tiles (P0 3). |
| R-04-3 | **Corredor:** a forma decidida não cria trava nova nos corredores medidos. **A RIP-0011 continua necessária:** no beco (`corridor1`) C não muda nada. | KEEP (confirma RIP-0011) | P1 | ALTA (modelo) | — | — | Sem trava: +10% a +65% de mortes; o ocioso parado com criatura perto cai 28–66%; o maior trecho sem golpe sobe no máximo 3 ticks; 0 caídos em 2.100 corridas. `corridor1`: 8 → 8–9 mortes. |
| R-04-4 | **Piso de mana no Attack Spell** (o Attack Spell só lança se a mana depois do lançamento ficar ≥ um piso). Semântica do slot: decisão de produto (§12.3 / SD-10). RIP-0014. | PRODUCT_DECISION_REQUIRED | P2 | ALTA (modelo) | S | MÉDIO | No rato autorado, o feiticeiro e o druida passam hoje ~40% dos ticks com vida ≤ 50% sem mana para curar. R30: −4% a −6% de mortes, −66% a −92% desse tempo. R50: elimina esse tempo, a −23% a −27%; no ×2 nível 20, de 10/10 mortes para 0/10. Party com cura própria (3d-β): R30 −5% a −16%, R50 zera as quedas no ×3 a −15% a −25%. Exposição em jogo hoje: nenhuma (só Rookgaard, sem vocação, tem Hunt; party sem partida, T8 HOLD). |
| R-04-5 | **Manter a ordem dos slots do §12.3** ("survival first"). | KEEP | P3 | ALTA | — | — | Coerente com a separação cura × ataque do vBot e com os grupos de cooldown do Canary. |
| R-04-6 | **Regra contra excesso de dano** (janela de vida do alvo, como no vBot): medir de novo com criaturas de vida variada. | REQUIRES_EXPERIMENT | P3 | — | — | — | Excesso: strikes 25–36%, golpe 19–29%, Swift Jab 8–12% contra o rato de 20 de vida. Com um só tipo de criatura não há como avaliar. |
| R-04-7 | **Alcance e linha de visão dos strikes:** nada a propor. Coberto pela leitura 1 do R2 (ataque à distância é não-objetivo) e pela RIP-0006 (`DEFERRED`). | KEEP | — | ALTA | — | — | O alvo da política é sempre adjacente; o alcance 3 não é usado. |

## Não viraram RIP
- R-04-1 e R-04-2 entram na RIP-0012 (campos 9 e 16); R-04-3 entra na RIP-0012 (campo 8) e confirma a RIP-0011. Nenhuma RIP nova.
- R-04-4 é a RIP-0014.
- R-04-5 e R-04-7: KEEP, nada a mudar.
- R-04-6: precisa de experimento com mais criaturas.
