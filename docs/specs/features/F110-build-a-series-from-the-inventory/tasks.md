# Tasks — Feature F110 · Plan: [[plan]]
**Approved**: not a gate (via rápida; o MJRP julga)

## Pre-Implementation
- [x] TASK-00 o pedido do MJRP de 2026-12-19 e a leitura do Inventário e da doca do Criar · implements:: REQ-01, REQ-02

## Implementation
- [x] TASK-01 escolher álbuns no Inventário · implements:: REQ-01 · `public/js/screens/inventory/SeriesPick.tsx`, `Inventory.tsx`, `Filters.tsx`, `ItemCard.tsx`, `ItemRow.tsx`, `phone/PhoneRow.tsx`, `phone/Sheets.tsx`, `public/css/mobile/inventory.css`, as frases `inventory.pick.*` · testes: `test/screens/inventory/Inventory.buildSeries.test.js` (10 casos), `Inventory.phone.test.js` (o «⋯» agora tem «Montar série» em primeiro), `Inventory.sameAsBefore.test.tsx` (a guarda da F110)
- [x] TASK-02 levar a escolha ao Criar e criar a série · implements:: REQ-02 · `public/js/models/inventorySeries.js`, `public/js/stores/seriesHandoff.js`, `public/js/screens/start/StartController.ts` · testes: `test/models/inventorySeries.test.js`, `test/screens/start/Start.fromInventory.test.js`

## Verification
- [x] TASK-03 lint e tipos (0 erros), a suíte inteira (501 arquivos, 6917 testes, verde) e o peso (`node scripts/publication-budget.mjs`: main +176 B, depois da primeira tela +1.701 B sobre a `main` medida no mesmo contêiner; tetos com a nota `//f110` em `scripts/bundle-budget.json`) · implements:: REQ-01, REQ-02
- [x] TASK-04 prova no navegador real, site construído, Chromium 1280 e 390 · implements:: REQ-01, REQ-02 · `reports/evidence/F110/build-series-run.txt` (17 de 17) e as capturas
- [x] TASK-05 conferir no Mac o peso · implements:: REQ-01, REQ-02 · o `deploy-preview.sh --branch claude/project-thread-a89cl9` rodou no Mac do MJRP em 2026-12-19 (lint, testes, build e o teto de peso verdes) e publicou a prévia `staging` duas vezes (b7cc022 e 1860628) · a prova com WebKit fica para o fecho, no Mac (`ENGINES=chromium,webkit`)

## Documentation
- [x] TASK-06 o passo retroativo da via rápida · implements:: REQ-01, REQ-02 · o MJRP aprovou a tela na prévia em 2026-12-19 18:31 («a feature de montar série está funcional e aprovada»), depois de pedir «Montar série» em primeiro no «⋯» e o nome novo da ação antiga · `docs/specs/info-arch.md` `^live-inventory-build-series` e `docs/specs/behavior.md` `^inventory-build-series`
