# Plan — Feature F124 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 04:09 (via rápida)

## Architecture Approach
Via rápida. No app, a regra pura da F119 muda de ordem: os artistas da planilha primeiro, depois o primeiro nome. No servidor, um leitor novo da Wikipedia entra antes do Discogs no serviço de gêneros; o app guarda a nova fonte e relê os discos antigos.

## Technical Design
O app pede `POST /api/album-genres` por disco. O servidor procura a página do álbum na Wikipedia em inglês, lê o campo «Genre» da infobox e só a aceita pela regra de identidade do álbum; sem página ou sem resposta, segue para o Discogs e depois para o Apple Music. O app guarda a resposta em `genreRead` e classifica na tela, pelo mapa.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| A regra: os lugares de cada artista da planilha, o primeiro nome que manda, os nomes escritos de outro jeito | `public/js/models/genreFamilies.js` | REQ-01, REQ-02 |
| A Wikipedia: busca, infobox, regra de identidade, ritmo | `server/lib/wikipedia/wikipediaGenres.js` (novo) | REQ-03 |
| A ordem Wikipedia, Discogs, Apple Music | `server/lib/services/genreService.js`, `server/routes/values.js` | REQ-03 |
| A fonte `reference`, a releitura dos discos antigos | `public/js/models/inventoryGenre.js` | REQ-04 |
| «Da Wikipedia» na janela do disco | `public/js/ui/inventoryItem/GenreSection.tsx`, `public/js/i18n/{en,pt}/inventoryGenres.js` | REQ-04 |

## Test plan
- REQ-01: todos os artistas de exemplo do mapa, com nomes vagos, com nomes de outro gênero e sem nomes; cada um em cada subgênero seu; os artistas só de Trance. `test/models/genreArtistsOfTheMap.test.js`
- REQ-02: Trance, house, electro; Rock, Grunge; nomes escritos de outro jeito; a Fiona Apple com o que a Wikipedia diz. `test/models/genreArtistsOfTheMap.test.js`
- REQ-03: a infobox de *When the Pawn...* e de *Mezzanine* como a Wikipedia as dá; o título longo; dois «Mezzanine»; sem página; a recusa. A ordem no serviço. `test/server/wikipediaGenres.test.js`, `test/server/genreService.test.js`
- REQ-04: a leitura com e sem `reference`; quem é relido. `test/models/inventoryGenre.test.js`, `test/controllers/InventoryGenres.test.js`

## Dependencies
F111 (a leitura e o item), F119 (o mapa). A API pública da Wikipedia, sem chave.

## Documents Consulted
- `docs/specs/behavior.md`: atualizado (`^inventory-by-genre`).
- `docs/specs/arch.md` e `docs/specs/data-model.md`: atualizado (a leitura do gênero e o campo `genreRead`, em 2026-12-26).
- `docs/specs/info-arch.md`: atualizado (em 2026-12-26).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: atualizado.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- A Wikipedia recusa pedidos rápidos demais: um por vez, 200 ms entre dois; a recusa manda o disco ao Discogs.
- O artista da planilha vence sempre, mesmo num disco de outro gênero (no backlog, em Open Questions do spec).
