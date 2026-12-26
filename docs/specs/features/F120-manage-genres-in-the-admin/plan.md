# Plan — Feature F120 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 01:25 (via rápida)

## Architecture Approach
O mesmo caminho da identidade do app (F100): um documento publicado, um validador em `shared/content`, um repositório em `shared/data`, a loja e o hook do Painel, a seção no casco do kit e a leitura no site.

## Technical Design
O Painel lê `published/genres`, ou o mapa do código quando não há documento, e edita uma cópia. «Publicar» passa a cópia pelo validador único (`shared/content/genres.js`) e grava numa transação que exige o `rev` lido; outro `rev` é conflito. O Acervo lê o documento uma vez por visita, com prazo de 4 s, valida de novo e troca o mapa em uso (`useGenreMap`).

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| O validador, a leitura do documento e o save | `shared/content/genres.js` (novo) | REQ-02 |
| O repositório (transação, conflito, cmsWork) | `shared/data/PublishedGenresRepository.js` (novo), `public/js/repositories/publishedGenres.js`, `public/js/services/content/adminGenres.js` | REQ-03 |
| A regra | `firestore.rules` (`validGenres`) | REQ-03 |
| A seção | `public/js/screens/admin/GenresSection.tsx`, `genresModel.ts`, `genresStore.ts`, `useGenres.ts`; `PanelShell.tsx`, `adminPanel.ts`, `textsMap.ts`, `css/admin-skin.css`, os textos `admin.genres.*` | REQ-01 |
| A leitura do Acervo | `public/js/services/content/publishedGenres.js` (novo), `controllers/InventoryController.js` (`useGenreMap` da F119) | REQ-04 |

## Dependencies
F119 (o mapa e o classificador) e o casco do Painel (F82, F100). A regra do Firestore precisa estar publicada para gravar.

## Documents Consulted
- `docs/specs/behavior.md`: atualizado (`^inventory-genre-map-admin`).
- `docs/specs/data-model.md`: atualizado (`published/genres`, em 2026-12-26).
- `docs/specs/arch.md`: atualizado (o gênero no inventário, em 2026-12-26).
- `docs/specs/info-arch.md`: atualizado (a seção «Gêneros» do Painel, em 2026-12-26).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- O mapa publicado passa por cima do código: um artista novo no código só chega ao Acervo depois de «Trazer para o mapa» e «Publicar».
- As regras do banco não percorrem as listas; quem confere nomes e artistas é o validador.

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | editar, acrescentar, remover e mudar a ordem | `test/screens/admin/GenresSection.test.tsx` |
| REQ-02 | o validador e o lugar do erro | `test/shared/content/genres.test.js` |
| REQ-03 | a transação, o conflito e a regra | `test/shared/data/PublishedGenresRepository.test.js`, `test/security/firestoreRules.emulator.js` |
| REQ-04 | a leitura única, o prazo e a volta ao mapa do código | `test/services/content/publishedGenres.test.js` |
| REQ-05 | o que o código tem a mais e «Trazer para o mapa» | `test/shared/content/genres.test.js`, `test/screens/admin/GenresSection.test.tsx` |
