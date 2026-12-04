# R&D-05 — Relatório de entrega (`R&D-05_REVIEW_READY`, 2026-12-03 03:21 UTC)

**GO:** Diretor, 2026-12-03 02:31 UTC (mensagem do PO `cmsg_01XWsa6mSSiWGGnMLan9sMnXQr19H8ef1igQFcVu1GY1GC`), "Healing and Support Intelligence".
**Motor:** main do GI `ea111dbd` (fatia 3d-β), cópia local, só leitura. Nada foi escrito no GI.
**Revisão:** Review HIGH independente, somente leitura. Rodada 1 CHANGES_REQUIRED (2 MAJOR de texto, 9 MINOR, NITs; 30+ números conferidos contra a evidência, controles e citações de código corretos). Rodada 2 **READY**; residuais corrigidos. NECESSARY_CODE: PASS.

## Entregáveis
- Estudo: `studies/RD-05_HEALING.md` (a tabela §7 responde aos 8 tópicos do GO).
- Recomendações: `recommendations/RD-05_RECOMMENDATIONS.md` (R-05-1..11).
- Achados: `FINDINGS_INDEX.md`, F-05-01..14.
- Experimento: `experiments/EXP-05-1/`; evidência `evidence/EXP-05-1/` (10.160 corridas; sha256 em `HASHES.txt`; dois builds dão o mesmo sha em 8.880/8.880).
- RIPs: RIP-0015 e RIP-0016 novas (`PENDING_DIRECTOR_APPROVAL`); RIP-0001 e RIP-0002 revalidadas; RIP-0014 com a interação com cura. Índice: `RESEARCH_IMPLEMENTATION_INDEX.md`.

## Resultados principais (modelo de laboratório: ratos, nível 20, mapa do fixture)
1. **Faixa morta da Mana Potion (RIP-0015).** Quando o limiar da Mana Potion × mana máxima fica abaixo do custo do Healing Spell, o ator não cura nem bebe. Knight nível 20 (95 de mana, `wound-cleansing` 60, Mana Potion a 30%): ×2 morre em 20/20 com 16 de 20 poções sobrando; com a regra C ("beber para poder curar") ou limiar 50–70%, 0/20. Pela fórmula a faixa existe também (limiar 30%) em druida e feiticeiro no nível 8, paladino nos níveis 8–9, Knight 13–40 e druida de `heal-friend` 18–20 (não medidos).
2. **O Magic Level inverte o sinal da cura de aliado.** `heal-friend` cura 7–9 com ML 0 e 157–219 com ML 15. Nenhuma decisão de cura de aliado deve ser tomada sem um perfil de ML do GI (R-05-4).
3. **Limiar da cura de aliado:** 50% é o melhor medido; 70–90% gera 18–63% de excesso e derruba a party (KDS ×6: 0 / 9 / 18 wipes). Orientação de UI, não regra.
4. **Poção × feitiço:** a Health Potion acima do limiar do feitiço queima as cargas (ordem `LOCKED` PO-Q7); orientar a pô-la abaixo.
5. **Coordenação e cooldowns:** cura dupla rara com cura grande; Mana Potion bloqueada pelo cooldown compartilhado ≤ 1,1 por corrida. KEEP.
6. **Exeta Res:** decisivo sem curador forte; com curador forte, sem taunt rende mais abates. KEEP.
7. **RIP-0014 (sem supor aprovação):** com cura grande, o piso de 30% no Attack Spell ganha sobrevivência (solo ×2: 20/20 → 0/20 mortes); com ML 0, piora a party KDS e é misto nas outras.
8. **"At or below" (RIP-0016):** o texto `LOCKED` de *Healing allies* diz "below"; código, §12.2/§12.3 e a 3d-β usam "at or below".

## Revalidações
- **RIP-0002:** nada citado mudou; `lowestHealthAlly` é precedente da comparação percentual inteira; fonte do HP máximo da criatura corrigida (`CreatureStats.maxHealth`, `hunt.ts:77`). Decisão do PO (percentual) preservada.
- **RIP-0001:** a 3d-β adiou `ASSIST_FRONTLINE` ao R5 e deixou aberta a leitura de "same-tick": (1) escolha S2 do Slot 0 ou (2) reavaliar a política do Frontline na vez do seguidor. Divergem em 16 de 636.938 (ML 0) e 6 de 726.367 escolhas. Recomendação técnica: (2), sem estado. Decisões do PO (mesmo tick; Frontline caído → `FIRST_IN_REACH`) preservadas; ressalvas registradas.

## Decisões pendentes, por responsável
- **PO:** RIP-0015 (A manter / B avisar / C beber para poder curar; recomendação C, B mínimo; se C, se cabe em "its own rule" e como vale para cura de aliado); RIP-0016 (confirmar "at or below"); RIP-0014 (inalterada; evidência nova).
- **Diretor:** RIP-0001 leitura (1) ou (2), recomendada (2); RIP-0002 aprovação técnica; perfil de ML representativo (R-05-4) antes de refazer o EXP-05-1; orientações de UI R-05-2, R-05-8, R-05-10. RIP-0011 e RIP-0012 seguem como decidido às 02:31 (sem mudança no R&D-05).

## Limites
Só ratos (autorado e sintéticos ×2 a ×8); Magic Level ilustrativo é escolha do laboratório; nível 20; sem medida de CPU. Nenhuma recomendação autoriza mudança no GI.
