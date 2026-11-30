---
type: architecture-audit
subject: "ADR-0018 · modularização fina dos serviços (serviço orquestrador, subserviços, serviço de armazenamento compartilhado)"
feature: F38
project: MJRP_AlbumsBalancedPlaylists_v0
moment: decision
judged: "2026-11-25 10:48"
who_judged: separate-agent
verdict: can-go
p0: 0
p1: 2
p2: 3
hygiene_notes: 5
human_decisions: 0
status: closed
supersedes: "none"
closed_by: "ADR-0018 aceita pelo MJRP, 2026-11-30 19:29"
---

# Architecture audit — ADR-0018 · modularização fina dos serviços · 2026-11-25 10:48

> Momento: decisão (ADR em `Proposed`), com os checks de marco para a deriva, porque a decisão já foi construída (Sprint 19, janeiro de 2026)
> Objeto: `docs/decisions/0018-fine-grained-services.md` e o código que ela nomeia (`public/js/services/`) · Critérios: as regras técnicas de architecture-review (IDs com nome)
> Quem julgou: agente separado — só a skill, a ADR e o código; não escreveu a ADR
> Não conferido: `info-arch.md`, `data-model.md`, `PRINCIPLES.md` e `VISION.md` não foram lidos; `arch.md` e `constitution.md` só por busca; a suíte não foi rodada (a cópia não tem `node_modules`)
> Auditoria anterior: nenhuma sobre este objeto
> O sensor `adr_header_check.py` passou (a ADR é anterior a 2026-10-26: sem linha de aceite exigida).

## Veredito
**Pode ir ao aceite só depois de duas correções (nenhum P0, dois P1).** O padrão em si é bom e metade dele existe no código (`PlaylistHistoryService`, `StorageService`, o serviço de sincronização do usuário). O que falha: o número que a ADR promete (orquestrador com menos de 200 linhas) não tem sensor e hoje é falso (o `PlaylistsService` tem 565), e o «invólucro único do `localStorage`» é um entre vários acessos diretos. A ADR é técnica: o aceite é do tech lead (agente), que exige P1 zero. O caminho mais barato é o redator reescrever o registro curto, dizendo o que vale hoje.

## Vetos
| Veto | Resposta | Evidência (uma linha) |
|---|---|---|
| VT-01 banco compartilhado | não se aplica | a decisão reorganiza módulos de um só processo (o navegador); não cria armazenamento |
| VT-02 cadeia síncrona sem timeout | não se aplica | nenhuma chamada externa entra pela decisão |
| VT-03 mensageria sem DLQ | não se aplica | não há fila |
| VT-04 sem traces | não se aplica | um processo só |
| VT-05 mutação destrutiva de schema | não se aplica | nenhum schema muda |
| VT-06 SDK de terceiro no domínio | passa | os subserviços não importam SDK; o `PlaylistsService` chega ao Firestore por `repositories/firestoreStore.js` e `@shared/data` (linhas 17-18) |

## Achados
| # | Regra | Sev | O achado, em uma linha | Dono |
|---|---|---|---|---|
| 1 | GV-03 Guias são caros, sensores são baratos | P1 | «Orquestrador com menos de 200 linhas» não tem sensor e é falso hoje: 565 linhas | mjrp-designing-architecture · corrigir agora |
| 2 | IV-04 Padrões com endereço | P1 | O «invólucro único do `localStorage`» é usado por dois serviços; outros arquivos falam com o `localStorage` direto, e há uma segunda porta | mjrp-designing-architecture · corrigir agora |
| 3 | AD-14 Restrições respeitadas (deriva) | P2 | O `UserMigrationService` não existe: a lógica mora em `services/auth/UserSyncService.js`; a convenção de nomes não é seguida pelos módulos novos | mjrp-recording-decisions · corrigir agora |
| 4 | AD-05 Escrutínio das consequências | P2 | Um só lado negativo (profundidade do grafo); nada sobre operação nem custo | mjrp-recording-decisions · adiar |
| 5 | IV-08 Sem falha silenciosa | P2 | `StorageService.load` devolve o valor padrão quando a leitura falha: quem chama não distingue «falhou» de «não havia» | mjrp-implementing-tasks · vigiar |

### 1 · GV-03 Guias são caros, sensores são baratos · P1
- **Âncora:** ADR § Consequences («Orchestrators return to < 200 LOC») · `public/js/services/PlaylistsService.js` (565 linhas) · `eslint.config.mjs` linha 102.
- **Evidência:** a ADR nasceu porque o `PlaylistsService` tinha 360 linhas; depois da extração ele tem 565. `SpotifyService` 369, `SpotifyAuthService` 328, `SeriesService` 250. O único limite com sensor é a complexidade por função (10); nenhum teste mede o tamanho ou o número de responsabilidades de um serviço.
- **Critério:** IV-02 SRP e módulo pequeno, que a ADR quis guardar.
- **Custo se ficar:** o «serviço deus» que a ADR quis evitar cresceu 57% depois dela, sem ninguém ser avisado; cada função nova no serviço fica mais cara de testar e de mover para `shared/` (F78, Ref-B).
- **Check de aceite:** Existe um teste que falha quando um arquivo de `services/` passa do limite escrito na ADR, ou a ADR deixou de prometer o número? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · corrigir agora: escolher entre o sensor e tirar o número.

### 2 · IV-04 Padrões com endereço · P1
- **Âncora:** ADR § Decision, item 3, e «`StorageService`: a unified wrapper for `localStorage` side-effects» · `public/js/services/infra/StorageService.js`.
- **Evidência:** só `PlaylistsService`, `SeriesService` e `playlistsWiring.js` usam o `StorageService`. Falam direto com o `localStorage`: `controllers/SeriesController.js` (linhas 52-63, 345, 353, 458), `controllers/InventoryController.js` (138, 289), `services/SpotifyAuthService.js` (os tokens do Spotify, 90-323), `i18n/t.js` (112); e `services/content/contentWiring.js` (14-16) monta uma segunda porta de armazenamento, própria.
- **Critério:** IV-05 ETC e DRY: o mesmo padrão em dois endereços.
- **Custo se ficar:** trocar o armazenamento (ou levá-lo ao app do celular, que não tem `localStorage`) pede mexer em vários arquivos, não em um; o próximo engenheiro não sabe qual dos dois caminhos é o certo.
- **Check de aceite:** A ADR diz qual é o endereço do acesso ao `localStorage` e o que fica de fora dele, e um teste acusa um acesso direto novo? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · corrigir agora (decidir o alcance; a mudança de código, se houver, é de `mjrp-implementing-tasks`).

### 3 · AD-14 Restrições respeitadas (deriva) · P2
- **Âncora:** ADR § Target Refactoring e § Notes · `public/js/services/auth/UserSyncService.js`, `public/js/services/SeriesService.js` linhas 54-63.
- **Evidência:** a migração de visitante para usuário é `userSync.migrateSeries`, não um `UserMigrationService`. Os módulos novos não seguem `[Domain][Responsibility]Service`: `SavedPlaylistsReader`, `playlistsWiring`, `publishedContentReader`, `adminAccess`.
- **Custo se ficar:** quem lê a ADR procura um arquivo que não existe; a convenção escrita não é a praticada.
- **Check de aceite:** Cada serviço que a ADR nomeia existe com esse nome, ou a ADR nomeia os que existem? S/N
- **Dono · recomendação:** `mjrp-recording-decisions` · corrigir agora (junto com os achados 1 e 2).

### 4 · AD-05 Escrutínio das consequências · P2
- **Âncora:** ADR § Consequences, «Negative».
- **Evidência:** um item só, técnico. Não diz o custo de manter a montagem (quem instancia cada subserviço) nem o de testar o orquestrador com os subserviços trocados.
- **Custo se ficar:** baixo; a decisão já foi paga.
- **Check de aceite:** As consequências negativas falam das três dimensões (técnica, operação, custo)? S/N
- **Dono · recomendação:** `mjrp-recording-decisions` · adiar.

### 5 · IV-08 Sem falha silenciosa · P2
- **Âncora:** `public/js/services/infra/StorageService.js`, `load` (linhas 33-41) e `save` (16-25).
- **Evidência:** a leitura que falha (texto corrompido, armazenamento bloqueado) escreve no console e devolve o valor padrão, igual a «não havia nada»; a ADR vende isso como «redução de try-catch».
- **Custo se ficar:** um rascunho de playlists perdido aparece como «não havia rascunho»; só o console sabe.
- **Check de aceite:** Quem chama `load` consegue distinguir «falhou» de «não havia», com um teste? S/N
- **Dono · recomendação:** `mjrp-implementing-tasks` · vigiar.

Não se aplica: MA-04 FinOps (sem custo variável); DD-01…03, CM-01…03, RS-01…03 (sem dado novo, fila, cache ou segundo processo); AD-03 SPOFs mapeados (um processo).

## O que está bom, manter
- A extração do histórico: `services/playlists/PlaylistHistoryService.js`, injetado no `PlaylistsService` (linhas 42, 59), com teste próprio.
- A injeção pelos construtores e o arquivo de montagem (`playlistsWiring.js`): os subserviços se trocam nos testes.
- As duas alternativas recusadas (mixin, serviço monolítico) são reais: o projeto teve as duas.

## Análise estrutural
| Componente | Camada (medida) | Observação / achado |
|---|---|---|
| `PlaylistsService` | Casos de uso | orquestra; grande demais para o que a ADR promete (1) |
| `PlaylistHistoryService` | Casos de uso | uma responsabilidade; bom |
| `StorageService` | Adaptador | endereço parcial do `localStorage` (2, 5) |
| `UserSyncService` | Casos de uso | o nome da ADR é outro (3) |

Direção das dependências: nada aponta para fora no que a decisão cria.

## Recomendações
1. Corrigir agora: o registro passa a dizer o que vale hoje, com o limite de tamanho medido por um teste ou sem número (1), o alcance do `StorageService` (2) e os nomes reais (3).
2. Vigiar: a leitura que falha no `StorageService` (5).
3. Adiar: as consequências nas três dimensões (4).

## Higiene da decisão
- AD-12 Nada aplicado antes do aceite: a decisão está construída desde janeiro de 2026 e a ADR segue `Proposed` — quem age: o tech lead, no aceite.
- AD-06 Premissas verdadeiras: «`PlaylistsService` (360 LOC)» é o número de janeiro; hoje são 565 — quem age: o redator.
- AD-09 Critério de custo de mudança: a ADR não diz o critério da escolha — quem age: o redator.
- GV-05 Critério de saída declarado: não há critério binário de «pronto» — quem age: o redator.
- A linha `Deciders` cita o MJRP e um agente de outra ferramenta, sem a evidência do aceite e sem a linha `Acceptance` (o formato é anterior ao sensor) — quem age: o redator, ao reescrever.

## Decisões do humano
- Nenhuma. A ADR é técnica; o aceite é do tech lead (agente), depois dos achados 1 e 2.
