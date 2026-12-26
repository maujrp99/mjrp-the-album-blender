# Data Model: mjrp-the-album-blender (Album Blender v0)

> Escrito em 2026-10-28 (conform do harness) **do que o código grava e lê**, não do ideal. Fontes: `docs/manual/05_Backend_Data_Schema.md` e `32_Data_Schema_Reference.md` (a forma pretendida), o Apêndice F do mapa do código feito pelo V1 (`MJRPalbumblender-v1/reports/audits/2026-10-27-mjrpalbumblender-v1-project-bootstrap-report.md`, §7 e §8, com `arquivo:linha` do v0; nada foi executado) e o Apêndice B §3.7 (modelos). Onde o manual e o código discordam, vale o código. `firestore.rules` e os repositórios em `public/js/repositories/` são a prova.
> Corrigido no mesmo dia depois da crítica independente (`reports/audits/2026-10-28-mjrpalbumblender-v0-architecture-audit.md`), que releu as âncoras no código.
> Estado: **Draft**. Campos que o mapa não leu por inteiro vão marcados `TBD`.

Convenções: `Timestamp (servidor)` é `serverTimestamp()` do Firestore, escrito por `BaseRepository` (`repositories/BaseRepository.js:158-251`); `uid` é o id do usuário do Firebase Auth (login anônimo automático). `appId` é a constante `mjrp-albums` no caminho `artifacts/{appId}/...` (`InventoryRepository.js:20-21`): é um **segmento de caminho**, não o projeto Firebase (o projeto é `mjrp-playlist-generator`, ver *Persistence*).

## Entities

### Series (série de álbuns) - `artifacts/mjrp-albums/users/{uid}/curator/data/series/{seriesId}`
Guarda a **lista de pedidos** de álbuns, não os álbuns (Apêndice B §2). O segmento `data` existe porque `curator` é coleção (`SeriesRepository.js:21-23`).
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string (id automático; também gravado como campo no upsert) | ✅ | identificador da série |
| name | string | ✅ | nome da série |
| albumQueries | lista de texto («Artista - Título») ou de objetos `{artist, title ou album, year, coverUrl, appleMusicId, facts, disc}` | ✅ | os pedidos de álbum que o carregamento resolve. `disc` (F122), um número, pede só aquele disco do álbum: um álbum dividido por CD é um pedido por disco, todos com o mesmo artista, título e `appleMusicId`; ausente, é o álbum inteiro. `appleMusicId` é a edição que a pessoa escolheu na Home, e a carga a usa primeiro, conferindo pela regra de identidade que ela leva ao álbum pedido; quando não leva (ou não existe mais) e o álbum pedido é achado pelo nome, o app grava aqui o identificador novo e, se a consulta os guarda, `coverUrl` e `year` do álbum carregado (desde a F55 fatia 2; `artist` e `title` nunca são mudados pelo app). `facts` (desde a v4.0) é `{year, sources: {acclaim, popularity}, checkedAt}`: o que os filtros leem sem carregar o álbum; é gravado pelo app quando a série termina de carregar, só quando mudou, na mesma escrita do identificador corrigido (`services/series/SeriesFactsService.js`, o único escritor; `SeriesRepository.saveAlbumFacts`, que não mexe em `updatedAt`). **O array inteiro é regravado a cada inclusão e a cada gravação de `facts` ou de identificador corrigido**: duas abas ou aparelhos editando a mesma série, o último a gravar vence |
| status | string (padrão `'pending'`) | ✅ | estado de carga da série |
| notes | string | ❌ | notas livres |
| sourceType | string (`'manual'`, `'inventory'`) | ❌ | só nos caminhos de migração e em `createFromInventory` |
| createdAt | Timestamp (servidor) | ✅ | a data enviada pelo cliente é sobrescrita (`BaseRepository.js:161`) |
| updatedAt | Timestamp | ❌ | a data da última edição feita pela pessoa; a lista de séries é ordenada por ele no navegador, com a série sem data por último (`SeriesService.js`, `loadFromFirestore`); `createSeries` o grava, os caminhos de migração e `createFromInventory` não |
| _schemaVersion | número `1` | ✅ | versão do esquema; o `update` direto não a grava |
| _migratedFrom, _migrationDate | string, data | ❌ | só em série vinda de migração |

**Lista de séries inteira (desde a v4.0).** A lista é lida sem limite e sem `orderBy` na consulta (o Firestore deixa de fora o documento que não tem o campo ordenado). Até a v3.x era lida com `limit 20`: quem tinha 21 séries ou mais deixava de ver o resto, sem aviso (issue UAT-24; uma conta real tinha 45 séries e via 20).

### Playlist (playlist gerada) - `.../series/{seriesId}/playlists/{playlistId}`
Não existe documento de "lote": o lote é o campo `batchName` repetido em cada playlist (Apêndice D §2).
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | ✅ | identificador |
| batchName | string | ✅ | nome do lote a que pertence |
| seriesId | string | ✅ | série de origem |
| order | número | ❌ | posição no lote (gravada por `PlaylistRepository.replaceBatch`, chamado por `PlaylistsService.saveCurrentBatch`) |
| name / title | string | ✅ | o nome aparece como `name` (`PlaylistRepository.rename`, `:56`) ou como `title` (`models/Playlist.js:14`); TBD qual é o canônico |
| tracks | lista de Track (cópia) | ✅ | as faixas da playlist, com os campos de Track abaixo |
| createdAt | Timestamp ou texto ISO | ✅ | o tipo depende do caminho que gravou |
| updatedAt | Timestamp ou texto ISO | ❌ | texto ISO quando o documento nasce por `create` (`PlaylistsService.js:248`); Timestamp quando passa por `save`/`update` |
| _schemaVersion | número `1` | ✅ | versão do esquema |

Os demais campos vêm do objeto que o gerador produz e dependem do módulo gerador: TBD.

### InventoryItem (item da coleção do usuário) - `artifacts/mjrp-albums/users/{uid}/inventory/{idAutomático}`
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| title, artist | string | ✅ | exigidos na criação (`InventoryRepository.js:33-39`) |
| year | número ou texto | ❌ | cópia de `album.year` |
| format | `cd`, `vinyl`, `cassette`, `dvd`, `bluray`, `digital`, ou `null` | ❌ | validado na criação pelo cartão de um álbum (`addAlbum`); o item que veio de uma série entra `null` (F71, `addBatch`) até a pessoa escolher um |
| owned | boolean ou `null` | ❌ | `true` Owned, `false` Wishlist, `null` ou ausente Not Owned (item novo entra `null`); lido e escrito por `models/inventoryStatus.js` (F71), o único lugar que diz a situação |
| purchasePrice | número ou `null` | ❌ | digitado pelo usuário; `0` na criação vira `null` (`InventoryRepository.js:66`) |
| currency | `'USD'`, `'BRL'` ou `null` | ❌ | não há conversão entre as duas moedas; o item que veio de uma série entra `null` (F71): sem preço, nenhuma moeda é inventada |
| purchaseDate | TBD | ❌ | a interface nunca o preenche |
| condition | texto ou `null` | ❌ | a interface nunca o preenche |
| notes | string (padrão `''`) | ❌ | notas livres |
| albumData | objeto (cópia do álbum) | ✅ | `JSON.parse(JSON.stringify(album))`; o id do álbum original fica em `albumData.id`. Pelo cartão de um álbum: a cópia completa do Album carregado (faixas, notas, `metadata.source`/`sourceId`). Pela ação «Add the albums of my series» (F71, `models/inventoryFromSeries.js` `inventoryAlbumFromQuery`): só o que a consulta da série guarda — `id` (o mesmo `stableAlbumId` do álbum carregado), `title`, `artist`, `year` ou `null`, `coverUrl` ou `null`, `appleMusicId` ou `null` — e a marca `metadata.addedFrom: 'series'`; sem faixas |
| addedToInventory | Timestamp (servidor) | ✅ | data de entrada |
| averages | objeto `{ rating, popularity, ratedTracks, popTracks, at }` | ❌ | as médias do álbum do item, escritas só pela ação «Update ratings» (F71, S-56; `repositories/InventoryRepository.js` `setAverages`, `models/albumAverages.js`). `rating`: a média da nota do BestEverAlbums das faixas com nota maior que zero, ou `null`; `popularity`: a média da popularidade do Spotify das faixas, ou `null`; as duas com uma casa decimal; `ratedTracks` e `popTracks`: de quantas faixas vem cada uma; `at`: a hora em que foram calculadas, texto ISO. Existe porque o cache de álbuns do navegador é por consulta de série e expira em 7 dias. Uma média que a fonte não deu numa leitura mantém o valor da leitura anterior (e a sua contagem). O item sem o campo (nunca lido) não mostra média e, na ordem por média, vem por último |
  - `averages.tracks` (F71, REQ-20): quantas faixas o álbum tinha quando as médias foram lidas; o cartão diz «(N of M)» com ele. Ausente nas médias lidas antes de 2026-11-20.
| value | objeto `{ amount, currency: 'USD', at }` ou `null` | ❌ | o valor que **a pessoa escreveu** para o álbum (F75, REQ-03): `amount` maior que zero, sempre em dólar (digitado noutra moeda, é convertido pelo câmbio do dia antes de gravar), `at` em ISO. `null` ou ausente: a pessoa não escreveu valor. Entra só pela porta `InventoryRepository.updateAlbum`, que recusa o que não for isso. **Um preço lido do Discogs nunca é gravado aqui nem em nenhum outro campo do item** (termos de uso da API do Discogs: ver «Dados locais do navegador»). É outro número que `purchasePrice` (o que a pessoa pagou) |
| discogs | objeto `{ releaseId, title, url }` | ❌ | qual edição do Discogs foi usada para ler o valor (F75, REQ-04): dado de catálogo, sem preço. Escrito junto com a leitura (`InventoryRepository.setReadings`), em lote, quando uma leitura acha uma edição que o item ainda não tinha; a leitura seguinte pede só o preço dessa edição |
| discogsReading | objeto `{ source: 'discogs', kind: 'found' \| 'not_found' \| 'no_value', basis: 'lowest_for_sale' \| null, conditions: { mint, nearMint, veryGoodPlus } \| null, lowest: { value, currency } \| null, forSale: número \| null, currency, release: { id, title, url } \| null, readAt: texto ISO }` | ❌ | **a leitura do Discogs do álbum, guardada no banco por decisão do MJRP de 2026-11-21 (constituição VI.1; F75, REQ-14).** Mora no documento do item da pessoa, sob as regras que já fecham o inventário ao dono (nenhuma regra nova, nenhum índice). `readAt` é o momento da leitura e aparece na tela («Read on …»); `source` e `release.url` são a atribuição («Data provided by Discogs.»). Escrito só por `InventoryRepository.setReadings`, em lote, quando a pessoa lê (uma leitura nova troca o campo inteiro); nunca se mistura com `value`, o que a pessoa escreveu, que vence na tela. O servidor não guarda nada. Item sem o campo: nunca foi lido |
| genreRead | objeto `{ genres, styles, source, catalog, reference, readAt }` ou ausente | ❌ | os gêneros lidos (F111, F124). `source`: `'reference'` (Wikipedia), `'first'` (Discogs), `'second'` (Apple Music) ou `null` (nenhuma achou); `reference`: o que a Wikipedia respondeu (`found`, `not_found`, `failed`; ausente numa leitura de antes da F124); `catalog`: o que o Discogs respondeu (`found`, `not_found`, `off`, `failed`, `not_asked`); `readAt`: texto ISO. Item novo vindo da busca entra com o gênero do Apple Music. Escrito por `InventoryRepository`, formato em `models/inventoryGenre.js` |
| genresWritten | lista de até 10 nomes de até 60 caracteres, ou `null` | ❌ | os gêneros que **a pessoa escreveu** (F111): valem acima dos lidos, e nenhuma leitura os muda; `null` volta aos lidos |
| createdAt, updatedAt | Timestamp (servidor) | ✅ / ❌ | `updatedAt` só depois da 1ª atualização |
| _schemaVersion | número `1` | ✅ | versão do esquema |

### Album (álbum hidratado) - `albums/{albumId}` (coleção na raiz) e `models/Album.js` (memória)
**Desde a F56 o app não grava nem lê a coleção raiz `albums`** (o «Refetch Metadata» recarrega o álbum pelo serviço de carga); o `repositories/SharedAlbumRepository.js`, que gravava nela, ficou sem uso e saiu na F65. O que segue descreve os documentos que já estão lá. **Ciclo de vida:** a coleção é **global e sem dono**: quem escreve é qualquer visitante autenticado (inclusive anônimo, `firestore.rules:42-43`); não há regra de conflito (o último a gravar vence, com `merge`); não há retenção nem purga (cresce sem limite); e a serialização grava também o campo de execução `seriesIds`; o que é de uma pessoa só (o ranking pessoal) fica fora desde a F48. O `id` é o "slug" `artista_album` (`api/client.js:534-538`); duplicata é o mesmo título e artista exatos (`stores/albums.js:78-100`).
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | ✅ | slug `artista_album` ou id do provedor |
| title | string (padrão 'Unknown Album') | ✅ | título |
| artist | string (padrão 'Unknown Artist') | ✅ | artista |
| year | número ou texto | ❌ | ano |
| coverUrl | string (URL) | ❌ | capa principal |
| tracks | lista de Track | ✅ | ordenada por aclamação (`data.tracksByAcclaim \|\| data.tracks`) |
| tracksOriginalOrder | lista de Track | ✅ | ordem do disco (1..N) |
| bestEverAlbumId, bestEverUrl | string ou `null` | ❌ | ligação com o BestEverAlbums |
| acclaim | objeto (`hasRatings`, `source`, `enrichedAt`, `providerType`, `trackCount`) | ❌ | resumo do ranking externo (padrão `{}`) |
| spotifyId, spotifyUrl | string ou `null` | ❌ | ligação com o Spotify |
| spotifyPopularity | número 0-100 ou `null` | ❌ | popularidade |
| spotifyImages | lista de `{url, height, width}` | ❌ | imagens do Spotify |
| metadata | objeto (p. ex. `{source, sourceId, fetchedAt}`) | ❌ | saco de metadados |
| seriesIds | lista | ❌ | campo de execução que a carga acrescenta e que acaba gravado |
| updatedAt, _schemaVersion | Timestamp, número | ❌ | gravados pelo `BaseRepository.save` a cada «Refetch» (desde a F48) |
| userRanking, hasUserRanking; `userRank` em cada faixa | objeto, boolean; número | — | **não são mais gravados** (F48): são da pessoa logada e a coleção é compartilhada. Documentos gravados antes de 2026-11-19 podem ainda trazê-los, porque a gravação é `merge` e não os apaga |

### Track (faixa) - dentro de `Album.tracks` e de `Playlist.tracks` (`models/Track.js:30-78`)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string (ou `crypto.randomUUID()`) | ✅ | identificador |
| title, artist, album | string | ✅ | identidade da faixa |
| duration | número, **segundos** segundo o modelo | ✅ | a unidade é inconsistente em partes da interface (hipótese do mapa, Apêndice B §3.7); TBD |
| rank / acclaimRank | número (1 = melhor) | ❌ | posição por aclamação |
| acclaimScore, rating | número | ❌ | nota de aclamação |
| spotifyRank, spotifyPopularity, spotifyId, spotifyUri | número, número, string, string | ❌ | dados do Spotify |
| appleMusicId, isrc, previewUrl | string | ❌ | identificadores e prévia |
| position | número | ❌ | posição no disco |
| originAlbumId | string | ❌ | álbum de origem na playlist |
| metadata | objeto | ❌ | saco de metadados |

### UserRanking (ranking do usuário por álbum) - `users/{uid}/albumRankings/{albumIdSanitizado}`
**Esta coleção é legível e gravável por qualquer pessoa, até sem login** (`firestore.rules:32-35`, `allow read, write: if true`, com o comentário "DEBUG ... antes do lançamento"). O `albumId` troca `/` e `\` por `_` (`UserRankingRepository.js:55`).
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| albumId | string | ✅ | álbum ranqueado |
| albumTitle, artistName | string (padrão `''`) | ❌ | cópia para exibição |
| rankings | lista de `{trackTitle, userRank}` | ✅ | `userRank` a partir de 1 (`UserRankModal.js:98-101`) |
| createdAt | Timestamp (servidor) | ✅ | só quando o documento ainda não existe |
| updatedAt | Timestamp (servidor) | ✅ | última gravação |

### SpotifyEnrichment (cache global de enriquecimento) - `spotify_enrichment/{chaveNormalizada}`
Coleção **global**, compartilhada por todos os usuários, sem dono: qualquer visitante autenticado, inclusive anônimo, lê e escreve (`firestore.rules:49-51`); quem escreve no código é `SpotifyEnrichmentRepository`. **Ciclo de vida:** o último a gravar vence; os 30 dias de validade só valem na **leitura** (um registro vencido é tratado como inexistente), nada apaga o registro vencido nem um órfão (a remoção de órfãos na leitura existia em `SpotifyEnrichmentStore.js` e nunca era chamada: saiu com o arquivo na segunda fatia da F58, 2026-11-19). Quem lê e grava é `services/spotify/StoredSpotifyPopularity.js`, montado em `spotifyPopularityWiring.js`; o formato e o endereço dos documentos não mudaram. Um registro gravado antes da regra de identidade de álbum (F55/F68) não leva a versão da regra e é aceito pelos mesmos 30 dias, sem nova conferência. A chave é `artista-álbum` em minúsculas, sem acento, não alfanumérico vira `-`, no máximo 100 caracteres (`SpotifyEnrichmentRepository.js:35-44`).
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| spotifyId | string | ✅ | sem ele o registro é inválido (`:67`) |
| artist, album | string | ✅ | origem da chave |
| (dados do Spotify) | objeto | ✅ | o que a API devolveu (`...enrichmentData`); TBD o detalhe |
| enrichedAt | número (ms) | ✅ | registro com mais de 30 dias é inválido (`:12, 56`) |
| schemaVersion, _schemaVersion | número `1` | ✅ | versão diferente de 1 invalida o registro |
| updatedAt | Timestamp (servidor) | ✅ | última gravação |

### Conteúdo publicado: as chaves das funções - `published/site` (F93; ADR-0024)

Um documento só, lido por todos sem login (o site ao abrir, o servidor a cada 60 s) e gravado só pelo administrador, pela seção «Funções» do Painel.

| Campo | Tipo | Regra |
|---|---|---|
| `_schemaVersion` | inteiro | a versão do formato (1); nunca desce |
| `rev` | inteiro | a sequência dos salvamentos: 1 no primeiro, o anterior mais 1 nos seguintes (as regras recusam outro valor) |
| `switches` | mapa | só as chaves da lista fechada (`discogsValues`, `usageMeasurement`, `portugueseForAll`), cada uma `true` ou `false`; uma chave ausente vale o padrão dela (`shared/content/switches.js`) |
| `previous` | mapa | o valor anterior só das chaves que o último salvamento mudou (`null` quando a chave não existia); no máximo 10 |

Quem salvou e quando fica em `cmsWork/save_site` (`_schemaVersion`, `doc`, `rev`, `keys`, `updatedBy`, `updatedAt`), que só o administrador lê. O validador único é `shared/content/switches.js` (o Painel, o site e o servidor); o caminho e a gravação, `shared/data/PublishedSiteRepository.js`. No navegador, o site guarda uma cópia das chaves em `localStorage` (`mjrp.cms.site`, até 30 dias), da qual uma chave só pode **desligar**.

### Crate (a caixa de álbuns da página de entrada) - `published/crate` (F82 REQ-03, F95; ADR-0024)
Um documento só, lido por qualquer pessoa sem login (a página de entrada, pelo endereço REST público do banco) e escrito só pelo administrador, pela seção «Caixa» do Painel: `{ _schemaVersion, rev, sideA: [linha], sideB: [linha] }`, cada lado na ordem que o dono vê, o disco da frente primeiro.
- Uma linha é um álbum em texto, os seis valores juntos por «<»: `title<artist<year<id<caminho da capa<endereço do Apple Music`. Linha, e não mapa, porque as regras do banco não fazem laço e conferem até 1000 expressões por gravação: uma linha se confere inteira com um `match` (`firestore.rules`, `validCrateRecord`).
- Limites (`CRATE_LIMITS`): o lado A de 6 a 10 álbuns, o lado B de 4 a 10. `id` de 1 a 64 de `A-Z a-z 0-9 _ -`; título e artista sem `<` nem `>`, até 200 caracteres; ano de quatro dígitos; a capa é só o CAMINHO no servidor de imagens da Apple (a página escreve o servidor); o endereço é uma página `https://music.apple.com/…`.
- Quem lê: `shared/content/crate.js` (`validateCrate`, `readCrateDocument`), no Painel antes de salvar e na página ao ler; um álbum ruim sai sozinho, o mesmo álbum duas vezes fica uma; um lado fora dos limites recusa a caixa inteira, e a página fica com o conjunto fixo.
- Quem salvou, quando e o valor anterior: `cmsWork/save_crate`, que só o administrador lê (`shared/data/PublishedCrateRepository.js`).

### Recipes (as receitas da mistura) - `published/recipes` (F92; ADR-0024; com a F102, a F104, a F105 e a F106)
Um documento só, até 64 KB, lido por qualquer pessoa e escrito só pelo administrador, pela seção «Receitas da Mistura» do Painel (`firestore.rules`: a moldura; o resto o validador único confere): `{ _schemaVersion, rev, order: [id], recommended: id, recipes: { <id>: recipe } }`, até 40 receitas.
- `order`: todas as receitas, as escondidas também, na ordem da tela de Blend; `recipes` tem exatamente esses ids. Uma receita nunca é apagada, só escondida, e o id nunca é reaproveitado (uma playlist guardada nomeia a sua receita e nunca muda de faixas).
- `recommended`: a receita única que a tela marca «★ RECOMENDADA»; sempre visível.
- `recipe`: `{ visible, look: { color, icon }, texts: { pt?, en? }: { name?, description?, badge? }, shown: [ingrediente], start: { ingrediente: valor }, definition? }`. `look` vem das listas fechadas (`RECIPE_COLORS`, `RECIPE_ICONS`); `shown` são os ingredientes que a pessoa ajusta na tela (`trackCount`, `skip`, `groupingStrategy`, `outputMode`, `duration`, `rankingType`) — qualquer um, menos o que `LOCKED_INGREDIENTS` trava (só o pular de `mjrp-balanced-cascade`, F102); `start` é onde cada um começa. Um texto ausente é o do dicionário (receita do código).
- `definition` (só a receita feita de blocos): `{ source, direction, skip, take, minSeconds, maxSeconds, grouping }` (`shared/content/recipeDefinition.js`). `source` é `spotify`, `bea`, `combined`, `user` ou `own:<id>` (uma fonte de `published/sources`, F99). Os números não têm teto (F102): só os pisos (pular 0, pegar 1, durações 0) e, com as duas exclusões ligadas, a máxima acima da mínima.
- Quem lê: `shared/content/recipes.js` (`readRecipesDocument`), o validador único, no Painel antes de salvar (a conferência inteira) e no site ao ler. Um problema da moldura recusa o documento inteiro e o site fica com as receitas do código; um problema de uma receita a recusa sozinha, nomeada, e as outras seguem (ADR-0025).
- O valor anterior de um salvamento fica em `cmsWork/save_recipes`, que só o administrador lê (nenhum visitante o baixa).
- O site lê o documento sob demanda, ao abrir a tela de Blend ou o painel de gerar de novo: uma leitura, prazo de 3 s, sem nova tentativa (`services/content/recipeCatalog.js`).

### RankingSources (as fontes de ranking que o dono criou) - `published/sources` (F99, ADR-0025)
Um documento só, lido por qualquer pessoa e escrito só pelo administrador (`firestore.rules`, `validSources`): `{ _schemaVersion, rev, sources: { <id>: { name: { pt, en }, version, definition } } }`, até 20 fontes.
- `id`: `source-<n>`, nunca reaproveitado; uma receita aponta a fonte por `definition.source: 'own:<id>'` (`shared/content/recipeDefinition.js`). Uma fonte nunca é apagada (a regra do banco recusa a escrita que tira um id).
- `version`: 1 ao salvar, mais um a cada vez que a mesma fonte é salva de novo. A playlist gerada guarda `rankingId: 'own:<id>'` e `sourceVersion` no seu `_meta`.
- `definition`: a fonte, como DADOS na linguagem fechada `lang: 1` (`shared/content/rankingSource.js`): `{ lang, kind: 'order', keys: [{ signals, direction, missing }] }`. Nunca código. O que cada sinal significa faz parte da linguagem (`RANKING_SIGNALS`, `RANKING_SIGNAL_RULES`).
- Quem lê: `shared/content/rankingSources.js` (`readSourcesDocument`), no Painel antes de salvar e no site ao ler. A moldura é conferida inteira; cada fonte é lida por si, e a que o leitor recusa (versão mais nova, fora da linguagem, nome fora da forma) sai sozinha, nomeada.
- Quem salva e quando: `cmsWork/save_sources` (só o administrador lê).
- O site lê o documento só quando uma receita na tela usa uma fonte própria (`services/content/recipeCatalog.js`), e o Painel ao abrir.

### Genres (o mapa de gêneros do Acervo) - `published/genres` (F120, S-93)
Um documento só, lido por qualquer pessoa e escrito só pelo administrador, pela seção «Gêneros» do Painel (`firestore.rules`, `validGenres`: a moldura; o resto o validador único confere): `{ _schemaVersion, rev, map }`.
- `map`: `{ mapped, brazil, others }`, com `version` e `source` opcionais; a mesma forma do mapa do código (`shared/content/genreMap.js`). `mapped`: até 20 gêneros divididos em famílias e subgêneros; `brazil`: o gênero `brasil`, cujas famílias podem ter artistas próprios; `others`: até 40 gêneros de um nível só.
- Um subgênero é `{ name, names, artists }`. `names` são os nomes que os catálogos usam, guardados em minúsculas e sem acento; um artista que termina em « *» só vale ali quando o disco nomeia o lugar.
- As famílias `br-mpb`, `br-rock`, `br-soul` e `br-pop` não podem sair: o classificador as chama pelo id.
- Quem lê: `shared/content/genres.js`, no Painel antes de salvar e no site ao ler. O Acervo lê o documento uma vez por visita, com prazo de 4 s (`services/content/publishedGenres.js`); sem ele, ou fora da forma, vale o mapa do código. O publicado substitui o do código, não soma.
- Gênero, família e subgênero de um álbum **não são gravados**: saem na tela, do que o item guarda e do mapa em uso (`models/genreFamilies.js`).
- Quem salvou e quando: `cmsWork/save_genres`, que só o administrador lê (`shared/data/PublishedGenresRepository.js`).

### Ranking consolidado (não persistido)
Resultado da consolidação do servidor (`server/lib/ranking.js`, Borda Count) devolvido pela API: faixas com nota final, posição e as fontes que a compuseram. A forma exata está no manual (`05_Backend_Data_Schema.md` §4) e não foi conferida contra o código: TBD.

### Dados locais do navegador (não são entidades do Firestore)
| Armazenamento / chave | Conteúdo |
|---|---|
| IndexedDB `mjrp-cache` v1, tabela `cache` (índice `expiresAt`) | cache L2 (TTL padrão 7 dias, `cache/CacheManager.js:77`) |
| `mjrp_series` | cópia local da lista de séries |
| `mjrp_current_playlists` | rascunho das playlists geradas e ainda não guardadas, com o `uid` de quem as fez (`userId`); volta à tela depois de recarregar a página, só para a mesma pessoa e a mesma série; some quando o lote é guardado (F60) |
| `mjrp_inventory_view_mode`, `inventoryCurrency`, `albumsViewMode` | preferências de exibição; `inventoryCurrency` guarda a moeda dos valores do inventário: `USD`, `EUR`, `GBP` ou `BRL` (F75; antes, `USD` ou `BRL`) |
| cache (`cache/CacheManager.js`), chave `inventoryvalue:v2:{uid}:{idDoItem}` (v2 desde 2026-11-20: as leituras erradas da primeira rodada em produção não são lidas de volta), TTL de 6 horas | a leitura do Discogs de um item, guardada ali como GUARDA (F75, REQ-15): a cópia que vale está no item (`discogsReading`); o navegador só a segura por seis horas para não perguntar duas vezes seguidas ao Discogs pelo mesmo álbum: `{ kind: 'found' \| 'not_found' \| 'no_value', release: { id, title, url }, conditions: { mint, nearMint, veryGoodPlus }, currency, readAt }`; quando o Discogs recusa a sugestão (conta sem configurações de vendedor), a leitura é de outra base: `{ kind, basis: 'lowest_for_sale', lowest: { value, currency } \| null, forSale, currency, release, readAt }` (`lowest` nulo: nenhum à venda). Uma leitura que só o navegador tem (de antes da mudança de 2026-11-21) é gravada no item na rodada seguinte de «Update values», sem nova pergunta ao Discogs; entre as duas cópias vale a lida por último (`models/inventoryValue.js` `newestReading`). O «Clear Cache» deixa esta chave e a do câmbio |
| cache, chave `exchangerates:v1`, TTL de 24 horas | o câmbio do dia: `{ day, data: { rates: { USD, EUR, GBP, BRL }, date } }`; vale só no dia (UTC) em que foi lido (F75, REQ-08) |
| `mjrp_migration_status`, `album_cache_migration_start` e as chaves legadas (`albumCache`, `seriesCache`, `album_*`, `series_*`, `playlist_*`) | de versões antigas; nenhum código as grava, e a migração que as lia saiu na F65. O «Clear cache» ainda apaga as de álbum |
| `inventoryGenreSyncSince` | quando começou a rodada de «Sincronizar gêneros» deste aparelho, para continuar de onde parou (F126) |
| `mjrp.albumPicker.searchKind` | o lado da busca de álbuns, Artista ou Álbum (F115) |
| `mjrp.resize.<área>` | a altura, em px, que a pessoa deu a uma área de «Editar série» (F131) |
| `mjrp_apple_music_folder:<nome da série>`, `mjrp_apple_music_folder_recent` | a última pasta do Apple Music escolhida na série (F90) e as usadas por último, até 8 nomes (F116) |
| `mjrp.usage` | escrita só à mão, no console: `off` desliga a medição do uso neste navegador; `debug` guarda os eventos em `window.__usageEvents` e não manda nada (F77). O app só a lê |
| `spotify_code_verifier`, `spotify_auth_state`, `spotify_access_token`, `spotify_refresh_token`, `spotify_expires_at` | sessão do Spotify (PKCE); os valores não são documentados aqui |

`sessionStorage` não é usado (Apêndice F §8).

### Eventos de uso (não persistidos aqui) - `shared/usageEvents.js`
O que o app pode mandar ao serviço de medição (F77): o nome de cada evento e, para cada propriedade, se é uma contagem ou um valor de um conjunto fechado. **A lista mora no código e não é repetida aqui**: `USAGE_EVENTS` em `shared/usageEvents.js`. Nenhuma propriedade aceita texto livre; nenhum evento leva id de série, nome, e-mail ou endereço. O app não guarda os eventos: eles vão ao PostHog (ou, em depuração, a `window.__usageEvents`, só na página). Quem guarda é o projeto do PostHog do MJRP.

## Relationships
- User (`uid`) → has many → Series; User → has many → InventoryItem; User → has many → UserRanking.
- Series → has many → Playlist (subcoleção `playlists`). Playlist → belongs to → Series (`seriesId`).
- Series → refers to many → Album **por pedido** (`albumQueries`), não por chave: o álbum é resolvido na carga e fica em memória e no cache; não há lista de ids de álbum na série.
- Album → has many → Track (duas listas: por aclamação e na ordem do disco). Playlist → has many → Track (cópias, não referências).
- InventoryItem → embeds → Album (`albumData`, cópia completa). InventoryItem → refers to → Album por `albumData.id`.
- UserRanking → refers to → Album por `albumId`. SpotifyEnrichment → refers to → Album por `artista-álbum` normalizado (sem dono).

## Persistence
- Primary: **Firestore** do projeto Firebase **`mjrp-playlist-generator`**, acessado só pelo navegador. O projeto vem de `public/js/firebase-config.js:3-10` (`window.__firebase_config`), carregado por `public/index.html:111` antes do `app.js`; o bloco `mjrp-albums` de `public/js/firebase-init.js:6-13` é só um valor reserva com chave de marcador, que não funciona. Caminhos e regras (`firestore.rules`): inventário e `curator` sob `artifacts/{appId}/users/{uid}/` escopados ao dono (`:8-13`); `users/{uid}/series/**` ao dono (`:19-28`, sem uso); `users/{uid}/albumRankings` **aberta a qualquer pessoa** (`:32-35`); `albums` e `spotify_enrichment` abertas a **qualquer autenticado, inclusive anônimo** (`:42-43`, `:49-51`), porque o app faz login anônimo sozinho. Nenhum pipeline do repositório publica `firestore.rules` (`firebase.json` sem bloco `firestore`; a CI implanta só o hosting). Regra: dado do usuário não fica aberto a qualquer visitante (constituição v2.0.0, artigo V, itens 12 e 13). Conserto: achado 2 da auditoria. O SDK do Firestore é importado por três arquivos fora de `repositories/` (ver `arch.md`). Não há `firestore.indexes.json`: a única consulta ordenada é `orderBy('updatedAt', 'desc')` com `limit 20` nas séries, de campo único; o corte em 20 é descrito na entidade Series.
- Cache: IndexedDB `mjrp-cache` (L2) e memória (L1) no navegador; TTL padrão de 7 dias; `findAll` do repositório não passa pelo cache.
- Sync: o `localStorage` guarda cópia local da lista de séries (`mjrp_series`, que pode divergir do Firestore) e o rascunho de playlists, e o login anônimo do Firebase dá um `uid` desde a primeira visita. **A migração do convidado para o usuário existe no código mas não executa**: `UserSyncService.js:22` só migra se o usuário anterior for `'guest'`, valor que nenhum código atribui (a store usa `'anonymous-user'`, `stores/albumSeries.js:19, 74`); e, se rodasse, `UserSyncService.js:38` chama `dataSyncService.saveSeries`, que não existe (`DataSyncService` só tem `migrateInventory` e `migrateSeries`), e `SeriesService.js:63` chama `migrateSeries(repositório, séries)` onde a assinatura é `migrateSeries(series)`. Além disso, o login com Google/Apple (`signInWithPopup`, `shared/services/AuthService.js:22`) troca de `uid`, deixando os dados da sessão anônima no `uid` antigo. Regra: sem falha silenciosa (`PRINCIPLES.md` §I.8). Conserto: achado 6 da auditoria. **Inventário (F60):** `stores/inventory.js` não chama mais `migrateInventory`; a cópia que havia ali só rodava ao sair de uma conta e levava o inventário de quem saiu para a conta anônima seguinte ([[uat#^UAT-198]]). A migração do convidado, inventário incluído, segue aberta em [[uat#^UAT-12]].
- Versão de esquema: `_schemaVersion` diz em que forma o documento foi gravado; é gravado por `BaseRepository` (`shared/data/`) nos documentos que ele cria (`create`, `createMany`) e nos que salva (`save`), e **nunca desce** (F78, REQ-10): `save` grava o maior entre a versão de quem escreve e a do documento como quem escreve o leu (`shared/data/schemaVersion.js`); `update`, `updateMany`, `saveAlbumFacts` e o ranking (gravado com `merge`, sem versão própria) não tocam no campo; e o `firestore.rules` do repositório recusa um `update` que o rebaixe nos caminhos `curator/**`, `inventory/**`, `albumRankings` e `spotify_enrichment` (ausente conta como 0; criar e apagar não mudam). A regra do Firestore ainda não está publicada (é do MJRP). Quem lê: **só `SpotifyEnrichmentRepository`** (versão diferente de 1 invalida o registro); abrir só para leitura um documento de versão maior que a conhecida é da Ref-B da F78.

## Migration Notes
- `_schemaVersion` é `1` em todos os repositórios. O `AlbumRepository` (2, usado só pela migração) saiu na F65; os documentos que ele gravou com 2 ficam em `users/{uid}/series/{seriesId}/albums`, caminho que nenhum código lê nem grava e que a regra da versão não alcança. **A versão nunca desce** (F78): subir a versão de uma entidade é mudar o `schemaVersion` do repositório dela; um escritor mais velho que o documento mantém o número do documento.
- O layout `users/{uid}/series/{seriesId}/albums` não tem mais código que o leia ou grave (`AlbumRepository.js` e `MigrationUtility.js` saíram na F65); as regras `users/{uid}/series/*` e `.../playlists` continuam no `firestore.rules` e podem ser fechadas. O layout em uso é o de `artifacts/mjrp-albums/...`.
- Não há migração em andamento, nem tela de migração: a tela `/save-all` e o `MigrationUtility` (do navegador para o Firestore) foram retirados na F65 (decisão de 2026-11-19, revisável; o código está no histórico do git).
