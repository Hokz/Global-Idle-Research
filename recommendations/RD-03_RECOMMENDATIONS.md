# R&D-03 — Recomendações (posicionamento e movimento)

São propostas ao Diretor e ao PO, **nunca** PR.

**Evidência:** `studies/RD-03_POSITIONING.md`, `experiments/EXP-03-1/`, `evidence/EXP-03-1/` (hashes em `HASHES.txt`).

**Avisos:**
- Os números vêm de um modelo de laboratório sobre o motor real do snapshot `112a753f`: só ratos, cavaleiros do fixture sem kit (com kit só na medida de custo), mapas sintéticos para sala aberta e corredores.
- Toda política de movimento aqui é **não exata** e, pela RIP-0009, exige modelo de movimento versionado. A exceção "antes da fatia 5, só party" é **leitura do laboratório**; decide o Diretor.
- Nenhuma recomendação autoriza mudança no GI.

| ID | Recomendação | Classe | Prioridade | Confiança | Complexidade | Risco | Evidência / necessidade (AGENTS.md §12) |
|---|---|---|---|---|---|---|---|
| R-03-1 | **Levar ao PO, antes da fatia 5, o exemplo D7** (dano por membro em 90 ticks nos esgotos, party de 4, tirado do harness do GI), com as opções de movimento em combate:<br>• **A**, manter a trilha;<br>• **B**, o seguidor ocioso engaja;<br>• **C**, o ocioso engaja e segura enquanto luta.<br><br>**O laboratório recomenda C**, na forma limitada por raio se o custo exigir. A implementação só entra depois de um desenho de custo que passe no D-4. | PRODUCT_DECISION_REQUIRED | P1 | ALTA (modelo) | M | MÉDIO | **D7, nível 20, por membro:** P0 399/109/24/7; B 311/233/148/98; C 290/211/243/177.<br><br>**Mortes em 300 ticks, party 4:** C +52% a +63% (esgotos) e +80% a +86% (sala aberta); B +35% a +59%.<br><br>**Custo:** B e C ingênuos custam 11–29× o P0 no pico do cenário do D-4. O C limitado com heap custa 1,7–5×.<br><br>O GI já se comprometeu a mostrar o D7 ao PO (notas do 3d-α :174-180). |
| R-03-2 | **Estender o m11** (teste de CI da entrada de party, mesmo escopo *party-capable*) para exigir que o líder assentado tenha passo para a sala 1 com os seguidores como ocupados, com party de 2 a 4. Exato. Alternativa não medida, para o Diretor: assentar o Slot 1 à frente. | MISSING | P1 | ALTA | S | BAIXO | No modelo, o líder fica em 1 tile por 300 ticks em `corridor1` (party 2 e 4) e em `corridor2` (party 4): 8–16 mortes, contra 111–120. Hoje não existe mapa *party-capable*; o risco é de mapas futuros. |
| R-03-3 | **Não adotar "segurar posição" (P2) isolado.** | KEEP | P2 | ALTA (modelo) | — | — | −1% a +12% de mortes; 0/10 sementes melhores nos corredores. |
| R-03-4 | **Alcance à distância com linha de visão (P3):** decisão nova de produto, **fora do R6** (o R6 traz a precisão, não o alcance). Exigiria reabrir a RIP-0006, que o PO adiou. O laboratório recomenda não reabrir agora. | PRODUCT_DECISION_REQUIRED | P2 | MÉDIA | M–L | MÉDIO | +65% a +92% de mortes com party 4 nos mapas abertos, sem mover ninguém. Não resolve a trava de assento. O dano à distância do modelo é o corpo a corpo. |
| R-03-5 | **Retirada e reposicionamento:** medir de novo quando houver criatura que ameace. | REQUIRES_EXPERIMENT | P3 | — | — | — | 0 caídos em 1.440 execuções. Sem benefício mensurável no conteúdo atual. |
| R-03-6 | **Não adotar** votação de intenções com histerese (nExBot), dança sorteada (Canary) nem `rePosition` por ordem de tabela (vBot). | KEEP | P3 | MÉDIA | — | — | As três trazem sorteio ou ordem não determinística. INFERÊNCIA: o GI é determinístico por tick, e a oscilação não foi medida. |
