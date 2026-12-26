# Tasks — Feature F128 · Plan: [[plan]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Pre-Implementation
- [x] TASK-00 o comparador (Hoje, Consolidar, Elevar, Transformar); o MJRP escolheu «Transformar» (08:50) · implements:: REQ-01, REQ-02, REQ-03

## Implementation
- [x] TASK-01 a parede e a capa: `phone/PhoneRow.tsx` `PhoneCover`, `phone/PhoneList.tsx`, `models/inventoryViewMode.js` · implements:: REQ-01
- [x] TASK-02 o topo e as vistas: `phone/PhoneTop.tsx`, `phone/PhoneBar.tsx`, `Inventory.tsx` · implements:: REQ-02, REQ-03
- [x] TASK-03 a ficha com a situação e o filtro de situação: `phone/Sheets.tsx` · implements:: REQ-04, REQ-05
- [x] TASK-04 os ícones ℹ e ⚠: `phone/Sheets.tsx` `Note`, `features/discogs/pieces.tsx`, `GenreGroups.tsx`, CSS · implements:: REQ-06

- [x] TASK-09 correção «como no protótipo»: `phone/PhoneTop.tsx` (`PhoneHero` com ⋯, `GenreCards`), `phone/PhoneBar.tsx` (`CompactBar`), `phone/Sheets.tsx` (busca em «Filtros», folha do valor), `phone/PhoneList.tsx`, `Inventory.tsx` (`PhoneInventory`) · implements:: REQ-07
- [x] TASK-11 «Álbuns» e a vista «Subgêneros»: `models/inventoryGenre.js` (`subgenreChoices`, `subgenreKeyOf`, `matchesSubgenre`), `models/inventoryFilter.js`, `models/inventoryViewMode.js`, `InventoryController.js` (filtro `subgenre`), `phone/PhoneTop.tsx` (`SubgenreCards`), `phone/Sheets.tsx` (sem o grupo Gênero nessas vistas) · implements:: REQ-08

## Verification
- [x] TASK-05 a suíte inteira (7.064 passando), `tsc` e `eslint` sem erro · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06
- [x] TASK-06 Chromium no site construído, 1280 e 390 (`reports/evidence/F128/wall-run.txt`, 10 de 10) · implements:: REQ-01, REQ-03, REQ-04
- [x] TASK-07 o juiz da via rápida: o MJRP abre o Acervo no iPhone · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

- [x] TASK-10 a correção: suíte inteira 7.182 passando, `tsc` e `eslint` sem erro; Chromium 11 de 11 (`reports/evidence/F128/wall-run.txt`) · implements:: REQ-07
- [x] TASK-12 REQ-08: testes da parede (16) e Chromium 13 de 13 · implements:: REQ-08

## Documentation
- [x] TASK-08 spec, plan e tasks; S-97; `docs/specs/behavior.md` (`^phone-inventory-wall`, `^inventory-view-mode-remembered`) · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06
