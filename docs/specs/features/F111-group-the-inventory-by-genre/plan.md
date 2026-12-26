# Plan — Feature F111 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-19 22:12; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Architecture Approach
Via padrão: muda dado, servidor e tela. Reaproveita o caminho do valor do CD (F75): a fonte do Discogs, a fila, a regra de identidade, o interruptor e o padrão do botão que lê um álbum por vez.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| Os campos `genres`, `styles`, `genreSource` no item; a escrita só deles (`setGenres`, em lote) e a escrita da pessoa (`updateAlbum` aceita `genres` com origem `you`) | `shared/data/InventoryRepository.js` | REQ-01, REQ-03, REQ-04 |
| Os gêneros do Apple Music guardados no álbum na busca (`genreNames` sem «Music») | `public/js/services/album-search/AlbumSearchService.js`, `public/js/services/musickit/MusicKitCatalog.js`, `public/js/models/Album.js` | REQ-01 |
| A regra pura: qual gênero vale (pessoa > Discogs > Apple), o que precisa de leitura, a limpeza dos nomes | `public/js/models/inventoryGenre.js` (novo) | REQ-01, REQ-03, REQ-04 |
| `genre` e `style` do resultado da busca e do master/release do Discogs | `server/lib/valueSources/discogsParse.js`, `server/lib/valueSources/discogsSource.js` (`genresOf`) | REQ-02 |
| O serviço Discogs → Apple Music e a rota | `server/lib/services/genreService.js` (novo), `server/routes/values.js`, `server/routes/handlers/values.js`, `server/lib/appleMusic/catalogClient.js` (`albumById`, já existe) | REQ-02 |
| A chamada do app | `public/js/api/genreApi.js` (novo) | REQ-03 |
| O botão «Read genres», a corrida e o «Stop» | `public/js/controllers/InventoryGenres.js` (novo, no molde de `InventoryValues.js`), `public/js/screens/inventory/CollectionActions.tsx` | REQ-03 |
| A seção de gênero na janela do item | `public/js/ui/inventoryItem/GenreSection.tsx` (novo), `EditWindow.tsx` | REQ-04 |
| O filtro | `public/js/models/inventoryFilter.js`, `public/js/screens/inventory/Filters.tsx`, `phone/Sheets.tsx` | REQ-05 |
| Os grupos e o valor de cada grupo | `public/js/models/inventoryGroups.js` (novo), `Grid.tsx`, `ItemRow.tsx`, `phone/PhoneList.tsx`, `public/js/models/inventoryViewMode.js` | REQ-06 |
| A série de um gênero e a rota `/genres` | `public/js/stores/seriesHandoff.js` e `public/js/models/inventorySeries.js` (da F110), `public/js/app.js`, `public/js/screens/blend/SeriesStep.tsx` | REQ-07 |
| As frases, em inglês e português | `public/js/i18n/en/inventory.js`, `public/js/i18n/pt/inventory.js` | todos |

## Technical Design
- **Uma leitura de Discogs por álbum, em dois pedidos no máximo.** Item que já tem a edição do Discogs guardada pelo valor (`releaseId`) pede só `GET /releases/{id}`. Sem ela, a mesma busca de master do valor; o `genre` e o `style` do resultado aceito pela regra de identidade bastam, sem pedido a mais.
- **A fila é a mesma do valor.** Ler gêneros e ler valores ao mesmo tempo dividem a mesma fila de um por segundo; a tela não deixa as duas corridas juntas (a segunda espera a primeira).
- **O interruptor do Discogs vale para o gênero.** Desligado, a rota vai direto ao Apple Music.
- **Backfill do Apple Music pelo servidor.** O id do álbum guardado no item (`albumData.id`) é, na busca de hoje, o id do Apple Music; quando não for numérico, busca por artista e título (`searchAlbums`) e aceita só pela regra de identidade.
- **Nada é lido sozinho.** Como o valor: a tela avisa «N albums have no genre yet» com «Read them now».
- **Peso.** A vista agrupada e a janela entram nos pedaços que já carregam sob demanda (a tela do inventário); o script principal não cresce além do orçamento (`scripts/bundle-budget.json`).

## Dependencies
- A F110 (montar uma série a partir do Inventário, PR 5) na `main`, para o REQ-07.
- O token do Discogs e o interruptor da F75; a chave do MusicKit no servidor (F82).

- O ramo dos filtros e ícones Mauctus (claude/project-thread-6008rh) na `main`, para o funil e as seções que recolhem (REQ-05, REQ-06).

## Documents Consulted
- `docs/specs/features/F75-cd-prices-and-where-to-buy/` (a fonte do Discogs e o padrão da corrida)
- `server/lib/valueSources/discogsSource.js`, `server/lib/appleMusic/catalogClient.js`, `shared/data/InventoryRepository.js`
- Changelog da Web API do Spotify (fevereiro de 2026) e o fórum de desenvolvedores do Spotify sobre gêneros

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado.
- `docs/specs/arch.md`: atualizado.
- `docs/specs/data-model.md`: atualizado.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- O Discogs acha o álbum errado: a mesma regra de identidade do valor; a pessoa corrige à mão.
- O gênero do Apple Music é grosso: some quando o Discogs acha.
- A fila de um por segundo: um inventário de 300 itens leva cerca de 5 minutos; a corrida mostra o progresso e para no «Stop».

## Como se prova
- Testes de unidade e de tela nos arquivos de `verified_by` do `spec.md`.
- Servidor: as respostas do Discogs e do Apple Music gravadas como fixtures, sem rede.
- No navegador, site construído, Chromium a 1280 e a 390: ler gêneros com o servidor fingido, filtrar, agrupar, criar a série de um gênero. Prova em `reports/evidence/F111/`.

## Test plan
| REQ | Caso de teste | Critério | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | item novo guarda o gênero do Apple Music sem «Music» | origem `apple` | repositório | sim |
| REQ-02 | Discogs acha · Discogs não acha → Apple · Discogs desligado → Apple · os dois falham | a origem certa e a falha tipada | servidor | sim |
| REQ-03 | corrida lê só quem precisa, pula o escrito pela pessoa, para no «Stop», segue depois de uma falha | contagem no fim | controlador | sim |
| REQ-04 | escrever, voltar ao lido, leitura não troca o escrito | origem `you` | tela | sim |
| REQ-05 | filtro soma aos outros três; «All genres» desfaz | itens mostrados | modelo e tela | sim |
| REQ-06 | seções, ordem, item em dois gêneros, «No genre yet», valor por seção | seções | modelo e tela | sim |
| REQ-07 | série criada com o nome e os álbuns certos; `/genres` abre o inventário agrupado | série e rota | tela e rota | sim |
