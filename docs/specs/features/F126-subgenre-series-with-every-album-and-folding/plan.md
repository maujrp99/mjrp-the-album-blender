# Plan — Feature F126 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 02:07 (via rápida)

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| Todos os álbuns da seção | `public/js/models/inventoryGroups.js` (`seriesItemsOfSection`) | REQ-01 |
| A dica com a contagem, em inglês e português | `public/js/i18n/{en,pt}/inventoryGenres.js` | REQ-01 |
| O subgênero que recolhe, e o «Recolher tudo» | `public/js/screens/inventory/GenreGroups.tsx` (`Subgenre`, `genreSectionIds`) | REQ-02 |
| A sincronização que continua | `public/js/controllers/InventoryGenres.js` (`_toSync`, `deviceMemory`) | REQ-03 |

## Test plan
- REQ-01: todos os álbuns, 120 de uma vez; no navegador, Genesis sem «Tenho» vai junto com Yes. `test/models/inventoryGroups.series.test.js`, `reports/evidence/F126/subgenre-series-run.txt`
- REQ-02: no navegador, o subgênero recolhe e abre de novo, a 1280 e 390. `reports/evidence/F126/subgenre-series-run.txt`
- REQ-03: parar depois do primeiro álbum e clicar de novo segue com os outros dois. `test/controllers/InventoryGenres.test.js`
