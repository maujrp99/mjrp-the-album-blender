# Tasks — Feature F114 · Plan: [[plan]]
**Approved**: MJRP, 2026-12-19 19:02.

Via rápida (o MJRP, 2026-12-19 20:40: «vamos tudo com fast lane pls»): constrói-se do protótipo aprovado; o MJRP valida olhando a tela; os documentos vieram com o código.

## Pre-Implementation
- [x] TASK-00 o protótipo e a escolha: comparador antes/depois publicado como artefato do Claude (https://claude.ai/artifact/REyz4bVFW5uPzrdNZgif5t), v2 e v3 a pedido dele (18:56 e 19:01); aprovado às 19:02 («ok, aprovado, pode implementar pls»); a F113 absorvida às 19:11 · evidência: `docs/log.md` de 2026-12-19 19:38 · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09

## Implementation
- [x] TASK-01 a barra nova e os ícones · implements:: REQ-01, REQ-02, REQ-03, REQ-04 · `public/js/ui/FilterToolbar.tsx`, `ui/IconButton.tsx`, `ui/folding.tsx`, `css/filter-bar.css`, `utils/iconShapes.js`
- [x] TASK-02 Playlists: barra, seta da série, recolher tudo, lixeira neutra · implements:: REQ-05 · `screens/saved-playlists/`
- [x] TASK-03 Album Series: barra, recolher no ícone, ações neutras · implements:: REQ-06, REQ-08 · `screens/albums/Albums.tsx`, `SeriesGroups.tsx` (o recolher da F113 virou o ícone da barra)
- [x] TASK-04 Acervo do computador · implements:: REQ-07 · `screens/inventory/`
- [x] TASK-09 a lista de séries do filtro em ordem alfabética, sem diferenciar acento e caixa (da F113) · implements:: REQ-09 · `screens/albums/Albums.tsx` `byLabel` · testes: `test/screens/albums/Albums.toolbar.test.tsx`
- [x] TASK-08 vários valores por grupo (barra, modelos, Album Series), pedido do MJRP às 20:08 · implements:: REQ-10 · `ui/FilterToolbar.tsx`, `models/seriesFilter.js`, `models/inventoryFilter.js`, `services/SavedPlaylistsFilterService.js`, `screens/albums/Albums.tsx` `chooseSeries`
- [x] TASK-12 a página de uma série mostra o cabeçalho (nome, contagem, editar, excluir), defeito apontado pelo MJRP às 21:18 · implements:: REQ-11 · `screens/albums/SeriesGroups.tsx`; a ordem das etiquetas não quebra com uma série sem nome (`Albums.tsx` `byLabel`, `ui/FilterToolbar.tsx` `byLabel`)

## Verification
- [x] TASK-05 suíte, `tsc`, `eslint`, `doctor.py` · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10 · a suíte inteira sem falhas da F114 (os testes de tempo de `test/server/rankingPipeline.test.js` e `test/models/inventoryFromSeries.test.js` também falham na main); `tsc` e `eslint` limpos; doctor verde (2026-12-19 20:50)
- [x] TASK-06 prova no navegador (Chromium, 1280 e 390) · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-10, REQ-11 · `reports/evidence/F114/mauctus-bar-run.txt` (29 de 29) e as capturas
- [x] TASK-07 WebKit e o peso no Mac do MJRP · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-10 · 2026-12-19 20:42, no Mac dele, numa cópia temporária do ramo: WebKit 28 de 28 (54 de 54 com o Chromium); peso +565 B no script principal e +4.337 B depois da primeira tela sobre a main; o MJRP escolheu subir os tetos pela regra (20:43) · `reports/evidence/F114/budget/delta.md`, `scripts/bundle-budget.json` `//f114`

## Documentation
- [x] TASK-10 os documentos da tela · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10 · `docs/specs/behavior.md` (`^lists-mauctus-filter-bar`, `^saved-fold`, `^inventory-computer-mauctus`, `^library-fold-series`, `^library-series-filter-alpha`), `docs/specs/info-arch.md` (templates de `/albums`, `/saved-playlists` e `/inventory`), `docs/specs/prd.md` (S-86 e S-87 sob o EP-01), `docs/log.md`
- [x] TASK-11 fechar chamando a `mjrp-ensuring-sdd` (a forma e o cruzamento dos artefatos) · implements:: REQ-01 · `sdd_shape_check.py` sem aviso na F114
