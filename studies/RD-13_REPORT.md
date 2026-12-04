# R&D-13 — Relatório de entrega (`R&D-13_REVIEW_READY`, 2026-12-04 16:00 UTC)

**Mandato:**
- mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33` (15:39), com o registro `7416169895`;
- continuado pela mensagem id `cmsg_01XWsa6mSSiWGGnMLan9sMnXBX2RNG492PVVdf3DSg8vyv` (15:53), com o registro `7416558359` (aceite do R&D-11).

Texto literal em `CLAUDE.md`.

**Base:**
- GI `main` `ed317a8b`;
- PR #143 `e418e549` (HOLD);
- PR #144 `0c70ded2` (rascunho). Os arquivos do ADR-027 são iguais aos do `7561bdb2`, rev 5.3.

Leitura só por `gh api --method GET`. Nada foi escrito no GI. Não rodei experimento novo. Nenhum status de RIP mudou. Não há GO de implementação; T8 e Controller continuam em HOLD.

**Entregável:** `recommendations/RD-13_IMPLEMENTATION_HANDOFF.md`.

## 1. Pesquisa aprovada × implementação autorizada
- R&D-00..R&D-12 estão aceitos como pesquisa ("R&D00–12 research acceptance complete as tracked").
- 10 RIPs estão `APPROVED`. Nenhuma está `SCHEDULED`.
- O registro `7416558359` é explícito: "No new PO questions, implementation GO, certification or merge."
- O ADR-027 §10 diz "Implementation: HOLD until the Director's documentation PR is accepted and an explicit GO is given."

## 2. Consolidação (os sete itens do mandato)
- **Aprovadas, com dono, fatia, dependência, evidência e o que falta:** 0018, 0021, 0022, 0017, 0014, 0015, 0016, 0009, 0008 e 0007. A fatia segue a alocação literal do Diretor: "RIP0018 tests from slice4; RIP0021 activation acceptance; RIP0022 actual GI D4 campaign before slice5 activation; RIP0011 before relevant party map/activation…".
- **Condicionais:** 8 RIPs em `PENDING_DIRECTOR_APPROVAL` (0001, 0002, 0003, 0004, 0005 (i), 0010, 0011 e 0012), cada uma com a condição que o Diretor já fixou.
- **Adiadas e rejeitadas:**
  - adiadas: 0006, 0013 e 0005 (ii);
  - rejeitadas: 0019 e 0020;
  - adiadas sem RIP: as alternativas (b), (c) e (e) da RIP-0022;
  - o F-08-14 fica só em triagem.
- **Critérios de aceite:** os 16 grupos de requisitos estão cobertos na matriz candidata do ADR-027 §9. Faltam onze lacunas (G1–G11) e uma observação (O1); ver §3.
- **Dependências:** documentos, depois o GO, 4a–4c, o portão D-4, a RIP-0011, a fatia 5 e o R5/R6.
- **Laboratório × GI, por RIP:** nenhuma medida do GI existe (GI-medido); a RIP-0022 é a primeira.
- **Validação técnica restante:**
  - Architect/Validar: ordem dos eventos, END, latch, ZERO na queda e travas;
  - a campanha D-4;
  - os REQUIRES_EXPERIMENT de conteúdo, que só correm com autorização específica.

## 3. Achado novo: F-13-01 (leitura de texto candidato)
A matriz da rev 5.3 já traz o delta do R&D-12. Ficam não explícitos, ou só em parte:

| Lacuna | O que falta |
|---|---|
| G1 | Abate bloqueado não sorteia |
| G2 | Dois filtros dão a mesma posição do fluxo |
| G3 | Mutante "capacidade líquida" |
| G4 | Igualdade de conservação com o filtro |
| G5 | Saída voluntária não exposta |
| G6 | Penalidade de morte com bolsas semeadas |
| G7 | Item elegível à raridade |
| G8 | Nível gravado com o pool no limite e mutante |
| G9 | k ∈ {1, 5, 30} fora do SUP5 |
| G10 | XP e Gold não suprimidos pela capacidade cheia |
| G11 | Inelegíveis registrados à parte e ΣG |

**O1:** NC1–3 estão na fatia 5, mas o código que eles protegem entra no 4c.

**Leitura (I) do registro `7416558359`** ("no additional documentation cycle"): o laboratório não propõe estas lacunas ao PR #144. Onde entram é decisão do Diretor.

## 4. Revisão independente
Review HIGH (`ccgs-code-reviewer`, somente leitura):
- **Rodada 1: CHANGES_REQUIRED.** 1 MAJOR (o cruzamento omitia G8–G11 e dava como coberto um caso parcial), 8 MINOR e 10 NIT.
- **Rodada 2: READY.** Os 19 achados da rodada 1 foram fechados. Sobraram 2 MINOR e 8 NIT, todos de rótulo e fonte, corrigidos antes da entrega.

O revisor conferiu:
- os registros `7416558359` e `7416169895`;
- os hashes;
- o head do PR #144;
- os 22 campos de status.

NECESSARY_CODE: PASS.

A Review revisou também o RD-11 §11, entregue às 15:41–15:43 antes da Review, e corrigiu ali duas frases (ver o RD-11 §12).

## 5. Limites
- A matriz do ADR-027 é candidata e pode mudar.
- "Coberto" quer dizer escrito na matriz, não implementado nem passando.
- Todo número de jogo vem do laboratório (rato, conteúdo sintético, banco modelo).
