# Plan — Feature F125 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 01:52 (via rápida)

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| O botão com o ícone | `public/js/screens/inventory/GenreGroups.tsx` (`GenreRun`) | REQ-01 |
| O texto, em inglês e português (saem «Read genres» e «Read them now») | `public/js/i18n/{en,pt}/inventoryGenres.js` | REQ-01 |
| Ler os que esperam, senão reler todos os não escritos | `public/js/controllers/InventoryGenres.js` (`readAll`), `public/js/models/inventoryGenre.js` (`hasGenresWritten`) | REQ-02 |

## Test plan
- REQ-01: no navegador, o botão com o ícone e sem «Ler agora», a 1280 e 390. `reports/evidence/F125/genre-sync-run.txt`
- REQ-02: com nada esperando, relê os não escritos. `test/controllers/InventoryGenres.test.js`
