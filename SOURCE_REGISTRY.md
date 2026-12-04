# SOURCE_REGISTRY — fontes do laboratório

Verificado em 2026-12-02 (UTC) por `git clone --depth 1` público, sem `gh` e sem autenticação.
Clones locais em `/home/user/research-local/sources/` (disco efêmero); recompor com
`sources/recompose.sh`. Evidência bruta: `evidence/RD-00/source_heads.txt`.

## Fontes adquiridas

| ID | Repositório | Commit fixado | Data do commit | Licença (verificada) | Linguagem | Papel na pesquisa |
|---|---|---|---|---|---|---|
| S1 | https://github.com/mCodex/nExBot | `19632d414405e0e9087a11492e39274b14bdfa2d` | 2026-07-15 | **AMBÍGUA** — README declara MIT (badge e link para `LICENSE`), mas **não existe arquivo de licença** no repositório nem em nenhum dos 371 commits do histórico | Lua 5.1 (~57 mil linhas fora de testes, 195 arquivos) | Bot moderno: targeting, movimento/kiting, heal, cavebot, containers, loot, follow de party |
| S2 | https://github.com/OTCv8/otclientv8 | `aacfe3f1fe4bcadb5a34ff1f36263e1c96b3dd32` | 2023-02-26 | MIT (`LICENSE`) | Lua + **binários** pré-compilados (`.exe`, `.dll`, `.apk`, `otclient_linux`, `otclient_mac`) | Cliente; módulo `game_bot` com vBot 4.7/4.8 e cavebot 1.3 (`modules/game_bot/default_configs/`) — o host em que o nExBot roda |
| S3 | https://github.com/opentibiabr/canary | `666a60f6fef803b043cbaf1c7b5fab219da9bfa9` | 2026-11-05 | **GPL-2.0** (`LICENSE`) | C++20 + Lua (~143 mil linhas `.cpp` em `src/`) | Servidor de referência atual: IA de monstro, A*, combate, party, containers, dispatcher |
| S4 | https://github.com/otland/forgottenserver | `1561fa91d0a0a879dd90792a87f82ea31083de03` | 2026-09-29 | **GPL-2.0** (`LICENSE`) | C++ + Lua | Ancestral do Canary; arquitetura mais simples (dispatcher + scheduler clássicos) para comparar |

## Fontes adicionais descobertas e adquiridas

| ID | Repositório | Commit fixado | Data | Licença | Por que foi adicionada |
|---|---|---|---|---|---|
| S5 | https://github.com/OTCv8/otcv8-dev | `3d32139512cc4576b105682c3579f18fe0d534e4` | 2023-02-27 | MIT (`LICENSE`) | O S2 só traz Lua e binários; o **C++** do OTCv8 (o `Map::findPath` que o vBot/nExBot chamam) está aqui. O README do S2 aponta para ele. |
| S6 | https://github.com/opentibiabr/otclient (OTCR) | `734046038328d05683b56cb090e82f220355aaa6` | 2026-12-02 | MIT (`LICENSE`) | Segundo host suportado pelo nExBot (adaptador `core/acl/adapters/opentibiabr.lua`); `Map::findPath`, `newFindPath`, `findPathAsync`, `findEveryPath` atuais |
| S7 | `Hokz/canary` @ `f6b81a855aa8e7e34cb98821ceb39ff97e3afa4e` (objeto obtido pela rede de forks de S3) | — | 2026-09-18 | GPL-2.0 | **É a baseline oficial do Global Idle** (`docs/REFERENCES.md`, todos os `*_CANARY_SOURCE_MAP.md`). Não é ancestral do S3 atual: o fork diverge (ver F-00-06). Lido só como objeto git, sem `gh` (fora do escopo autorizado). |

| S8 | **vBot 4.8** (fonte formal por decisão do Diretor, 2026-12-02) — `modules/game_bot/default_configs/vBot_4.8/` dentro de S2 @ `aacfe3f1` | (o de S2) | 2023-02-26 | MIT no nível do repositório S2; arquivos sem cabeçalho de licença, `vBot/vlib.lua:1` diz "Author: Vithrax" | Predecessor direto do nExBot; targetbot/cavebot em Lua. Reuso de código só com aprovação do PO e confirmação da autoria |

## Decisões do Diretor sobre fontes (2026-12-02, aceite do R&D-00)

1. `Hokz/canary@f6b81a85` (S7) é a **referência primária histórica de regras**.
2. Canary atual (S3) e TFS (S4) servem para alternativas e divergências.
3. Regras `LOCKED` do Global Idle continuam autoritativas.
4. Experimentos isolados podem importar o motor puro do GI do snapshot local, sem banco, rede ou modificação de produção.
5. vBot é fonte formal (S8).
6. edubart/otclient só se tecnicamente necessário.
7. Licença do nExBot segue não resolvida: só conceitos, nenhum reuso de código.

## Snapshot do Global Idle (somente leitura)

| Campo | Valor |
|---|---|
| Repositório | `Hokz/Global-Idle` (privado) |
| Commit | `112a753fc32d7ededecfd3a4f82595e1bddad172` (= `origin/main` em 2026-12-02, merge do PR #131) |
| Tree | `a0384dfeb59f3c1a6bb7df661184839af0d49ba0` |
| Local | `/home/user/research-local/gi-snapshot` (clone `--no-hardlinks`, `HEAD` destacado, `chmod -R a-w`) |
| Regra | Nunca sai desta máquina para serviço externo; nada é escrito no repositório de produção |

## Candidatas registradas, não adquiridas (decidir na fase que precisar)

| Candidata | Licença declarada | Fase | Motivo |
|---|---|---|---|
| https://github.com/edubart/otclient | MIT | R&D-02 | Origem do `findPath` comum a S5/S6; útil para isolar o que o OTCv8 mudou ("A* que na prática é Dijkstra") |
| vBot (dentro de S2) | coberto pelo MIT do S2 (autoria de terceiros nos scripts; confirmar cabeçalhos) | R&D-01/03/05 | Predecessor direto do nExBot; mede o que o nExBot acrescentou |
| Literatura de threat/aggro de MMOs (ex.: documentação pública de tabelas de ameaça) | — | R&D-07 | Alternativa ao modelo de alvo do Tibia; só como referência conceitual, sem código |

## Notas de licença (resumo — detalhes em `studies/RD-00_ARCHITECTURE_MAP.md` §6)

- **GPL-2.0 (S3, S4, S7):** permitido estudar e citar com paráfrase. Copiar ou traduzir código para
  o Global Idle tornaria o trabalho derivado — **proibido** sem decisão explícita do PO e revisão
  jurídica. O Global Idle já segue esta regra: `docs/REFERENCES.md` diz que o código do Canary não é
  importado, e `packages/game-engine/src/kit.ts` declara que as expressões são reescritas, não
  copiadas.
- **MIT (S2, S5, S6):** reuso possível com aviso de copyright, mas ainda exige aprovação do PO.
- **S1 sem licença efetiva:** tratar como "todos os direitos reservados" para fins de cópia.
  Estudar ideias é permitido; reproduzir código não. Escalonar se alguma proposta depender de
  trecho literal.
- **Binários de S2:** nunca executar.
