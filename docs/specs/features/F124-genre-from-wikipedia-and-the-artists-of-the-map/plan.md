# Plan — Feature F124 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 04:09 (via rápida)

## Architecture Approach
Via rápida. No app, a regra pura da F119 muda de ordem: os artistas da planilha primeiro, depois o primeiro nome. No servidor, um leitor novo da Wikipedia entra antes do Discogs no serviço de gêneros; o app guarda a nova fonte e relê os discos antigos.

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
