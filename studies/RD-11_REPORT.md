# R&D-11 — Relatório de entrega (`R&D-11_REVIEW_READY`, 2026-12-04 13:25 UTC)

**Mandato:** GO do Diretor na mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXCEDrPEkazK6emqSPSTntzD` (13:09:21 UTC), com o registro `7412325552` do PR #143 adotado por ela. Texto literal em `CLAUDE.md`.

**Base:** GI `main` `ed317a8b` (o merge do #111); PR #143 head `e418e549`. Leitura só por `gh api --method GET`. Nada foi escrito no GI. T8, o Game Studio e o Controller continuam em HOLD.

## Decisões registradas (Procedimento B, 13:09)
- **RIP-0022:** `PENDING_DIRECTOR_APPROVAL` → **`APPROVED`** (não `SCHEDULED`), com o escopo e as condições do registro:
  - medir fora do CI, em ambientes isolados;
  - pool e timeout reais;
  - evidência da transação real de party antes da ativação;
  - nenhuma mudança de arquitetura de produção autorizada;
  - limiares pelo contrato D-4 e pelo Diretor;
  - simular fora da transação, worker threads e polling: adiados.
- **RIP-0021 e RIP-0018:** `APPROVED`, confirmadas. A RIP-0018 inclui a regressão de partição com capacidade dinâmica.
- **RIP-0019:** `REJECTED`, mantida.
- **R&D-10:** aceito.

## Entregáveis
- **Estudo:** `studies/RD-11_CONSOLIDATED_COMPARISON.md`, com:
  - consolidação dos 145 achados;
  - matriz subsistema × referências × GI;
  - forças, fraquezas e ausências;
  - tabela das 22 RIPs;
  - validado × hipótese;
  - 14 interações;
  - classificação;
  - sequência;
  - Apêndice A, as 12 perguntas ao PO;
  - Apêndice B, os §5a e §5b da RIP-0018.
- **Contagem reproduzível:** `experiments/EXP-11-1/count.py`.
  - Saída: `evidence/EXP-11-1/counts.txt`, sha256 `3134599e…a97f`.
  - Entradas: `evidence/EXP-11-1/inputs.sha256`.

## Resultados
1. **Nenhum defeito alcançável** nas fases VERIFIED (leitura (I) sobre o conjunto dos achados).
   - O único defeito de código é o F-08-14, latente.
   - A única falha de correção demonstrada (no modelo) é a trava de assento da RIP-0011.
2. **Forças do GI** sobre as referências:
   - determinismo de ponta a ponta;
   - planejador ótimo;
   - agenda preguiçosa sem caçada residente.
3. **Fraquezas:**
   - custo do planejador;
   - simulação dentro da transação, sem medida no GI;
   - party ociosa e travável;
   - armadilhas de mana do kit R2;
   - documentos atrás das decisões.
4. **Status das RIPs:** 10 `APPROVED`, 8 `PENDING_DIRECTOR_APPROVAL`, 2 `DEFERRED`, 2 `REJECTED`; nenhuma `SCHEDULED`.
5. **Nenhum conflito direto entre propostas aprovadas.** Há quatro pontos de atenção:
   - **X1, lacuna de processo residual:** documento dono e corridas em voo para mudanças não exatas fora do movimento;
   - **X14, lacuna de teste:** a identidade de conservação da RIP-0018 não tem o termo do filtro;
   - **X2, conflito com texto vigente:** STOP_HUNT contra `DECISIONS.md` :1358-1363;
   - **X8, ordem de entrega:** os goldens de party contra a RIP-0012.
6. **Sequência recomendada:**
   - **Etapa 0, documentação:** emendas, 12 leituras, ciência dos §5a/§5b, X1, X14, triagem do F-08-14.
   - **Fatia 4 revisada:** RIP-0018 desde o início; o Architect resolve a ordem dos eventos.
   - **Portão D-4:** campanha única com RIP-0022, perfil e custo da RIP-0012.
   - **Antes da fatia 5:** RIP-0011.
   - **Fatia 5:** party com transação real.
   - **R5:** RIP-0001, 0002, 0014, 0015 e 0017.
   - **R6:** fórmulas.

## Decisões por responsável
| Quem | O quê |
|---|---|
| **PO** | Confirmar ou corrigir as 12 leituras (I) (Apêndice A); consequência econômica da OD-6r (X12) |
| **Diretor** | Ciência dos §5a/§5b da RIP-0018 (Apêndice B); X1 (documento dono, corridas em voo); X14 (termo do filtro); X8 (ordem dos goldens); triagem do F-08-14; técnica das RIP-0001/0002/0011/0012; classificação e agendamento |
| **Architect/Validar** (via Diretor) | Ordem dos eventos no abate (X4), semântica dos filtros (X14), fronteira de parada |

## Revisão independente
Review HIGH (`ccgs-code-reviewer`, somente leitura):
- **Rodada 1:** CHANGES_REQUIRED, com 1 MAJOR, 13 MINOR e 10 NIT. Tudo foi corrigido:
  - o MAJOR: faltavam no estudo os textos das 12 perguntas e dos §5a/§5b;
  - os MINOR: X1 reduzido ao resíduo, X14 novo, #111 já no `main`, atribuições e rótulos;
  - o Procedimento B ganhou a primeira frase do registro.
- **Rodada 2:** **READY**, com 3 NIT corrigidos antes da entrega: este registro, a dependência da RIP-0021 na tabela e as condições da RIP-0022 neste relatório. O revisor conferiu que os Apêndices A e B são cópias byte a byte das fontes e que a contagem se reproduz. NECESSARY_CODE: PASS.

## Limites
- Nenhuma medida nova.
- Herda os limites das fases: conteúdo sintético, só o rato como criatura real, banco modelo, custos 4 a 40 vezes abaixo do GI.
- Categorias e prioridades são leitura do laboratório.
