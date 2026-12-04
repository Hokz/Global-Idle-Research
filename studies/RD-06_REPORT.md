# R&D-06 — Relatório de entrega (`R&D-06_REVIEW_READY`, 2026-12-03 16:35 UTC)

**Autorização:** PO, 2026-12-03 15:30 UTC (`cmsg_01XWsa6mSSiWGGnMLan9sMnXLzSfmeaahfzPWx3bYAuTbP`): decisões de produto nas RIP-0014/0015/0016; "validate the combined behavior during R&D-06 … Evaluate solo and party survival, damage efficiency and resource consumption."
**Motor:** main do GI `ea111dbd` (revalidado às 16:23 UTC), cópia local, só leitura. Nada foi escrito no GI. T8 HOLD respeitado.
**Revisão:** Review HIGH independente, somente leitura. Rodada 1 CHANGES_REQUIRED (1 MAJOR de texto, 7 MINOR, NITs; 60+ números, hashes, resumos e contagens conferidos). Rodada 2 **READY**; residuais corrigidos. NECESSARY_CODE: PASS.

## Entregáveis
- Estudo: `studies/RD-06_PARTY.md` (§7 responde ao pedido do PO).
- Recomendações: `recommendations/RD-06_RECOMMENDATIONS.md` (R-06-1..10).
- Achados: `FINDINGS_INDEX.md`, F-06-01..12.
- Experimento: `experiments/EXP-06-1/`; evidência `evidence/EXP-06-1/` (21.120 corridas principais + 1.680 do modo `ally` + 18.480 `C-g`/estoque + reprodução; sha256 em `HASHES.txt`).
- RIPs: RIP-0014, RIP-0015 e RIP-0016 com a seção "Validação combinada — R&D-06"; nenhuma RIP nova; status mantidos em `PENDING_DIRECTOR_APPROVAL`.

## Resultados principais (modelo: ratos, ML ilustrativo do laboratório)
1. **Determinismo e ordem preservados:** flags desligadas = motor (336/336), padrão 0% = motor (120/120), partição igual (200/200), 0 violações da ordem PO-Q7.
2. **RIP-0015 C:** salva o Knight nível 20 (×2: 20/20 → 0/20 mortes, abates +35%), mas, lida ao pé da letra, prejudica as vocações mágicas no nível 8 (−10% a −16% de tempo vivo; com 60 poções, feiticeiro 0/20 → 20/20 mortes). A variante `C-g20` (só bebe se a regeneração levaria > 20 s) mantém o ganho e evita a perda. A elegibilidade "mana máxima ≥ custo" é necessária (sem ela, 100% de desperdício).
3. **RIP-0014 B:** padrão 0% neutro; piso 30% salva vocações mágicas sob pressão e poupa poções, ao custo de 5–10% de dano; sem padrão por papel.
4. **Juntas, na party nível 20:** wipes −30% a −40%. No nível 18, C é neutro e o piso ajuda.
5. **RIP-0016:** nada muda; igualdade exata rara (1,5% das curas próprias, 0 de aliado).
6. **Coordenação:** a ordem de assento muda os wipes em até 3× (mecanismo não separado); Mana Potion no aliado é mista e toca custódia (não proposta).

## Decisões pendentes, por responsável
- **PO:** RIP-0015 pergunta 3 (cura de aliado: recomendação (b), só SELF) e pergunta 4, nova ("necessary": (i) sempre ou (ii) só se a regeneração levar > N s; recomendação (ii), N = 20 s). Opcional: abrir o tema Mana Potion no aliado (não recomendado).
- **Diretor:** aprovação técnica das RIP-0014/0015/0016 (elegibilidade R-06-1, critérios de teste R-06-10, PR de docs da RIP-0016); experimento de ordem de assento (R-06-7); perfil de ML (R-05-4, ainda aberto).
