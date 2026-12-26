# Tasks — Feature F121 · Plan: [[plan]]
**Approved**: not a gate (via rápida; o MJRP julga)

## Pre-Implementation
- [x] TASK-00 o pedido do MJRP de 2026-12-20, com o print, e o padrão de arrastar da F109 · implements:: REQ-01

## Implementation
- [x] TASK-01 arrastar os álbuns no painel «Sua série» · implements:: REQ-01 · `StagingArea.ts` (`moveAlbumTo`), `StartController.ts` (`moveTo`), `Dock.tsx`, `public/css/views/home.css`, as frases `start.panel.orderDrag` e `start.panel.grip` · testes: `test/screens/start/Start.drag.test.js` (4 casos), `StagingArea.test.js` (2 casos), `Start.sameAsBefore.test.tsx` (guarda da F121), `Start.dock.test.js`

## Verification
- [x] TASK-02 lint e tipos (0 erros), a suíte inteira (522 arquivos, 7062 testes, verde) e o peso (`node scripts/publication-budget.mjs`: main +36 B, depois da primeira tela +404 B sobre a `main` medida no mesmo contêiner; os tetos já cobrem, nota `//f121`) · implements:: REQ-01
- [x] TASK-03 prova no navegador real, site construído, Chromium 1280 e 390 · implements:: REQ-01 · `reports/evidence/F121/drag-series-run.txt` (8 de 8)

## Documentation
- [x] TASK-04 a frase e a alça em `docs/specs/info-arch.md` `^home-dock-reorder` · implements:: REQ-01
