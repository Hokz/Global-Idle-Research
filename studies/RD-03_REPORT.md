# Relatório R&D-03 — Posicionamento e movimento (com o EXP-02-2)

**Fase e status:** R&D-03 — `R&D-03_REVIEW_READY` (2026-12-02 22:24 UTC). Autorização: DIRECTOR GO, mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXGhoj3EwDEu2ftAdvoDL2bz` (21:27 UTC).

**Revisão independente HIGH:** **READY** na segunda rodada.
- Rodada 1: CHANGES_REQUIRED — 1 BLOCKER (custo da opção B não medido), 6 MAJOR, 14 MINOR. Tratados na revisão 2 (22:18 UTC).
- Rodada 2: READY, sem BLOCKER nem MAJOR; 6 MINOR e NITs, corrigidos às 22:24 UTC. O revisor reproduziu a equivalência solo e o custo da forma limitada. NECESSARY_CODE: PASS.

Nada foi escrito no Global Idle. Snapshot `112a753f`; revalidado contra o main `d4c82a46` (só documentação mudou). O laboratório está parado aguardando o Diretor.

## EXP-02-2 — perfil da variante D-4 de 1000 ms
Detalhe: `studies/EXP-02-2_RESULT.md`.
- O cenário reconstruído **não reproduz o D13 do GI**: o pico do laboratório é no offset 0; o GI estoura no offset 90, numa escala 10–40× maior.
- No offset 90 do laboratório, o `stepToward` tem 39,7% do tempo próprio (50% inclusivo com o `startStep`); o resto se espalha entre trilha, criaturas e alvo.
- **Só a RIP-0003 (`heap-module`) reduz todas as janelas**: −37% a −46% no offset 0, −11% a −22% nos offsets 90–360. É exata: party 0/240 e solo 0/180; o controle negativo diverge em 48/48 e 36/36.
- RIP-0005 (i): teto ≤ 11% do `stepToward`; não fazer no D-4. RIP-0010: o índice por beat não foi medido; sem conclusão.
- **Recomendação condicionada:** se o perfil do próprio GI no offset 90 mostrar o `stepToward` dominante, o `heap-module`; senão, nenhuma das três resolve sozinha.

## R&D-03 — achados principais
Detalhe: `studies/RD-03_POSITIONING.md`, `recommendations/RD-03_RECOMMENDATIONS.md`, F-03-01..09.
- Com a trilha de hoje, os seguidores ficam **72–87% do tempo ociosos** em combate.
- **Trava de assento:** num mapa com entrada em beco, o líder assentado nunca anda. O m11 só confere capacidade.
- **Engajar quando ocioso e segurar quando engajado (C)** domina engajar só (B), menos no corredor de 2 tiles com party 4. No D7 de 90 ticks, C dá 290/211/243/177 de dano contra 399/109/24/7 do P0.
- **Custo:** B e C ingênuos custam 11–29× o P0 no pico e estourariam o D-4. A forma limitada (raio 4) com o heap custa 1,7–5× e mantém +57% a +96% nos mapas abertos, mas não destrava o assento.
- Alcance à distância com linha de visão dá +65% a +92% nos mapas abertos, mas é decisão nova fora do R6.
- Retirada: 0 atores caídos em 1.440 execuções; não mensurável com o conteúdo atual.
- Determinismo: partição 192/192; motor do laboratório com flags desligadas igual à base (144/144).

## RIPs entregues (`PENDING_DIRECTOR_APPROVAL`)
| RIP | O quê | Quem decide |
|---|---|---|
| 0011 | Estender o m11 para recusar mapa *party-capable* com trava de assento (exato) | **Diretor** |
| 0012 | Seguidor ocioso engaja: A / B / C, raio R, forma limitada | **PO** (toca a trilha `LOCKED`), depois **Diretor** (desenho de custo que passe no D-4) |
| 0013 | Alcance à distância com linha de visão | **PO**: exige reabrir a RIP-0006; o laboratório recomenda não reabrir agora |

Também ao **Diretor**: a escolha entre as RIP-0003/0005/0010, condicionada ao perfil do GI no offset 90.

## Limites
- Mapas sintéticos e esgotos autorados; matriz e D7 sem kit de magia (o custo usa o cenário com kit).
- O harness do D13 do GI não está no repositório; a reconstrução é INFERÊNCIA.
- Ganho no GI é HIPÓTESE até medido lá.
- NITs abertos e declarados: perfil `ct1000auth` e métrica `moving` sem uso; detecção do import no `make.py`.

## Evidência
`evidence/EXP-02-2/` e `evidence/EXP-03-1/`, com hashes em `HASHES.txt` de cada pasta.
