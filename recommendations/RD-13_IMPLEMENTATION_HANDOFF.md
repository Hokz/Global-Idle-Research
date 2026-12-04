# R&D-13 — Propostas finais de implementação e handoff priorizado da pesquisa

**Status:** `R&D-13_REVIEW_READY` (2026-12-04 16:00 UTC). Revisão 2 de 15:56, com os residuais da Review HIGH rodada 2 corrigidos às 16:00; a revisão 1 é de 15:47.
- Corrige a Review HIGH rodada 1.
- Incorpora o aceite do R&D-11 (15:53).
- Review HIGH: rodada 1 CHANGES_REQUIRED; rodada 2 READY (2 MINOR e 8 NIT de texto, corrigidos).

**Mandato**
- Mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXGBVLazf3JCyj7jk1GB4M33` (15:39 UTC), com o registro `7416169895` do PR #144.
- Mensagem do PO id `cmsg_01XWsa6mSSiWGGnMLan9sMnXBX2RNG492PVVdf3DSg8vyv` (15:53 UTC), com o registro `7416558359`.
- Texto literal das duas em `CLAUDE.md`.
- A segunda pede: "Consolidate the final implementation handoff, preserving approved priorities, conditional recommendations, dependencies, acceptance criteria and deferred items. Clearly distinguish research approval from implementation authorization."

**Limites deste documento**
- Nenhum experimento novo ("No additional experiments without specific authorization"); nenhum achado exigiu um.
- Nada foi escrito no GI. Não há GO de implementação; o T8 continua em HOLD e o Controller pausado.
- Nenhum status de RIP muda aqui.
- O que não tem citação de fonte aceita é **leitura (I) do laboratório**. Isso vale sobretudo para o "Dono" e para parte das "Fatias". O agendamento é do Diretor; o produto é do PO.

## 0. Base lida (só `gh api --method GET` e snapshot local)
| Objeto | SHA | Situação |
|---|---|---|
| GI `main` | `ed317a8b` | Sem commits novos desde o R&D-12 (`compare ed317a8b...main`: 0, às 15:44) |
| PR #143 (fatia 4, recompensas) | `e418e549` | Aberto, HOLD |
| PR #144 (ADR-027, só documentação) | `0c70ded2` às 15:53 | Aberto, **rascunho**, fora do `main`. De `7561bdb2` (rev 5.3) para `0c70ded2` só mudou `docs/OPEN_QUESTIONS.md` (+1 −1); os dois arquivos do ADR-027 lidos aqui não mudaram |

**Arquivos lidos.** Os dois arquivos do ADR-027 foram lidos em disco local no `7561bdb2` e não foram copiados para o laboratório. Os sha256 estão em `evidence/RD-13/HASHES.txt`:
- `ADR-027-shared-party-custody-and-collective-rewards.md`: `c64b6aa0…2989`;
- `ADR-027-contract-amendments.md`: `55b93402…63e1`.

**O que a rev 5.3 já incorpora do delta de aceite do R&D-12 (I)** (cabeçalho, linhas 33–35):
- SUP5, SUP7 e SUP8;
- o tick do ZERO pela queda, no CAP;
- BLK19, NC1–3 e FIX1;
- a RIP-0022 como pré-requisito de ativação;
- o protocolo da guarda.

**Escopo dos documentos.** O registro `7416558359` diz: "Preserve ADR027/PR144 current review scope; no additional documentation cycle." Por isso as lacunas do §6.2 **não** são propostas para o PR #144. São requisitos de teste que o Diretor decide quando escrever o assignment de testes da fatia.

## 1. Aprovação de pesquisa × autorização de implementação
| O que existe | Quem deu | O que **não** autoriza |
|---|---|---|
| R&D-00 a R&D-12 aceitos como pesquisa ("R&D00–12 research acceptance complete as tracked", `7416558359`) | Diretor, adotado pelo PO | Nenhuma linha de código, PR, teste, certificação ou merge no GI |
| R&D-11 aceito "based on supplied §§7–11 and reported independent HIGH READY, not independent reproduction or inspection of the complete report" | Diretor | Não valida os números do laboratório como medidas do GI |
| R&D-12 aceito como "reported laboratory evidence", "not GI implementation certification" (`7416169895`) | Diretor | Idem |
| 10 RIPs `APPROVED` | Diretor (todas); PO no produto das 0014–0017 (fontes no §3) | `APPROVED` não é `SCHEDULED`: nenhuma tem issue ou assignment. "No new PO questions, implementation GO, certification or merge" (`7416558359`) |
| ADR-027 no PR #144 | Candidato em revisão | "Implementation: HOLD until the Director's documentation PR is accepted and an explicit GO is given" (ADR-027 §10) |

**Rótulos de evidência usados abaixo**
- **EV-lab:** experimento do laboratório (réplica ou modelo, conteúdo sintético, rato). Vale como direção do efeito e controles; nunca como certificação.
- **V-GI-main:** leitura do `main` com SHA; é o que o GI é hoje.
- **V-GI-cand:** texto do PR #144; é o que o GI propõe e pode mudar.
- **GI-medido:** medida no GI real. **Nenhuma existe**; é o objeto da RIP-0022.
- **(I):** interpretação do laboratório, a conferir pelo dono.

## 2. Alocação do Diretor no aceite do R&D-11 (`7416558359`, literal)
"RIP0018 tests from slice4; RIP0021 activation acceptance; RIP0022 actual GI D4 campaign before slice5 activation; RIP0011 before relevant party map/activation; RIP0012 product direction already approved, technical/performance gate remains; RIP0003/0004/0005/0010 conditional on actual profiling; RIP0019 rejected under current evidence. F-08-14 triage only, no fix authorization. R5/R6 ownership and deferred items retained. PROJECT_STATE reconciliation Director-owned, not a new blocker."

As fatias abaixo seguem essa alocação quando ela cita a RIP. Nos demais casos, seguem o RD-11 §8, aceito como "roadmap sequence".

## 3. Recomendações aprovadas (10)
A avaliação de necessidade e as alternativas rejeitadas de cada RIP estão nos campos 6 e 19 dela.

| RIP | O que é | Fonte da aprovação | Dono (I) | Fatia alvo | Depende de | Evidência lab | Evidência GI | Falta |
|---|---|---|---|---|---|---|---|---|
| **0018** | Testes de regressão do loot coletivo (D1 no pool, bloqueio coletivo, solo, partição, conservação, custódia pendente, guarda de início) | 2026-12-04 02:11 "APPROVED under revised collective reward contracts"; §5a/§5b com emendas (13:51); §5c aceito (14:26); mantida às 15:39 | Diretor (assignment); QA da cadeia Go (testes); Architect/Validar (ordem dos eventos, travas) | "RIP0018 tests from slice4": 4a e 4c do ADR-027 §8 (CEL, PST, PND, CLM, STG, PLP) | Merge do PR #144; GO de implementação; ordem dos eventos (X4) | EXP-08-1, 09-1, 10-3, 12-1 | V-GI-cand: matriz §9 do ADR-027 | Lacunas G1–G11 e O1 do §6.2 (I); agendamento |
| **0021** | Bloqueios de progressão configuráveis (capacidade, Stamina, morte, poções, munição; CONTINUE/ALERT/END; solo e party) | 2026-12-04 12:54 Diretor; "RIP-0021: APPROVED." (13:09); PDR-6 (14:26); mantida às 15:39 | Diretor; Architect/Validar (forma do END, latch, precedência); Game Studio (UI de alertas) | "RIP0021 activation acceptance": fatia 5 do ADR-027 §8 (STA, CAP, SUP, BLK, NC, FIX, RBK) | 4a–4c; resíduo do X1 | EXP-09-1, 10-1/10-3, 12-1, 12-2 | V-GI-cand: ADR-027 D8 e matriz | Agendamento. **V-GI-cand (I), a conferir pelo Diretor:** o cabeçalho do ADR-027 registra o Design Stress Test da Loot Capacity cheia; o X2 ("does not force a Hunt exit") é emendado nas emendas A7/C2; o campo 11 tem resposta candidata em D8.7 |
| **0022** | Medir no GI: trava e conexão por avanço, atraso do laço, curva de vazão, spans por avanço | 13:09 "Mandatory measurement scope at D-4 before Slice 5 activation"; 15:39 "mandatory pre-activation measurement requirement" | Diretor decide quem executa; Validar D-4 | "RIP0022 actual GI D4 campaign before slice5 activation" | Harness D13 e S9 do GI; caminho de party (fatia 5) | EXP-10-1/10-2 (banco **modelo**) | GI-medido: nenhum | As medidas e os limiares (Diretor) |
| **0017** | Testes da ordem da party; recomendações de formação opcionais na UI | 2026-12-03 23:38 Diretor e PO | Diretor; QA | Testes em R4/R5 (fora do ADR-027); UI no R5 | Decidir a 0012 antes de congelar goldens de party (X8) | EXP-07-1 | Nenhuma | Validar a formação com conteúdo real (REQUIRES_EXPERIMENT) |
| **0014** | Reserva de mana ofensiva configurável, padrão 0% | 2026-12-03 15:30 PO + 19:22 Diretor | Diretor; Go | R5 (sugerida na RIP; "R5/R6 ownership… retained") | R5 | R&D-04, 06, 12 | Nenhuma | Assignment R5 |
| **0015** | Fechar a faixa morta da Mana Potion (C; só SELF_HEAL; regeneração > 20 s ajustável) | 2026-12-03 21:10 PO, com a técnica do Diretor | Diretor; Go | R5 (idem) | R5 | R&D-05, 06 | Nenhuma | Assignment R5 |
| **0016** | "At or below" no texto `LOCKED` da cura de aliado | 2026-12-03 15:30 PO + 19:22 Diretor | Diretor (PR só de docs) | Próximo PR de docs | — | EXP-06-1 | Não está no PR #144 | O PR de docs. (I): "no additional documentation cycle" vale para o PR #144 e não diz quando sai este |
| **0009** | Modelo de movimento versionado para mudanças não exatas | 2026-12-02 21:27 | Diretor (documento dono) | Antes da fatia 5 | — | — | Não está no PR #144 | Documento dono; resíduo do X1. (I): o ADR-027 D8.10 já fixa a regra para a automação solo |
| **0008** | Corrigir a nota de ocupação do source map 3.5 | 2026-12-02 21:27 | Diretor (documento de fase VERIFIED) | Próximo PR de docs | — | EXP-02-1 | Não está no PR #144 | O PR de docs |
| **0007** | Registrar o teto de 4096 expansões | 2026-12-02 21:27 (escopo ajustado) | Diretor (documento dono) | Antes do primeiro mapa grande | — | EXP-02-x | Não está no PR #144 | Documento dono |

## 4. Recomendações condicionais (8 em `PENDING_DIRECTOR_APPROVAL`)
| RIP | O que o Diretor decide | Condição já fixada pelo Diretor | Recomendação do laboratório |
|---|---|---|---|
| **0011** | Técnica da guarda contra a trava de assento: (i) estender o m11; ou (ii) alternativa não medida | "RIP-0011 remains required." (2026-12-03 02:31); "RIP0011 before relevant party map/activation" | (i) |
| **0012** | Técnica da opção C, raio 4 | "product direction already approved, technical/performance gate remains"; "Final implementation requires actual GI D-4 profiling and passing performance results." (02:31) | Medir na campanha do D-4 (X9); decidir antes de congelar goldens de party (X8) |
| **0003** e **0004** | Heap com a mesma ordem total; guarda estática | "conditional on actual profiling" | Decidir pelo perfil do D-4; o Diretor já prefere o heap exato para a 0012 |
| **0005 (i)** | Memória de falha dentro do beat | idem | Não fazer: teto ≤ 11% (EXP-02-2) |
| **0010** | Índice de ocupação por beat | idem | Sem conclusão: a versão por beat não foi medida |
| **0001** | Leitura de "same-tick" em `ASSIST_FRONTLINE`: (1) slot 0 do S2; ou (2) reavaliar na vez do seguidor | Diretor 2026-12-02 21:27: `ASSIST_FRONTLINE` em R5, pendente de validação técnica; "R5/R6 ownership… retained"; produto decidido pelo PO | (2), antes do R5 |
| **0002** | Técnica do HP percentual com comparação inteira | idem | Aprovar (precedente `lowestHealthAlly`), antes do R5 |

São 8 RIPs (0001, 0002, 0003, 0004, 0005 (i), 0010, 0011, 0012). Nenhuma pede decisão do PO.

## 5. Adiadas e rejeitadas
| RIP | Status | Fonte | Retomada (texto da RIP) |
|---|---|---|---|
| 0006 linha de visão simétrica | `DEFERRED` | PO 2026-12-02 21:27; mantida 2026-12-03 00:17 | "quando o PO aprovar posicionamento ou ataque com alcance > 1"; "Nenhuma fatia no roadmap" |
| 0013 alcance à distância | `DEFERRED` | PO 2026-12-03 00:17 | "O PO não deu condição de retomada". (I): quando o PO reabrir a RIP-0006. Medido só com a posição, party de 4: +65% de abates nos esgotos e +92% na sala aberta (EV-lab) |
| 0005 (ii) cache entre beats | `DEFERRED` | Diretor 2026-12-02 21:27, "Defer cross-beat caching." | — |
| 0019 bolsas lidas uma vez por liquidação | `REJECTED` | 2026-12-04 02:11; 13:09; 15:53 "RIP0019 rejected under current evidence" | Só com gargalo medido. (I): a medida 1 da RIP-0022 daria essa evidência |
| 0020 resto do Gold ao slot recompensado | `REJECTED` | PO 2026-12-04 01:14, "RIP-0020 is superseded." | Nenhuma condição registrada. (I): superada pelo contrato coletivo |

Sem RIP:
- adiadas: as alternativas (b), (c) e (e) da RIP-0022 (Diretor, 13:09);
- só triagem: o F-08-14 ("triage only, no fix authorization").

## 6. Critérios de aceite obrigatórios
### 6.1 Fontes
- **RIP-0018, campo 17:** positivos dos itens 1–7, §5a–§5d e 11 negativos.
- **RIP-0021, campo 17.**
- **Delta de aceite da fatia 5** (`7416169895`).
- **RIP-0017, campo 17.**
- **RIP-0014 e RIP-0015, campos 17.**
- **RIP-0016:** nenhum teste novo (campo 17). Fixar o caso de igualdade de cada borda (X7) é recomendação (I).
- **RIP-0011, campo 17:** só depois da aprovação técnica (é condicional).
- **RIP-0022:** sem teste de CI; o critério são as medidas.

### 6.2 Cruzamento com a matriz candidata do ADR-027 (§9; V-GI-cand; leitura (I))
Os ids CEL2, CEL4, CEL5 e CEL8 são **inferidos pela ordem da lista**: o ADR só numera "CEL1–10", "CEL9" e "CEL10".

| Requisito do laboratório | Caso candidato | Situação (I) |
|---|---|---|
| Bloqueio coletivo; esgotado que cai reabre; skill individual | CEL2, CEL4, CEL8 | Coberto |
| Gate por membro (contrato antigo) pego | CEL5 (mutante per-member gate) | Coberto |
| Ouro uma vez por span; transferência repetida não duplica | PST (mutantes ×n, POUCH; replay e segundo fim) | Coberto |
| Wipe total preserva e transfere | PND "every end path including total wipe" | Coberto |
| Resgate duplicado, pendente perdido, descarte ou expiração | CLM (replay idempotente), PND (conservação por identidade), STG9, REC5 | Coberto |
| Guarda de início, inclusive concorrente com o resgate | STG1–STG8 (STG4 e STG6; I9) | Coberto |
| PDR-6 completa, partições 1/5/30, uso falho, reposição no meio do avanço, munição | SUP1–SUP8 | Coberto |
| END exato sem recompensa posterior; paridade de prefixo | BLK19; D8.7 | Coberto |
| Deduplicação e rearme dos alertas de capacidade; ZERO na queda | CAP | Coberto |
| Negativos independentes de conservação, custódia e guarda | NC1–NC3 | Coberto (ver O1) |
| Goldens com slots e reserva de mana fixos | FIX1 | Coberto |
| Fotografia da política; motivo do fim; "settings never bypass"; "policy rejections never fire" | BLK; CAP | Coberto |
| Recusa de início solo pela PDR-2 | STA1–5 | Coberto |
| Filtro da party pela conta (F2) | PLP ("party reads the account policy") | Coberto |
| §5d item 2 (pendente fora da capacidade individual) | PND "carried and Depot counts exclude both locations" | Coberto |
| Solo sem disparo igual ao legado; diferenças versionadas | BLK (metamórfico; VERIFIED byte a byte) | Coberto |
| **G1** Abate bloqueado coletivamente **não** consome sorteio de identidade | D5 diz a regra; nenhum caso afirma a posição do fluxo | **Não explícito** |
| **G2** Dois filtros diferentes sobre o mesmo abate dão a mesma posição do fluxo | PST "identity drawn for wasted drops"; nenhum caso compara dois filtros | **Parcial** |
| **G3** Pool independente da carga própria (mutante "capacidade líquida", mochila pesada; §5d item 1) | D3.1 diz a regra; nenhum mutante | **Não explícito** |
| **G4** Gerado = admitido + recusado pelo filtro + desperdiçado por capacidade (§5c, emenda 4) | PST separa `policy` e `over-capacity`; a igualdade não aparece como propriedade | **Parcial** |
| **G5** Saída voluntária não exposta na Fase 4 (§5d item 3) | D3.1 "no route, state or column is added now"; nenhum caso | **Não explícito** (basta uma varredura estática) |
| **G6** Penalidade de morte com bolsas semeadas na party (X11) | PXP3 emendada | **Indeterminado** pelo texto |
| **G7** Fixture com item **elegível à raridade** (um item não elegível não sorteia e esconderia G1/G2) | Não mencionado | **Não explícito** |
| **G8** Capacidade lida do nível gravado: o caso construído A (subida de nível **com o armazenamento no limite**) e o mutante "persisted-level dependence" (registro `7413300443`) | PST: partição em L−1, L, L+1, sem exigir o pool no limite nem plantar o mutante | **Parcial** |
| **G9** Partições **k ∈ {1, 5, 30}** no loot, na capacidade e no END (registro `7413300443`, "partition k=1/5/30"; RIP-0018 itens 4 e 6; RIP-0021 campo 17; RIP-0017) | Só o SUP5 fixa "1, 5 and 30"; PST, CAP e BLK dizem "1×T vs k×(T/k)" sem os valores | **Parcial** |
| **G10** A recusa por capacidade não suprime XP nem Gold elegíveis; só o loot recusado é desperdiçado (§5c, emenda 1) | PST "Gold always admitted"; nenhum caso afirma o XP com o armazenamento cheio | **Parcial** |
| **G11** Oportunidades de recompensa inelegíveis registradas à parte, sem sorteio (§5c, emenda 6), e Gold depositado + sem dono (abates bloqueados) = ΣG (RIP-0018 item 5) | Nem as regras nem a matriz citam o registro à parte (`grep -i ineligible`: 0); a metade do sorteio é o G1 | **Não explícito** |

**O1 (observação ao Diretor, I).** NC1–NC3 estão no bloco "Slice 5" da matriz. Mas o código que eles protegem (conservação, custódia, guarda) entra dormente no 4c, e o registro diz "RIP0018 tests from slice4". Plantar esses mutantes já no 4c protege o código desde que ele existe.

**Leitura (I).** G1–G11 são o que o laboratório vê como requisito ainda não explícito, ou explícito só em parte, na matriz candidata. Pelo registro `7416558359` ("no additional documentation cycle"), o laboratório não propõe incluí-los no PR #144. Cabe ao Diretor decidir se cada um é requisito, quando escrever o assignment de testes do 4a/4c e da fatia 5. O laboratório não escreve no GI.

### 6.3 Regras do texto candidato que o laboratório não exercitou
A matriz candidata já tem casos para todas (SUP6, BLK, CAP, REC1–14, STG); nenhuma pede experimento novo.
- **D8.3:** esgotamento de Stamina e morte do mesmo membro no mesmo tick dão MEMBER_DEATH.
- **D8.8:** precedência entre vários END no mesmo tick; "DIED beats every blocker".
- **D8.4:** suprimentos avaliados "at the end of the tick from durable values; no stored edge state". O detector do F-12-01 é coerente com isso: só compara o fim do tick anterior com o fim do tick atual.
- **D8.6, party:** latch persistido e `avail_{T−1}` recalculado de valores duráveis no início do span. Os achados do laboratório sobre esse ponto são o F-12-05 (deduplicação) e o F-12-06 (nível gravado, ZERO na queda); o modelo não gravava latch.
- **D8.6, solo:** latch `{capacityFor(level at the drop), free Loot Pouch spaces}`.
- **D12:** recuperação por venda e destruição (PDR-7).
- **D10/I9:** ordem das travas no banco real.

## 7. Dependências e pré-requisitos (ordem)
Cada passo traz a sua fonte; o que não tem fonte é (I).

1. **Documentos.**
   - Revisão do PR #144 no escopo atual: "Preserve ADR027/PR144 current review scope; no additional documentation cycle".
   - RIP-0016, 0008, 0007, 0009 e o resíduo do X1. Juntá-los num PR de docs é sugestão (I).
   - F-08-14: só triagem.
   - `PROJECT_STATE`: a reconciliação é do Diretor ("not a new blocker").
2. **GO de implementação do Diretor.** Hoje não há nenhum ("No… implementation GO", `7416558359`; ADR-027 §10).
3. **4a, 4b e 4c**, dormentes atrás de `MAX_RUN_ACTORS = 1`, com os testes da RIP-0018 ("RIP0018 tests from slice4"). Se a RIP-0012 for aprovada, entra antes de congelar goldens de party (X8, I).
4. **Portão D-4**, numa só campanha (X9, I):
   - RIP-0022 ("before slice5 activation");
   - perfil no offset 90;
   - RIP-0003/0004/0005 (i)/0010 ("conditional on actual profiling");
   - gate técnico e de desempenho da RIP-0012.
5. **RIP-0011**, se aprovada: "before relevant party map/activation".
6. **Fatia 5.**
   - Testes da RIP-0021 ("activation acceptance").
   - Recuperação PDR-7, com o conteúdo que satisfaz D12.2.
   - Medidas de party da RIP-0022 pelo caminho real.
   - Ativação.
7. **R5:** RIP-0001, 0002, 0014, 0015, e a RIP-0017 com `ASSIST_FRONTLINE` e as recomendações de formação. O R5 é sugestão das RIPs; o registro diz "R5/R6 ownership… retained".
8. **R6:** fórmulas `LOCKED`. As RIP-0006 e RIP-0013 só voltam se o PO reabrir.

## 8. Evidência de laboratório × evidência do GI, por RIP
| RIP | EV-lab | V-GI-main | V-GI-cand | GI-medido |
|---|---|---|---|---|
| 0018 | Sim (partição, conservação, negativos; modelos de liquidação e de concorrência) | Contrato antigo (regra D, fall-through) no `ed317a8b` | ADR-027 | Não |
| 0021 | Sim (custos, PDR-6 no rastro do motor, END por ressimulação) | Não existe | ADR-027 D8 | Não |
| 0022 | Banco **modelo** (1309 → 78 tx/s) | Harness D13 e S9 existem | Pré-requisito de ativação | **Não: é o objetivo** |
| 0017 | Sim (rato, party de 3) | Ordem de slot existe | — | Não |
| 0014, 0015, 0016 | Sim (rato; ML ilustrativo) | Slots atuais | — | Não |
| 0011 | Sim (sintético) | m11 existe | — | Não |
| 0012 | Sim (custo 1,1–3,7× no laboratório) | — | — | Não (D-4) |
| 0001, 0002 | Sim | 3d-β no `main` | — | Não |
| 0003, 0004, 0005 | Sim (EXP-02-2; não reproduz o D13) | Planejador atual | — | Não (D-4) |
| 0010 | **Não (H):** a versão por beat não foi medida | Planejador atual | — | Não (D-4) |
| 0007, 0008, 0009 | Leitura | Sim | — | Não se aplica |

O laboratório não pode afirmar nada sobre o GI quanto a:
- tempo real de trava, conexão e laço de eventos;
- erros de concorrência no Postgres real (40P01, 55P03);
- ganho real de qualquer otimização;
- tamanho de qualquer efeito de jogo com conteúdo além do rato.

## 9. Validação técnica restante
| Item | Dono | Como se fecha |
|---|---|---|
| Ordem dos eventos num abate (X4) e capacidade dinâmica (F-10-13) | Architect/Validar | Texto candidato D3.2/D5; casos PST (com o G8) |
| Forma do END (risco R1 do R&D-12; RIP-0021 campo 11) | Architect/Validar | Candidato D8.7: ressimulação truncada com verificação do prefixo, coerente com o F-12-02 |
| Deduplicação e rearme dos alertas (riscos R3/R7 do R&D-12) | Architect/Validar | Candidato D8.6 (latch) |
| ZERO na queda (risco R4 do R&D-12; X15) | Architect/Validar | Candidato CAP, com o tick asserido |
| Travas da guarda e da custódia (risco R5 do R&D-12) | Validar | D10/I9 e STG4/STG6/REC10 no banco real; o F-12-07 é só modelo |
| Medidas do D-4 (RIP-0022) e perfil no offset 90 | Diretor; executor a definir | Campanha antes da ativação da fatia 5 |
| Gate técnico e de desempenho da RIP-0012 | Diretor | Mesma campanha |
| G1–G11 e O1 | Diretor | Leitura (I) do registro `7416558359`: o laboratório não os propõe ao PR #144; onde entram é decisão do Diretor (por exemplo, no assignment de testes do 4a/4c e da fatia 5) |
| REQUIRES_EXPERIMENT de conteúdo: F-02-10, F-02-18, F-03-06, F-04-09, F-05-05, F-06-10, F-07-06, F-07-08, F-07-09, F-07-11, R-08-8; formação da RIP-0017 | Laboratório, só com autorização específica | Quando houver conteúdo além do rato ou o kernel real (T8) |

## 10. Handoff priorizado
A ordem preserva as prioridades aprovadas e a sequência do RD-11 §8, aceita às 15:53. A prioridade dentro de cada passo é leitura (I).

| # | O quê | Fonte da posição |
|---|---|---|
| 1 | Revisão do PR #144 no escopo atual, sem ciclo novo | `7416558359` |
| 2 | PR de docs com as RIP-0016, 0008, 0007, 0009 e o resíduo do X1; decisão técnica das RIP-0001/0002 e da RIP-0011 (i) | RD-11 §8 etapa 0 (0008, 0016, 0007, X1, técnica das 0001/0002); RD-11 §4 para a 0009 ("Antes da fatia 5"); RD-11 §8 etapa 2b e "RIP0011 before relevant party map/activation" para a 0011. Pô-las juntas na posição 2 é (I): não custam medida |
| 3 | Com o GO: 4a–4c com os testes da RIP-0018, levando G1–G11 e O1 à decisão do Diretor | "RIP0018 tests from slice4" |
| 4 | Campanha do D-4: RIP-0022, perfil, RIP-0003/0004/0005 (i)/0010 e gate da RIP-0012 | "before slice5 activation"; "conditional on actual profiling" |
| 5 | Fatia 5: testes da RIP-0021, medidas de party da RIP-0022, PDR-7 e ativação | "RIP0021 activation acceptance" |
| 6 | R5: RIP-0001, 0002, 0014, 0015, 0017 | "R5/R6 ownership… retained" |
| 7 | Pesquisa futura, só com autorização específica: REQUIRES_EXPERIMENT de conteúdo | Mensagem de 15:53 |

## 11. Limites
- Este documento consolida; não mede nada.
- A matriz do ADR-027 é **candidata** (PR em rascunho) e pode mudar.
- O cruzamento do §6.2 é leitura do laboratório sobre o texto em inglês, não execução de teste. "Coberto" quer dizer que o caso está escrito na matriz, não que exista ou passe.
- O §6.2 conferiu só os requisitos dos campos 17 das RIP-0018 e RIP-0021 e o delta; não pretende cobrir o resto da matriz.
