# Plan — Feature F130 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 10:57 (via rápida)

## Architecture Approach
Só dado: o mapa do código (`shared/content/genreMap.js`). O classificador e as telas não mudam.

## Technical Design
Cada artista entra na lista `artists` dos subgêneros que o MJRP indicou; « *» marca o lugar que só vale quando o disco o nomeia. A ordem dos lugares diz qual é o principal.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| Os três artistas nos subgêneros do Rock | `shared/content/genreMap.js` | REQ-01, REQ-02, REQ-03 |
| O gerador do mapa guarda os artistas novos (`EXTRA`) | `/mnt/project-files/acervo-genero/make-genre-map.py` | REQ-01, REQ-02, REQ-03 |

## Dependencies
F119 (o mapa) e F124 (a regra do artista da planilha).

## Documents Consulted
- Os três prints do MJRP de 2026-12-20 (10:57, 11:02 e 11:03).
- `docs/specs/behavior.md`, `docs/specs/info-arch.md`, `docs/specs/arch.md` e `docs/specs/data-model.md`: sem mudança (muda o conteúdo do mapa, não a forma nem a tela).

## Risks & Considerations
- O mapa publicado no Painel passa por cima deste: os artistas só chegam ao Acervo depois de «Trazer para o mapa» e «Publicar» (F120, REQ-05).

## Test plan
- REQ-01 e REQ-02: os discos dos sete artistas com os nomes da Wikipedia caem nos lugares dos prints. `test/models/genreArtistsOfTheMap.test.js`
