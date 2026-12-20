# Plan — Feature F120 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 01:25 (via rápida)

## Architecture Approach
O mesmo caminho da identidade do app (F100): um documento publicado, um validador em `shared/content`, um repositório em `shared/data`, a loja e o hook do Painel, a seção no casco do kit e a leitura no site.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| O validador, a leitura do documento e o save | `shared/content/genres.js` (novo) | REQ-02 |
| O repositório (transação, conflito, cmsWork) | `shared/data/PublishedGenresRepository.js` (novo), `public/js/repositories/publishedGenres.js`, `public/js/services/content/adminGenres.js` | REQ-03 |
| A regra | `firestore.rules` (`validGenres`) | REQ-03 |
| A seção | `public/js/screens/admin/GenresSection.tsx`, `genresModel.ts`, `genresStore.ts`, `useGenres.ts`; `PanelShell.tsx`, `adminPanel.ts`, `textsMap.ts`, `css/admin-skin.css`, os textos `admin.genres.*` | REQ-01 |
| A leitura do Acervo | `public/js/services/content/publishedGenres.js` (novo), `controllers/InventoryController.js` (`useGenreMap` da F119) | REQ-04 |
