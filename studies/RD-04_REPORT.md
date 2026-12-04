# Relatório R&D-04 — Combate e rotação de feitiços, com a validação da RIP-0012

**Fase e status:** R&D-04 — `R&D-04_REVIEW_READY` (2026-12-03 01:12 UTC). Autorização: mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXJ8xN9y7uHY6TZan5qPpy5a` (00:17 UTC): "Continue R&D-04 as authorized. Validate computational cost, regrouping and corridor behavior. No production modifications."

**Revisão independente HIGH:** **READY** na segunda rodada.
- Rodada 1 (~00:58 UTC): CHANGES_REQUIRED — 2 MAJOR (critério de reagrupar sem a medida fora de combate; ruído do custo não medido), 12 MINOR, NITs. Tratados na revisão 2 (01:06 UTC).
- Rodada 2 (~01:09 UTC): READY, sem BLOCKER nem MAJOR; 3 MINOR residuais e NITs corrigidos às 01:12 UTC. O revisor reproduziu as revalidações, os resumos e a trajetória do teto de 128. NECESSARY_CODE: PASS.

Nada foi escrito no Global Idle. Snapshot `112a753f`; **o main avançou para `ea111dbd` às 00:11 UTC (fatia 3d-β, cura e suporte na party)**. O laboratório revalidou nele: mesmo resultado em todos os cenários do R&D-04 (EXP-04-3). O laboratório está parado aguardando o Diretor.

## Parte A — a RIP-0012 na forma decidida pelo PO (EXP-04-1)
Detalhe: `studies/RD-04_COMBAT.md` Parte A.
- **Corredor:** nenhuma trava nova. Nos corredores sem trava, +10% a +65% de mortes, e o seguidor parado com criatura perto cai 28–66%. No beco, nada muda: a RIP-0011 continua necessária.
- **Reagrupar:** depois de uma sala finita limpa, a formação volta em mediana 0–4 ticks (máximo 11 com party ≤ 3). Com party 4, ela raramente fecha entre as lutas: fica fechada em 13–18% dos ticks fora de combate (63–86% hoje). Ninguém se perde: a distância máxima é 8 tiles.
- **Custo** (corrida inteira, média de 3 processos, ruído de até ~30%):
  - C custa 1,7–3,5× o P0;
  - com o heap (RIP-0003, exato), 1,1–1,9×;
  - com o heap e um teto de 128 nós na busca do ocioso (exato nos cenários), 1,1–1,7×.
- **O que sobra:** o pico do perfil autorado no offset 0 fica em 2,7–3,7× com heap. O D-4 mede esse pico, e o do GI também é no offset 0. INFERÊNCIA: no perfil autorado passaria de 500 ms; nos outros, não. Parte do custo está na perseguição do líder (`chaseStep`), que o solo compartilha.

## Parte B — seleção e ordem de ações (EXP-04-2 e EXP-04-3)
Detalhe: `studies/RD-04_COMBAT.md` Parte B.
- O Attack Spell lança sempre que a mana paga. No rato autorado, o feiticeiro e o druida passam ~40% dos ticks com vida ≤ 50% sem mana para curar.
- **Um piso de mana no ataque troca dano por segurança:**
  - solo, R30: −4% a −6% de mortes e quase nenhum tempo em perigo;
  - solo, R50: −23% a −27%, e no rato ×2 nível 20, de 10/10 mortes para 0/10;
  - na party com cura (3d-β), o mesmo padrão: R50 zera as quedas no ×3.
- Exposição em jogo hoje: nenhuma. Só Rookgaard, sem vocação, tem Hunt, e a party não tem partida.
- A ordem "survival first" fica (KEEP). O excesso de dano (25–36% nos strikes) precisa de mais criaturas para avaliar.

## Quem decide o quê
| RIP | O quê | Quem decide |
|---|---|---|
| 0012 (atualizada) | Desenho de custo (heap + teto de 128 nós; falta o custo do líder) e critério de reagrupar (N ≈ 12 ticks ou engajar, party ≤ 3; teto de 8 tiles, party 4) | **Diretor** (o produto já foi decidido pelo PO às 00:17) |
| 0014 (nova) | Piso de mana no Attack Spell: A não / B configurável pelo jogador / C fixo; recomendação B, sem piso por padrão | **PO**, depois **Diretor** |

Também ao **Diretor**: as RIP-0001 e RIP-0002 tocam arquivos que a 3d-β mudou e precisam de revalidação antes de um handoff de implementação.

## Limites
- Mapas sintéticos e esgotos; só ratos (os ×2 e ×3 são sintéticos); perfil do fixture.
- O custo do laboratório fica 4–40× abaixo do GI, conforme o harness. Só o harness do D-4 do GI decide.
- Na party com cura, só Light Healing (SELF). `heal-friend` e Exeta Res não foram medidos com a reserva.
- O ganho em jogo é HIPÓTESE até medido no GI.

## Evidência
`evidence/EXP-04-1/`, `evidence/EXP-04-2/` e `evidence/EXP-04-3/`, com hashes em `HASHES.txt` de cada pasta.
