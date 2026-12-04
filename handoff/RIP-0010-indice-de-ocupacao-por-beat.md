# RIP-0010 — Índice de ocupação por tile, construído uma vez por beat (o "occupancy snapshot" da C10)

| Campo | Valor |
|---|---|
| Status | `PENDING_DIRECTOR_APPROVAL` |
| Prioridade | P3 no achado — **grupo 1** do protocolo §6 só por estar nomeada no portão **Validar D-4**; sem conclusão (o índice por beat não foi medido) |
| Natureza | VERIFICADO (microbenchmark ruidoso, sintético); a ligação com a C10 é INFERÊNCIA |
| Revalidada em | `d4c82a46` |

## 1. Identificador
RIP-0010

## 2. Achados de origem
F-02-16, R-02-9.

## 3. Fontes e commits exatos
- **GI `112a753f`:**
  - `party-hunt.ts` :277-291 (`takenBy`, `list.some` sobre as unidades);
  - `hunt.ts` :1826 (`occupied`);
  - `PHASE_4_R4_SLICE3DA_IMPLEMENTATION_NOTES.md` :591-597 (**Validar D-4**: "an occupancy snapshot per beat", uma das otimizações da C10).
- **Revalidação** em `d4c82a46`: código inalterado.

## 4. O problema no GI atual
- O predicado de ocupação percorre a lista de entidades a cada tile examinado pela busca.
- Medido (sintético, com a construção do predicado): 5 entidades, lista 4,5 µs contra conjunto 8,3 µs por busca; 20, 12,7 contra 11,9; 80, 46,8 contra 11,4.
- Com poucas entidades (a party tem até 4 atores e as salas dos esgotos 1–4 ratos), a lista **vence**.

## 5. Solução proposta
- Construir, **uma vez por beat**, um índice de tiles ocupados (conjunto ou vetor por índice de tile) e reusá-lo em todas as buscas do beat, atualizando a cada passo dentro do beat.
- INFERÊNCIA: é o que a C10 chama de "occupancy snapshot per beat". O laboratório mediu a construção **por busca**; construir por beat amortiza o custo e pode inverter o resultado com poucas entidades. **Não medido.**
- A semântica de "ocupado" (quem conta, isenção de meta, `isActive`) fica idêntica.

## 6. Alternativas consideradas
- **Não fazer nada:** a lista é mais rápida até ~20 entidades por busca.
- **Conjunto construído por busca** (o medido): só compensa acima de ~20 entidades.

## 7. Evidência experimental
EXP-02-1 parte D, `ba21c2ef…`. Microbenchmark ruidoso, sintético. A versão por beat não foi medida.

## 8. Benefícios esperados
Pequenos perto do custo da busca (RIP-0003). Só o perfil do D-4 pode dizer se o predicado pesa.

## 9. Complexidade computacional
- Hoje: O(entidades) por tile examinado.
- Proposta: O(entidades) por beat para construir, O(1) por consulta. Memória O(tiles) ou O(entidades).

## 10. Compatibilidade com regras LOCKED
Nenhuma regra tocada.

## 11. Determinismo e RNG
Exata, sem sorteio, **desde que** o índice seja atualizado a cada movimento dentro do beat. Um índice obsoleto muda o rastro.

## 12. Risco de regressão solo e party
BAIXO a MÉDIO: o risco é esquecer de atualizar o índice dentro do beat. Prova byte a byte nas suítes do solo e da party (ver RIP-0009).

## 13. Licença
Estrutura de dados genérica. Nada copiado.

## 14. Sistemas afetados e dependências
`party-hunt.ts` (`takenBy`), `hunt.ts` (`occupied`). Independente da RIP-0003, mas o ganho combinado é maior com ela.

## 15. Fase ou fatia recomendada
Antes da fatia 5, como parte do portão D-4, **só se** o perfil `--cpu-prof` mostrar o predicado de ocupação entre os custos dominantes.

## 16. Critérios de aceite
- Rastro idêntico em todas as suítes.
- Um teste com movimento dentro do beat mostra o índice atualizado.

## 17. Testes exigidos
- Equivalência com o predicado atual.
- **Negativo:** um índice não atualizado depois de um passo dentro do beat precisa falhar a equivalência.
- As suítes do solo, byte a byte.

## 18. Decisões de PO necessárias
Nenhuma.

## 19. Complexidade de implementação
S. **Necessidade:** só se o perfil do D-4 apontar o predicado; caso contrário, o laboratório recomenda não fazer.

## 20. Resultado da revisão independente
- R&D-02 Review HIGH: READY (R-02-9, confiança BAIXA).
- Revisão HIGH do protocolo de handoff: separada da RIP-0003 e ligada ao D-4.

## Resultado do EXP-02-2 (2026-12-02 21:41 UTC; revisão 2 às 22:18)
- **Medido só uma versão por chamada** (`occset`: um `Set` montado a cada `takenBy`).
  - É exata.
  - Deixa a janela 0% a 22% **mais lenta**.
- **O índice por beat** que esta RIP propõe (por exemplo, um bitmap tipado atualizado a cada passo) **não foi medido**.
- Sem inlining, o predicado de ocupação pesa ~19% do tempo próprio no offset 0 (perfil da revisão 1, bundle anterior) e ~14% no offset 90. Pode haver ganho.
- **Sem conclusão:** a RIP não é rejeitada nem recomendada. Medir a versão por beat é o próximo passo, se o Diretor quiser.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| 2026-12-02 ~17:20 | `DISCOVERED`, `RESEARCHED` | Laboratório | F-02-16 no R&D-02 |
| 2026-12-02 20:36 | `EXPERIMENTALLY_VALIDATED` | Laboratório | EXP-02-1 parte D (versão por busca) |
| 2026-12-02 após 20:36 (hora não registrada no log) | `REVIEWED` | Laboratório | R&D-02 Review HIGH READY |
| 2026-12-02 21:14 | `PENDING_DIRECTOR_APPROVAL` | Laboratório | Entrega `HANDOFF_PROTOCOL_READY` |
| 2026-12-02 21:41 | `PENDING_DIRECTOR_APPROVAL` (mantido) | Laboratório | EXP-02-2 (`studies/EXP-02-2_RESULT.md`, `evidence/EXP-02-2/HASHES.txt`) |
| 2026-12-02 22:18 | (mantido) | Laboratório | EXP-02-2 revisão 2, depois da Review HIGH: perfil no offset 90, equivalência solo, conclusões condicionadas |
