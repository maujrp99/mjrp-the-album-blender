# Plan — Feature F99: Fonte de ranking própria, criada conversando com a IA · Spec: [[spec]]
**Approved**: pendente (em esboço; a fatia 1 foi construída com as três decisões do MJRP de 2026-11-25 10:07)

## Architecture Approach
Parte da proposta `design/proposals/f92-own-algorithms/architecture-proposal.md` (ramo `wip/f92-own-algorithms-proposal`), opção A, decidida pelo MJRP em 2026-11-25 10:07 («Sim, sim, sim para a fonte com IA»): a fonte é **dados numa linguagem fechada** (`lang: 1`), lida por **um intérprete só** e conferida por **um validador só**; a IA sugere a definição no servidor, nunca código. O que a linguagem não disser segue pelo caminho de hoje (mudança no repositório). A crítica separada (`reports/audits/2026-11-25-mjrpalbumblender-v0-architecture-critique-f99.md`, ramo `claude/f99-architecture-critique`) não achou bloqueio e pediu correções na fatia 1; estão aplicadas aqui (ver «Technical Design»).

## Delivery slices
| Fatia | O que traz | Estado |
|---|---|---|
| **1 · A linguagem, sem tela e sem IA** | a linguagem `lang: 1`, o validador, a leitura dos sinais, o intérprete, o teste dourado da «equilibrada», o teste de determinismo | construída no ramo `claude/f99-source-language` |
| **2 · A tela do Painel** | o chat e a prévia numa série de exemplo, salvar a fonte em `published/sources`; a linguagem `lang: 1` está congelada | construída no ramo `claude/f99-chat-and-recipes` (sem o editor à mão: o protótipo aprovado não tem) |
| **3 · O rascunho com IA, sem tela** | a rota no servidor, com saída estruturada e validada | construída no ramo `claude/f99-ai-draft-route` (antes da fatia 2: a tela vai encontrá-la pronta) |
| **4 · A fonte nas receitas** | a fonte salva como fonte do ranking no construtor (`source: 'own:<id>'`); o site lê as fontes só quando uma receita usa uma; a receita com fonte indisponível avisa e não gera | construída no ramo `claude/f99-chat-and-recipes` |

## Technical Design
| Módulo | O que é | REQ |
|---|---|---|
| `shared/content/rankingSource.js` (novo) | a linguagem `lang: 1` (só dados), o validador único `validateRankingSource`, a «equilibrada» escrita na linguagem (`BALANCED_AS_SOURCE`) e o que uma definição diz a quem gera: `signalsReadBy`, `enrichmentSourcesOf`, `trackHasData` | 03 |
| `public/js/ranking/trackSignals.js` (novo) | a leitura dos sinais do álbum: `signalRowsOfAlbum(album)` devolve uma linha por faixa, na ordem da lista base, cada sinal um número ou `null` | 03 |
| `public/js/ranking/DeclarativeRankingStrategy.js` (novo) | o intérprete único: `orderBySource(definição, linhas)`, puro; e a classe que faz de uma fonte uma estratégia de ranking como as outras | 03 |
| `public/js/ranking/index.js` | a porta `createOwnRankingStrategy(definição)`, que carrega o intérprete tarde (fora do primeiro carregamento) e recusa a definição inválida | 03 |
| `test/fixtures/ranking-source/balancedGoldenSample.js` (novo) | a amostra dourada, com nome: os 11 álbuns feitos à mão de `test/fixtures/golden-core/` mais 5 álbuns próprios, um por caso | 03 |
| `test/ranking/`, `test/shared/content/`, `test/architecture/rankingSourceIsData.test.js` | o teste dourado, o de determinismo, a tabela de significados, o validador e os sensores | 03 |

### As fatias 2 e 4 (ramo `claude/f99-chat-and-recipes`)
| Módulo | O que é | REQ |
|---|---|---|
| `shared/content/rankingSources.js`, `shared/data/PublishedSourcesRepository.js`, `firestore.rules` (`validSources`) | o documento `published/sources`: o leitor único (cada fonte por si, a recusada sai sozinha), o salvar de uma fonte e a regra do banco | 03, 04 |
| `public/js/screens/admin/SourceScreen.tsx`, `useSources.ts`, `sourceDraft.ts`, `sourceModel.ts`, `sourceSample.ts`, `sourcesStore.ts` | a tela: a conversa, a regra em palavras, as recusas e as falhas, a prévia em três álbuns fixos, salvar | 01, 02, 03 |
| `shared/content/recipeDefinition.js`, `recipes.js` | a receita aponta a fonte por `own:<id>`; as receitas lidas receita a receita (a crítica da ADR-0025, achado 1) | 04 |
| `public/js/models/ownSources.js`, `services/content/ownSources.js`, `services/content/recipeCatalog.js`, `algorithms/recipeCatalog.js`, `selectByBlocks.js`, `services/PlaylistGenerationService.js` | a fonte na geração: lida só quando uma receita usa uma, a faixa sem dado nunca conta, a fonte indisponível recusa a geração com nome | 04 |

Decisões do agente nestas fatias (revisáveis): cada «Salvar fonte» numa conversa nova cria uma fonte nova, e salvar de novo na mesma conversa sobe a versão da mesma fonte; uma fonte nunca é apagada; o teto é de 20 fontes; a playlist guardada não muda quando a fonte é salva de novo (ela guarda as faixas, e a versão da fonte que a ordenou); a receita cujo `recommended` foi recusado sozinho passa a marca para a primeira receita visível.

### A linguagem `lang: 1`
`{ lang: 1, kind: 'order', keys: [ { signals, direction, missing? } ] }` — de 1 a 6 chaves; em cada chave, de 1 a 3 sinais em cadeia de reserva, o sentido (`asc`, `desc`) e o que fazer com a faixa sem nenhum dos sinais (`missing`: `last`, o padrão; `first`; ou um número que ela vale, entre −1.000.000 e 1.000.000). O tamanho de uma definição se mede só por esses limites: não há outra medida de complexidade.

**Sinais (lista fechada, os sete que o app já tem):** `albumPosition` (posição no álbum), `duration` (duração, em segundos), `ownRank` (posição no ranking próprio de quem gera), `spotifyPopularity` (popularidade no Spotify), `acclaimRank`, `acclaimRating` e `acclaimScore` (posição, nota e pontuação no ranking de aclamados). Cada sinal diz de qual enriquecimento vem (`needs`).

**A «equilibrada» na linguagem, escrita a partir do código, regra por regra:** `[ acclaimRank asc, faltante = last ; acclaimRating depois spotifyPopularity, desc, faltante = −1 ]`; o empate que sobra é a ordem da lista base. São as duas regras vivas de `BalancedRankingStrategy.rank`.

### Tabela de significados (um teste por linha, em `test/ranking/DeclarativeRankingStrategy.test.js`)
| # | Regra |
|---|---|
| S1 | o valor de uma chave é o primeiro sinal da cadeia que a faixa tem |
| S2 | faltante `last` (padrão): a faixa sem dado vem depois de todas, nos dois sentidos |
| S3 | faltante `first`: a faixa sem dado vem antes de todas, nos dois sentidos |
| S4 | faltante como número: a faixa sem dado vale esse número |
| S5 | empate numa chave: decide a próxima chave |
| S6 | empate em todas: fica a ordem da lista base, que o sentido nunca inverte |
| S7 | duração 0 e pontuação de aclamados 0 são «sem dado» (`null`), não um valor |
| S8 | álbum de uma faixa: a própria faixa; álbum vazio ou ausente: nada |
| S9 | sinal ausente é `null`, nunca 0; todo sinal é um número finito ou `null` |
| S10 | as linhas vêm na ordem da lista base do álbum (por aclamados, senão a consolidada, senão as faixas) |
| S11 | `ownRank` é do ranking de quem gera: outro ranking, outra ordem; sem ranking, sem dado |
| S12 | o que entrou não muda: nem as linhas, nem a definição |

### Recusa, nunca troca calada
O validador recusa a definição **inteira**, com uma mensagem por falha (`field`, `reason`, `message`); o intérprete devolve a mesma recusa e nenhuma ordem; a classe e a porta `createOwnRankingStrategy` lançam `RankingSourceRefused` com os motivos. Uma fonte própria recusada nunca vira a «equilibrada» (o que `createRankingStrategy` faria com um nome desconhecido). A receita que usa uma fonte recusada fica indisponível com aviso: isso é do registro de fontes, na fatia 4.

### O que sobe `lang`
Toda mudança no que uma definição pode dizer ou na ordem que ela dá: sinal, forma, campo ou valor novo. Um leitor lê a sua `lang` e as anteriores; uma definição de `lang` maior é recusada inteira com o motivo `unknown_version` («este site lê até a versão 1: recarregue»), com teste de uma definição «do futuro». A `lang: 1` está congelada desde a fatia 2 (o Painel salva fontes): o vocabulário e o significado de cada sinal (`RANKING_SIGNALS`, `RANKING_SIGNAL_RULES`, com a tabela escrita à mão em `test/ranking/trackSignals.byHand.test.js`).

### A rota de rascunho (fatia 3)
`POST /api/admin/ranking-sources/draft`, atrás da porta do administrador (`guards.admin`) e de um limite próprio (`RANKING_DRAFT_CALLS_PER_HOUR`, 40 por hora, e um teto por dia, `RANKING_DRAFT_CALLS_PER_DAY`, 50 por dia civil de America/Sao_Paulo, com a razão `daily-draft-limit-reached` que o chat mostra). Não grava nada: salvar é do Painel, depois da prévia.

| Módulo | O que é |
|---|---|
| `server/lib/claude/claudeMessages.js` (novo) | o único arquivo do servidor que conhece o SDK da Anthropic e lê `ANTHROPIC_API_KEY` (o segredo da tradução da F82, o mesmo nome); uma tentativa, com prazo; as falhas do provedor viram falhas com nome. A tradução passa a pedir por ele |
| `server/lib/rankingSourceDraft/claudeSourceDrafter.js` (novo) | o pedido ao modelo: a instrução e a forma da resposta (`output_config.format`, JSON Schema) montadas das constantes da linguagem; modelo `claude-opus-5-5` (`RANKING_DRAFT_MODEL` troca), esforço baixo, prazo de 30 s |
| `server/lib/services/rankingSourceDraftService.js` (novo) | o que pode ser pedido e a resposta; julga com `validateRankingSource` o rascunho enviado (antes de pedir) e a resposta da IA (depois) |

**O pedido:** `{ message, draft? }` — `message` até 2.000 caracteres (acima: 413 `message-too-long`); `draft` opcional, a definição de agora, até 4.000 caracteres como texto.
**A resposta (200):** `{ status: 'drafted', definition, explanation, reads, waitsFor }` ou `{ status: 'refused', from, why, errors, unmet, explanation }`, com `why` numa lista fechada: `out_of_language` (a IA diz que o pedido não cabe; `unmet` diz cada coisa), `not_in_language` (o validador recusou a definição, do rascunho ou da resposta; `errors` diz por quê), `unknown_version` (a definição é de uma `lang` mais nova que a deste servidor: recusada inteira, dita à parte).
**As falhas (nunca uma recusa, nunca uma definição):** `draft-not-configured` (sem chave no servidor), `credit-exhausted`, `service-unavailable` (inclui o prazo), `draft-unusable` (a resposta veio recusada, cortada ou fora da forma), `too-many-requests`, `session-expired`, `not-an-administrator`, `invalid-request`.
**O que a IA vê:** as palavras dele e a definição de agora já validada; nenhum álbum, nenhuma faixa, nenhuma pessoa. **O registro:** uma linha por pedido (a resposta, o tempo, o tamanho), nada do texto.
**A forma pedida ao modelo não diz os limites** (quantas chaves, quantos sinais, a faixa do número): a API não aceita esses limites num esquema, e eles são do validador de qualquer jeito.

Decisões do agente na fatia 3 (revisáveis):
- **O modelo padrão é o `claude-opus-5-5`**, maior e mais caro por chamada que o da tradução (`claude-haiku-5-5`); `RANKING_DRAFT_MODEL` troca sem publicar código. A escolha de custo é do MJRP.
- **Sem a troca automática de modelo quando o modelo se recusa a responder** (um recurso em beta da API): a recusa vira `draft-unusable` e ele pede de novo.
- **Uma mensagem por pedido**, mais a definição de agora: a conversa inteira não viaja. Se a tela precisar do histórico, é mudança do contrato.
- **A recusa é uma resposta 200** (`outcome: not_found`), porque o chat a mostra; só «não deu para perguntar à IA» é erro.

### Decisões do agente nesta fatia (revisáveis pelo MJRP)
- **A lista de sinais são os sete que o app já tem**, e não só os três citados na decisão 2 (posição no álbum, duração, a nota dele): sem a posição e a nota de aclamados e sem a popularidade do Spotify a «equilibrada» não cabe na linguagem, e a prova da fatia 1 é essa. A decisão 2 foi lida como «nenhum sinal novo».
- **A forma por pesos (`score`) saiu da fatia 1.** A prova da «equilibrada» não a usa, e a crítica pediu casos próprios ou a retirada. Entra quando tiver uso, com a sua tabela (empate, álbum de uma faixa, pesos inteiros ou decimais).
- **`ownRank` fica como está no código:** é a posição no ranking próprio de **quem gera a playlist**, não uma nota e não de quem criou a fonte. Uma fonte publicada que o leia dá ordens diferentes a pessoas diferentes; «mesma fonte, mesmos álbuns, mesma ordem» vale por pessoa. A pergunta está com o MJRP.
- **A leitura dos sinais parte do que `BalancedRankingStrategy` devolve**, e essa classe não foi tocada: a escolha da lista base, a cadeia da nota e os dados do Spotify continuam dela. Tirar isso para um passo próprio fica para depois que o teste dourado estiver na `main` segurando as duas.

### Defeito achado, não consertado aqui
A terceira regra de `BalancedRankingStrategy.rank` compara `normalizedScore`, campo que a faixa transformada nunca tem (`TrackTransformer.toCanonical` só guarda `acclaimScore`): vale sempre 0 e nunca decide. A definição da proposta (§ 4), com `acclaimScore desc` como terceira chave, **não** dá a ordem de hoje (há um teste que mostra a diferença). Consertar a regra muda a «equilibrada» em produção: é outra decisão.

### O que a linguagem não exprime
- valores que não são número: uma posição ou uma nota escrita como texto não numérico é «sem dado» na linguagem; na classe de hoje vira comparação sem resultado definido (a nota escrita como número em texto, como `'79'`, dá a mesma ordem nos dois);
- soma de sinais com pesos (a forma `score`, fora desta fatia);
- a distribuição entre playlists (serpentina, cascata): segue código, por decisão da proposta.

## Dependencies
F92 (o construtor de receitas e o motor de seleção `selectByBlocks`, onde a fonte entra na fatia 4), F82 (o Painel e a leitura de `published/*`), ADR-0024 (o CMS nunca liga código), emendada pela ADR-0025 (em `Proposed`, esperando a crítica e o aceite do MJRP). A fatia 1 não depende de nenhuma delas: não tem tela, não lê nem grava no banco.

## Documents Consulted
`design/proposals/f92-own-algorithms/architecture-proposal.md` (ramo `wip/f92-own-algorithms-proposal`); `reports/audits/2026-11-25-mjrpalbumblender-v0-architecture-critique-f99.md` (ramo `claude/f99-architecture-critique`); `docs/log.md` (2026-11-25 10:07); `public/js/ranking/BalancedRankingStrategy.js`, `UserRankingStrategy.js`, `index.js`; `public/js/transformers/TrackTransformer.js`; `public/js/models/recipeSources.js`, `sameTrack.js`; `public/js/algorithms/selectByBlocks.js`; `shared/content/recipeDefinition.js`; `test/fixtures/golden-core/inputs/handmade.js`; `test/architecture/noDeadModules.test.js`, `coreStaysPortable.test.js`, `lazyOnlyAtTheRoute.test.js`.
Declarações: `docs/specs/arch.md` (o intérprete e a leitura dos sinais) e `data-model.md` (a linguagem; o documento das fontes, na fatia 2): atualizados no fecho.

## Risks & Considerations
- **A prova divide a leitura dos sinais com a classe de hoje.** O teste dourado compara duas ordenações independentes sobre os mesmos sinais; um erro no enriquecimento (lista base, cadeia da nota) passaria nas duas. Aceito nesta fatia para não tocar na classe; a amostra tem asserções de que cobre cada caso, para a prova não passar vazia.
- **A linguagem publicada vira contrato.** Só congela na primeira fonte salva (fatia 2); depois, toda mudança sobe `lang`.
- **Pontuação de aclamados 0 é lida como «sem dado»**, porque o enriquecimento de hoje escreve 0 onde não há pontuação e os dois casos não se distinguem. Uma pontuação real igual a 0 fica sem dado.
- **`ownRank` muda por pessoa** (acima): a prévia do dono pode diferir do que o visitante recebe.
- **O intérprete carrega tarde** (`import()` na porta das estratégias). Quando a fatia 4 o ligar à geração, o carregamento tardio precisa de tratamento da falha de rede e do site antigo (a regra do F64 para arquivos que sumiram).
- **Regra «a faixa tem dado»:** hoje é «tem ao menos um dos sinais que a definição lê». O motor de blocos (`selectByBlocks`) tem a sua tabela por nome de fonte; juntar as duas é da fatia 4.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-03 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-04 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
