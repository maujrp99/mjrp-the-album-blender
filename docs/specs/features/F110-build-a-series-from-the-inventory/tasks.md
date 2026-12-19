# Tasks — Feature F110 · Plan: [[plan]]

## Implementation
- [x] TASK-01 escolher álbuns no Inventário · implements:: REQ-01 · `public/js/screens/inventory/SeriesPick.tsx`, `Inventory.tsx`, `Filters.tsx`, `ItemCard.tsx`, `ItemRow.tsx`, `phone/PhoneRow.tsx`, `phone/Sheets.tsx`, `public/css/mobile/inventory.css`, as frases `inventory.pick.*` · testes: `test/screens/inventory/Inventory.buildSeries.test.js` (10 casos), `Inventory.phone.test.js` (o «⋯» agora tem «Montar série» em primeiro), `Inventory.sameAsBefore.test.tsx` (a guarda da F110)
- [x] TASK-02 levar a escolha ao Criar e criar a série · implements:: REQ-02 · `public/js/models/inventorySeries.js`, `public/js/stores/seriesHandoff.js`, `public/js/screens/start/StartController.ts` · testes: `test/models/inventorySeries.test.js`, `test/screens/start/Start.fromInventory.test.js`

## Verification
- [x] TASK-03 lint e tipos (0 erros), a suíte inteira (501 arquivos, 6917 testes, verde) e o peso (`node scripts/publication-budget.mjs`: main +176 B, depois da primeira tela +1.701 B sobre a `main` medida no mesmo contêiner; tetos com a nota `//f110` em `scripts/bundle-budget.json`) · implements:: REQ-01, REQ-02
- [x] TASK-04 prova no navegador real, site construído, Chromium 1280 e 390 · implements:: REQ-01, REQ-02 · `reports/evidence/F110/build-series-run.txt` (17 de 17) e as capturas
- [ ] TASK-05 conferir no Mac o peso (`node scripts/publication-budget.mjs`) e a prova com WebKit · implements:: REQ-01, REQ-02 · waiting:: human — o contêiner da nuvem mede a `main` mais alta que o Mac e não tem WebKit

## Documentation
- [ ] TASK-06 o passo retroativo da via rápida · implements:: REQ-01, REQ-02 · a tela do Inventário com a escolha em `docs/specs/info-arch.md` e os estados em `docs/specs/behavior.md`, depois do OK do MJRP na tela · waiting:: human
