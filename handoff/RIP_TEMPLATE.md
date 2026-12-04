# RIP-NNNN — <título curto: verbo + o quê>

| Campo | Valor |
|---|---|
| Status | `DISCOVERED` |
| Prioridade | P0–P3 |
| Natureza | VERIFICADO / HIPÓTESE / INFERÊNCIA (por afirmação, quando misturar) |
| Revalidada em | `<sha main do GI>` (UTC) |

## 1. Identificador
RIP-NNNN

## 2. Achados de origem
F-…, R-…

## 3. Fontes e commits exatos
- GI snapshot `<sha>`; revalidação `<sha main>` — arquivos mudados entre eles: …
- Referências: repositório @ SHA, arquivo:linhas (paráfrase, nunca cópia).

## 4. O problema no GI atual
Arquivo:linha no SHA revalidado, o que acontece hoje, e os portões ou itens "before slice N" do GI que tocam o problema.

## 5. Solução proposta
Prosa; pseudocódigo do laboratório só se necessário.

## 6. Alternativas consideradas
Incluir "não fazer nada", a alternativa mais simples já nomeada no GI (se houver) e as rejeitadas, com o motivo.

## 7. Evidência experimental
Experimento, arquivo em `evidence/`, sha do recorte determinístico (dizer de que é o sha). "Sintético" quando for.

## 8. Benefícios esperados
Medidos × estimados.

## 9. Complexidade computacional
Antes → depois (tempo, memória).

## 10. Compatibilidade com regras LOCKED
Cada regra tocada e a âncora. Conflito ⇒ PRODUCT_DECISION_REQUIRED e parar.

## 11. Determinismo e RNG
Sorteios, desempates, rastro, replays, liquidação em k partes.

## 12. Risco de regressão solo e party
Exata ou não exata; corridas em voo, goldens, código compartilhado com o solo VERIFIED (ver a proposta de processo da RIP-0009).

## 13. Licença
O que foi lido, o que foi parafraseado, nada copiado.

## 14. Sistemas afetados e dependências
Arquivos, módulos, outras RIPs, fatias.

## 15. Fase ou fatia recomendada
Recomendação (não agendamento) e o motivo.

## 16. Critérios de aceite
Verificáveis.

## 17. Testes exigidos
Positivos, negativos, equivalência, goldens; IDs existentes.

## 18. Decisões de PO necessárias
Perguntas fechadas, opções, recomendação do laboratório. "Nenhuma" com motivo. Pergunta técnica vai ao Diretor, não aqui.

## 19. Complexidade de implementação
S/M/L/XL; avaliação de necessidade (AGENTS.md §12).

## 20. Resultado da revisão independente
Rota, rodada, veredito, NECESSARY_CODE, pendências.

## Histórico
| Data (UTC) | Status | Quem | Evidência |
|---|---|---|---|
| AAAA-MM-DD hh:mm | `DISCOVERED` | Laboratório | ID do achado |
